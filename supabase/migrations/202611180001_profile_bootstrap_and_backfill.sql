-- Mundivo profile bootstrap and backfill
--
-- Why this exists
-- ---------------
-- Supabase Auth creates the `auth.users` row during sign-up, but the Mundivo
-- profile row in `public.profiles` is currently created lazily by the browser
-- after the user confirms their email and signs in. If that browser request
-- fails (RLS, network, a closed tab) the account exists without a profile and
-- the app cannot route the user to the correct workspace.
--
-- This migration makes profile creation an atomic part of sign-up:
--   * new auth users get a profile row through an Auth trigger;
--   * existing auth users that are missing a profile are backfilled;
--   * existing profiles, roles, onboarding flags and suspension flags are
--     never modified or deleted.
--
-- Role safety: raw_user_meta_data comes from the public sign-up request and
-- can also be changed by the user later. It is not an authorization boundary.
-- Public registration may therefore only create `farmer` or `investor`
-- profiles. `admin` (and non-public roles such as `buyer`) are never derived
-- from this metadata; they must be provisioned out of band by an operator or
-- the service role. Existing administrator and buyer profiles are preserved
-- because this migration only inserts missing rows.
--
-- It is additive, rerunnable and non-destructive. Review it and apply it
-- manually with the Supabase SQL editor or the Supabase CLI. It does not run
-- during a static Netlify deployment.
--
-- The trigger deliberately catches its own errors. A profile problem must
-- never make Supabase sign-up fail, because that would replace a recoverable
-- profile issue with an impossible registration.

begin;

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception
      'public.profiles was not found. Confirm the project schema before applying this migration.';
  end if;

  if (
    select count(*)
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name in ('id', 'role', 'first_name', 'last_name', 'onboarding_completed', 'is_active')
  ) < 6 then
    raise exception
      'public.profiles is missing one or more required columns (id, role, first_name, last_name, onboarding_completed, is_active). Review the schema before applying this migration.';
  end if;
end
$$;

-- Shared by the trigger and the backfill. The role column is cast using its
-- actual database type so this works whether the project stores roles as text,
-- varchar or a PostgreSQL enum.
create or replace function public.mundivo_ensure_profile(
  p_user_id uuid,
  p_email text,
  p_meta jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  role_type text;
  requested_role text;
  profile_role text;
  meta_first text;
  meta_last text;
  meta_full text;
  email_local text;
  name_source text;
  name_parts text[];
  first_name text;
  last_name text;
begin
  select format_type(a.atttypid, a.atttypmod)
    into role_type
  from pg_attribute a
  where a.attrelid = 'public.profiles'::regclass
    and a.attname = 'role'
    and not a.attisdropped;

  if role_type is null then
    raise exception 'public.profiles.role was not found.';
  end if;

  requested_role := lower(trim(coalesce(p_meta->>'role', '')));

  -- Self-service registration is limited to farmer and investor. The metadata
  -- is user-controlled (and mutable via auth.updateUser), so anything else --
  -- especially `admin` -- is deliberately ignored and safely defaults to
  -- farmer instead of being stored as a privileged role.
  profile_role := case
    when requested_role = 'investor' then 'investor'
    else 'farmer'
  end;

  meta_first := trim(coalesce(p_meta->>'first_name', ''));
  meta_last := trim(coalesce(p_meta->>'last_name', ''));
  meta_full := trim(coalesce(p_meta->>'full_name', p_meta->>'name', ''));
  email_local := nullif(split_part(coalesce(p_email, ''), '@', 1), '');

  -- Older clients put the full name in `first_name`. Split it rather than
  -- storing the whole name as the first name and a placeholder as the last.
  name_source := coalesce(nullif(meta_full, ''), nullif(meta_first, ''), email_local, 'Mundivo');
  name_parts := regexp_split_to_array(name_source, '\s+');

  if meta_first <> '' and position(' ' in meta_first) = 0 then
    first_name := meta_first;
  else
    first_name := coalesce(nullif(name_parts[1], ''), email_local, 'Mundivo');
  end if;

  last_name := coalesce(
    nullif(meta_last, ''),
    nullif(array_to_string(name_parts[2:array_length(name_parts, 1)], ' '), ''),
    case
      when profile_role = 'investor' then 'Investor'
      else 'Farmer'
    end
  );

  -- Never update an existing profile. This preserves legitimate administrator
  -- roles, buyer roles, onboarding state, names and suspension state.
  execute format(
    'insert into public.profiles (id, role, first_name, last_name, onboarding_completed, is_active)
     values ($1, $2::%s, $3, $4, false, true)
     on conflict (id) do nothing',
    role_type
  ) using p_user_id, profile_role, first_name, last_name;
end;
$$;

-- This function bypasses RLS by design, so it must not be callable over the
-- public API. Only the trigger function (running as the table owner) uses it.
revoke all on function public.mundivo_ensure_profile(uuid, text, jsonb)
  from public, anon, authenticated;

create or replace function public.mundivo_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.mundivo_ensure_profile(
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data, '{}'::jsonb)
  );
  return new;
exception
  when others then
    -- Never block sign-up because profile scaffolding failed. The client-side
    -- ensureSupabaseProfile path remains as a retry mechanism after sign-in.
    raise warning 'Mundivo: could not create profile for auth user %: %', new.id, sqlerrm;
    return new;
end;
$$;

revoke all on function public.mundivo_handle_new_user()
  from public, anon, authenticated;

-- Use a distinct trigger name so any existing project trigger is preserved.
drop trigger if exists mundivo_on_auth_user_created on auth.users;
create trigger mundivo_on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.mundivo_handle_new_user();

-- Backfill accounts created before this migration. Existing profile rows are
-- skipped, so roles, names, onboarding state and suspensions are preserved.
do $$
declare
  auth_user record;
begin
  for auth_user in
    select u.id, u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb) as meta
    from auth.users u
    where not exists (
      select 1 from public.profiles p where p.id = u.id
    )
  loop
    begin
      perform public.mundivo_ensure_profile(auth_user.id, auth_user.email, auth_user.meta);
    exception
      when others then
        raise warning 'Mundivo: could not backfill profile for auth user %: %',
          auth_user.id, sqlerrm;
    end;
  end loop;
end
$$;

comment on function public.mundivo_ensure_profile(uuid, text, jsonb) is
  'Internal Mundivo helper: creates a missing profile row without modifying an existing one.';
comment on function public.mundivo_handle_new_user() is
  'Mundivo Auth trigger: scaffolds a profile for a new auth user without ever blocking sign-up.';

commit;
