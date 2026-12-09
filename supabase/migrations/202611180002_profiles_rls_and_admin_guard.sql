-- Mundivo profile RLS and administrator authorization hardening
--
-- Apply after 202611180001_profile_bootstrap_and_backfill.sql.
--
-- Repository context
-- ------------------
-- The repository contains no definition of private.is_admin() and no RLS
-- policies for public.profiles; both are managed outside version control.
-- This migration makes the required guarantees explicit and idempotent:
--
--   * private.is_admin() is derived only from public.profiles (role and
--     is_active). It never reads user_metadata or other user-editable claims.
--   * authenticated users can read and edit their own profile, but cannot
--     change role or is_active unless they are an active administrator.
--   * public profile creation is restricted to farmer/investor. Administrator
--     and buyer profiles are provisioned by an administrator or service role.
--   * existing profiles are not modified, so legitimate administrators,
--     onboarding state and suspension state are preserved.
--
-- It is additive, rerunnable and does not delete any rows. Review and apply it
-- manually with the Supabase SQL editor or the Supabase CLI. It does not run
-- during a static web deployment.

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

create schema if not exists private;
grant usage on schema private to authenticated;

-- Canonical administrator helper.
--
-- SECURITY DEFINER avoids recursive RLS evaluation when policies on
-- public.profiles call this function. The function body is fully qualified and
-- the search path is empty so public objects cannot shadow anything.
--
-- A suspended administrator (is_active = false) is deliberately not an admin.
-- A null is_active value is treated as active for backwards compatibility.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and lower(btrim(p.role::text)) = 'admin'
      and coalesce(p.is_active, true)
  );
$$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

comment on function private.is_admin() is
  'Mundivo administrator check. Derived only from public.profiles.role and is_active; never from user_metadata or user-editable JWT claims.';

alter table public.profiles enable row level security;

-- Remove every existing profile policy, including legacy permissive policies
-- whose names are not known to this repository. PostgreSQL ORs permissive
-- policies, so leaving one behind could bypass the canonical set below.
do $$
declare
  profile_policy record;
begin
  for profile_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', profile_policy.policyname);
  end loop;
end
$$;

-- Reduce table grants to the minimum needed by the app, then grant back the
-- columns that normal profile editing and administrator actions use. RLS and
-- the guard trigger below enforce the row- and value-level rules.
revoke all on public.profiles from public, anon, authenticated;

grant select on public.profiles to authenticated;
grant insert (id, role, first_name, last_name, onboarding_completed, is_active)
  on public.profiles to authenticated;
grant update (role, first_name, last_name, onboarding_completed, is_active)
  on public.profiles to authenticated;

-- Users can see only their own profile; administrators can see all profiles
-- (needed by the admin document and user-management screens).
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_admin())
  );

-- A user may create only their own profile, and only with a self-service role.
-- Administrators may create any profile, including out-of-band roles.
create policy "profiles_insert_own_or_admin"
  on public.profiles
  for insert
  to authenticated
  with check (
    (
      id = (select auth.uid())
      and lower(btrim(role::text)) in ('farmer', 'investor')
    )
    or (select private.is_admin())
  );

-- Row-level permission to update one's own profile or, for administrators,
-- any profile. The guard trigger below decides which columns may change.
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    id = (select auth.uid())
    or (select private.is_admin())
  );

-- Column-level authorization that RLS cannot express. A regular authenticated
-- user may edit names and onboarding state, but may never change role or
-- is_active. The trigger also allows the one safe repair transition from a
-- blank role to farmer/investor used by the client-side profile fallback.
create or replace function private.guard_profile_privileges()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  trusted_request boolean :=
    coalesce(auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role');
  next_role text;
  previous_role text;
begin
  if tg_op = 'INSERT' then
    if not trusted_request and not private.is_admin() then
      next_role := lower(btrim(coalesce(new.role::text, '')));

      if next_role not in ('farmer', 'investor') then
        raise exception 'Public profile creation may only assign farmer or investor roles.'
          using errcode = '42501';
      end if;

      if new.id is distinct from auth.uid() then
        raise exception 'Profiles may only be created for the authenticated user.'
          using errcode = '42501';
      end if;
    end if;

    return new;
  end if;

  if new.role is distinct from old.role then
    if not trusted_request and not private.is_admin() then
      next_role := lower(btrim(coalesce(new.role::text, '')));
      previous_role := lower(btrim(coalesce(old.role::text, '')));

      -- Permit only the safe repair of a previously blank role. This keeps the
      -- client-side fallback working without allowing a role change by a user.
      if not (previous_role = '' and next_role in ('farmer', 'investor')) then
        raise exception 'Only administrators may change profile roles.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  if new.is_active is distinct from old.is_active then
    if not trusted_request and not private.is_admin() then
      raise exception 'Only administrators may change account status.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.guard_profile_privileges() from public, anon, authenticated;

comment on function private.guard_profile_privileges() is
  'Mundivo guard: prevents non-administrators from changing profiles.role or profiles.is_active.';

drop trigger if exists guard_profile_privileges on public.profiles;
create trigger guard_profile_privileges
  before insert or update on public.profiles
  for each row
  execute function private.guard_profile_privileges();

commit;
