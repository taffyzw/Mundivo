-- Mundivo secure farmer and investor discovery RPC
--
-- Additive, data-preserving production migration.
-- Creates the missing privacy-safe discovery RPC using trusted profile fields.

begin;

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