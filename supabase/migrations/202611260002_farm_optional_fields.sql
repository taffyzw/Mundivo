-- Mundivo farm optional profile fields
--
-- Additive, data-preserving production migration.
-- Adds the optional farm tenure and financing fields only if they are missing.

begin;

alter table public.farms
  add column if not exists land_tenure text,
  add column if not exists lease_number text,
  add column if not exists funding_required numeric,
  add column if not exists projected_return_percent numeric,
  add column if not exists expected_duration_months integer;

commit;