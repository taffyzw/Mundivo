-- Mundivo profile verification fields and trusted verification guard
--
-- Additive, data-preserving production migration.
-- Applies only missing verification columns and extends the existing profile
-- privilege guard. Existing profile rows, roles, names, onboarding state and
-- suspension state are preserved.

begin;

alter table public.profiles
  add column if not exists verification_status text not null default 'pending',
  add column if not exists is_verified boolean not null default false,
  add column if not exists verification_badge text;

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

comment on function private.guard_profile_privileges() is
  'Mundivo guard: prevents non-administrators from changing profiles.role, profiles.is_active or verification state.';

commit;