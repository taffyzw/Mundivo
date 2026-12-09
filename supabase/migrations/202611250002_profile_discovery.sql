-- Mundivo secure farmer and investor discovery
--
-- Phase 3 database foundation.
--
-- This migration adds a privacy-safe discovery RPC. It does not expose
-- auth.users, email addresses, phone numbers or other private account data.
-- Only active farmer and investor profiles that have completed onboarding are
-- discoverable by authenticated, active users.
--
-- Review and apply manually with the Supabase SQL editor or Supabase CLI.
-- It does not run during a static Netlify deployment.

begin;

do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception
      'public.profiles was not found. Confirm the project schema before applying this migration.';
  end if;

  if to_regprocedure('private.is_admin()') is null then
    raise exception
      'private.is_admin() was not found. Apply the profile authorization migration first.';
  end if;
end
$$;

-- Trusted verification state. These fields are administrator-controlled; ordinary
-- users cannot set them through the profile update policy because the guard
-- trigger below rejects changes unless private.is_admin() is true.
alter table public.profiles
  add column if not exists verification_status text not null default 'pending',
  add column if not exists is_verified boolean not null default false,
  add column if not exists verification_badge text;

-- Extend the existing profile guard so verification fields are also protected.
create or replace function private.guard_profile_privileges()
returns trigger
language plpgsql
security definer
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

      new.verification_status := 'pending';
      new.is_verified := false;
      new.verification_badge := null;
    end if;

    return new;
  end if;

  if new.role is distinct from old.role then
    if not trusted_request and not private.is_admin() then
      next_role := lower(btrim(coalesce(new.role::text, '')));
      previous_role := lower(btrim(coalesce(old.role::text, '')));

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

  if new.verification_status is distinct from old.verification_status
    or new.is_verified is distinct from old.is_verified
    or new.verification_badge is distinct from old.verification_badge then
    if not trusted_request and not private.is_admin() then
      raise exception 'Only administrators may change verification state.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.guard_profile_privileges()
  from public, anon, authenticated;

create or replace function public.discover_profiles(
  search_query text default '',
  role_filter text default 'all'
)
returns table (
  id uuid,
  role text,
  display_name text,
  city text,
  avatar_url text,
  bio text,
  verification_status text,
  is_verified boolean,
  onboarding_completed boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_search text := coalesce(trim(search_query), '');
  normalized_role text := coalesce(trim(role_filter), 'all');
begin
  if auth.uid() is null then
    raise exception 'Authentication is required for profile discovery.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and coalesce(p.is_active, true)
  ) then
    raise exception 'Inactive accounts cannot discover profiles.'
      using errcode = '42501';
  end if;

  if normalized_role not in ('all', 'farmer', 'investor') then
    raise exception 'The requested discovery role filter is not valid.'
      using errcode = '22023';
  end if;

  return query
  select
    p.id,
    lower(btrim(p.role::text)) as role,
    nullif(trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), '') as display_name,
    nullif(trim(coalesce(u.raw_user_meta_data->>'city', u.raw_user_meta_data->>'location', '')), '') as city,
    nullif(trim(coalesce(u.raw_user_meta_data->>'avatar', u.raw_user_meta_data->>'avatar_url', '')), '') as avatar_url,
    nullif(trim(coalesce(u.raw_user_meta_data->>'bio', '')), '') as bio,
    coalesce(nullif(trim(p.verification_status), ''), 'pending') as verification_status,
    coalesce(p.is_verified, false) as is_verified,
    coalesce(p.onboarding_completed, false) as onboarding_completed
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(btrim(p.role::text)) in ('farmer', 'investor')
    and coalesce(p.is_active, true)
    and coalesce(p.onboarding_completed, false)
    and p.id <> auth.uid()
    and (normalized_role = 'all' or lower(btrim(p.role::text)) = normalized_role)
    and (
      normalized_search = ''
      or coalesce(p.first_name, '') ilike '%' || normalized_search || '%'
      or coalesce(p.last_name, '') ilike '%' || normalized_search || '%'
      or coalesce(u.raw_user_meta_data->>'city', u.raw_user_meta_data->>'location', '') ilike '%' || normalized_search || '%'
    )
  order by p.first_name, p.last_name
  limit 100;
end;
$$;

revoke all on function public.discover_profiles(text, text) from public, anon, authenticated;
grant execute on function public.discover_profiles(text, text) to authenticated;

comment on function public.discover_profiles(text, text) is
  'Mundivo privacy-safe discovery RPC. Returns only active, onboarded farmer and investor profiles to authenticated users.';

commit;