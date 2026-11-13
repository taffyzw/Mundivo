-- Mundivo farm profile: optional tenure and financing fields
--
-- Apply after 202611070001_farmer_documents_storage.sql and
-- 202611080001_farmer_documents_storage_hardening.sql.
--
-- This migration is additive and idempotent. It does not modify or delete
-- existing farm rows. The web client also retries farm saves without these
-- fields when the migration has not yet been applied, so deploying the
-- frontend before this SQL is safe.
--
-- Review and apply manually in the Supabase SQL editor or with the Supabase
-- CLI. Do not apply it automatically during a static web deployment.

begin;

do $$
begin
  if to_regclass('public.farms') is null then
    raise exception
      'public.farms was not found. Confirm the project schema before applying this migration.';
  end if;
end
$$;

alter table public.farms
  add column if not exists land_tenure text,
  add column if not exists lease_number text,
  add column if not exists funding_required numeric,
  add column if not exists projected_return_percent numeric,
  add column if not exists expected_duration_months integer;

comment on column public.farms.land_tenure is
  'Optional farmer-entered land tenure description (for example freehold, leasehold, A2 permit).';
comment on column public.farms.lease_number is
  'Optional lease or offer-letter reference entered by the farmer.';
comment on column public.farms.funding_required is
  'Optional funding requirement in the farm profile currency. Do not treat as verified financial data.';
comment on column public.farms.projected_return_percent is
  'Optional farmer projection. Display as an unverified projection, not a guaranteed return.';
comment on column public.farms.expected_duration_months is
  'Optional expected project duration in months.';

commit;
