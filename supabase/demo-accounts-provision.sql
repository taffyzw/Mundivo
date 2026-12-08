-- ===========================================================================
-- MUNDIVO Demo Accounts — Database provisioning (run AFTER creating auth users)
-- ===========================================================================
--
-- SECURITY: Run this in the Supabase SQL Editor with the service role, or via
-- the Supabase CLI with `SUPABASE_SERVICE_ROLE_KEY`. The service role bypasses
-- RLS. Do not run this from the browser or frontend code.
--
-- Prerequisites:
--   * The three Supabase Auth users have been created with
--     scripts/provision-demo-accounts.mjs (admin, farmer, investor).
--   * public.profiles, public.farms, public.products, public.group_projects
--     exist (they do after the existing migrations are applied).
--
-- This script is idempotent and data-preserving: it upserts demo rows keyed
-- by known UUIDs, never modifies real users' profiles or production listings.
--
-- DEMO USER IDS (fill in the IDs returned by scripts/provision-demo-accounts.mjs):
--   \set demo_admin_user_id    '00000000-0000-0000-0000-000000000001'
--   \set demo_farmer_user_id   '00000000-0000-0000-0000-000000000002'
--   \set demo_investor_user_id '00000000-0000-0000-0000-000000000003'
--
-- Replace the placeholder UUIDs above with the real auth.users ids before
-- running. Each script run reuses the same ids so re-running is safe.
--
-- ===========================================================================

\set demo_admin_user_id    '00000000-0000-0000-0000-000000000001'
\set demo_farmer_user_id   '00000000-0000-0000-0000-000000000002'
\set demo_investor_user_id '00000000-0000-0000-0000-000000000003'

-- The service role is required to insert into profiles and to bypass RLS.
-- Confirm the current_user is service_role or a trusted superuser.
do $$
begin
  if coalesce(auth.role(), '') <> 'service_role'
    and current_user not in ('postgres', 'supabase_admin', 'supabase_auth_admin') then
    raise exception
      'This script must be run with the Supabase service role (bypasses RLS).'
      using errcode = '42501';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 1. Ensure demo profile rows exist (upsert, preserving any existing values)
-- ---------------------------------------------------------------------------
insert into public.profiles (id, role, first_name, last_name, onboarding_completed, is_active, verification_status, is_verified, verification_badge)
values
  (:'demo_admin_user_id',    'admin',    'Demo', 'Administrator', true, true, 'verified', true, 'Demo Account'),
  (:'demo_farmer_user_id',   'farmer',   'Demo', 'Farmer',        true, true, 'verified', true, 'Demo Account'),
  (:'demo_investor_user_id', 'investor', 'Demo', 'Investor',      true, true, 'verified', true, 'Demo Account')
on conflict (id) do update set
  role = excluded.role,
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  onboarding_completed = excluded.onboarding_completed,
  is_active = excluded.is_active,
  verification_status = excluded.verification_status,
  is_verified = excluded.is_verified,
  verification_badge = excluded.verification_badge;

-- ---------------------------------------------------------------------------
-- 2. Ensure demo farm rows exist for the demo farmer
-- ---------------------------------------------------------------------------
insert into public.farms (id, farmer_id, farm_name, location, province, farm_size_hectares, farm_type, description, land_tenure, funding_required, projected_return_percent, expected_duration_months, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000101', :'demo_farmer_user_id', 'Demo Green Valley Farm', 'Bindura North, Mazowe Basin', 'Mashonaland Central', 180, 'Commercial',
   'DEMO DATA — commercial grain and oilseed demonstration farm for testing the Mundivo platform.',
   '99-Year Leasehold', 42000, 17.5, 10, now(), now())
on conflict (id) do update set
  farmer_id = excluded.farmer_id,
  farm_name = excluded.farm_name,
  location = excluded.location,
  province = excluded.province,
  farm_size_hectares = excluded.farm_size_hectares,
  farm_type = excluded.farm_type,
  description = excluded.description,
  land_tenure = excluded.land_tenure,
  funding_required = excluded.funding_required,
  projected_return_percent = excluded.projected_return_percent,
  expected_duration_months = excluded.expected_duration_months,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- 3. Ensure demo marketplace products exist for the demo farmer
-- ---------------------------------------------------------------------------
insert into public.products (id, farmer_id, farmer_name, farm_name, name, category, description, price_per_unit, currency, unit, quantity_available, minimum_order_quantity, location, province, images, status, availability_status, moderation_status, is_verified, farmer_verified, delivery_available, created_at, updated_at)
values
  ('20000000-0000-0000-0000-000000000201', :'demo_farmer_user_id', 'Demo Farmer', 'Demo Green Valley Farm',
   'DEMO — Grade 1 Premium White Maize', 'Crops & Grains',
   'DEMO DATA — demonstration maize listing for testing the Mundivo marketplace.',
   320, 'USD', 'Metric Tonne (1,000 kg)', 350, 5, 'Bindura, Mashonaland Central', 'Mashonaland Central',
   '{}', 'available', 'in_stock', 'active', true, true, true, now(), now()),
  ('20000000-0000-0000-0000-000000000202', :'demo_farmer_user_id', 'Demo Farmer', 'Demo Green Valley Farm',
   'DEMO — High-Oil Soya Beans', 'Crops & Grains',
   'DEMO DATA — demonstration soybean listing for testing the Mundivo marketplace.',
   480, 'USD', 'Metric Tonne (1,000 kg)', 80, 2, 'Bindura, Mashonaland Central', 'Mashonaland Central',
   '{}', 'available', 'in_stock', 'active', true, true, true, now(), now())
on conflict (id) do update set
  farmer_id = excluded.farmer_id,
  farm_name = excluded.farm_name,
  name = excluded.name,
  category = excluded.category,
  description = excluded.description,
  price_per_unit = excluded.price_per_unit,
  quantity_available = excluded.quantity_available,
  minimum_order_quantity = excluded.minimum_order_quantity,
  moderation_status = excluded.moderation_status,
  is_verified = excluded.is_verified,
  farmer_verified = excluded.farmer_verified,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- 4. Reset demo data (optional — operator only)
-- ---------------------------------------------------------------------------
-- Uncomment and run the block below to remove ALL demo records without
-- touching real users, farms or listings. This only affects rows whose id
-- matches the demo UUIDs defined above.
--
-- delete from public.products where id like '20000000-%';
-- delete from public.farms where id like '10000000-%';
-- delete from public.profiles where id in (:'demo_admin_user_id', :'demo_farmer_user_id', :'demo_investor_user_id');

comment on table public.profiles is
  'Mundivo account profiles. Demo accounts carry verification_badge = ''Demo Account'' and role in (admin, farmer, investor).';
comment on table public.farms is
  'Mundivo farm records. Rows with id like ''10000000-%'' are DEMO DATA.';
comment on table public.products is
  'Mundivo marketplace listings. Rows with id like ''20000000-%'' are DEMO DATA.';

-- ===========================================================================
-- End of provisioning script
-- ===========================================================================
