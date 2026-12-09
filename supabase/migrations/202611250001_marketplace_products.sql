-- Mundivo marketplace products: shared, secure product listings
--
-- Phase 1 database foundation for the Farmers Market.
--
-- This migration is additive and data-preserving:
--   * creates public.products only if it does not already exist;
--   * adds missing columns with `if not exists`;
--   * does not delete or overwrite existing rows;
--   * replaces policy definitions for this table only.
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

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  farmer_name text,
  farmer_avatar text,
  farmer_verified boolean not null default false,
  farm_name text,
  name text not null,
  category text not null,
  description text not null default '',
  price numeric,
  price_per_unit numeric,
  currency text not null default 'USD',
  unit text not null default '',
  quantity_available numeric not null default 0,
  minimum_order_quantity numeric,
  minimum_order numeric,
  location text not null default '',
  province text,
  images text[] not null default '{}',
  harvest_date text,
  organic boolean not null default false,
  delivery_options text[] not null default '{}',
  status text not null default 'available',
  availability_status text not null default 'in_stock',
  moderation_status text not null default 'active',
  moderation_notes text,
  contact_preference text,
  delivery_available boolean not null default false,
  is_verified boolean not null default false,
  report_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Preserve compatibility with an existing products table that may predate some
-- of these fields. These statements are no-ops when the columns already exist.
alter table public.products
  add column if not exists farmer_id uuid references auth.users(id) on delete cascade,
  add column if not exists farmer_name text,
  add column if not exists farmer_avatar text,
  add column if not exists farmer_verified boolean not null default false,
  add column if not exists farm_name text,
  add column if not exists name text,
  add column if not exists category text,
  add column if not exists description text not null default '',
  add column if not exists price numeric,
  add column if not exists price_per_unit numeric,
  add column if not exists currency text not null default 'USD',
  add column if not exists unit text not null default '',
  add column if not exists quantity_available numeric not null default 0,
  add column if not exists minimum_order_quantity numeric,
  add column if not exists minimum_order numeric,
  add column if not exists location text not null default '',
  add column if not exists province text,
  add column if not exists images text[] not null default '{}',
  add column if not exists harvest_date text,
  add column if not exists organic boolean not null default false,
  add column if not exists delivery_options text[] not null default '{}',
  add column if not exists status text not null default 'available',
  add column if not exists availability_status text not null default 'in_stock',
  add column if not exists moderation_status text not null default 'active',
  add column if not exists moderation_notes text,
  add column if not exists contact_preference text,
  add column if not exists delivery_available boolean not null default false,
  add column if not exists is_verified boolean not null default false,
  add column if not exists report_count integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.products
  alter column farmer_id set not null,
  alter column name set not null,
  alter column category set not null;

create index if not exists products_farmer_id_idx
  on public.products (farmer_id);

create index if not exists products_moderation_status_idx
  on public.products (moderation_status);

create index if not exists products_category_idx
  on public.products (category);

create index if not exists products_location_idx
  on public.products (location);

create index if not exists products_created_at_idx
  on public.products (created_at desc);

-- Preserve data integrity for numeric fields. These checks are added only when
-- they do not already exist so the migration remains rerunnable.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_quantity_available_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_quantity_available_nonnegative
      check (quantity_available >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_price_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_price_nonnegative
      check (price is null or price >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_price_per_unit_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_price_per_unit_nonnegative
      check (price_per_unit is null or price_per_unit >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'products_report_count_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_report_count_nonnegative
      check (report_count >= 0);
  end if;
end
$$;

alter table public.products enable row level security;

-- Remove all existing product policies, including unknown legacy names. PostgreSQL
-- ORs permissive policies, so an old policy left behind could bypass the canonical
-- set below.
do $$
declare
  product_policy record;
begin
  for product_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'products'
  loop
    execute format('drop policy if exists %I on public.products', product_policy.policyname);
  end loop;
end
$$;

revoke all on public.products from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

-- Published listings are visible to guests and authenticated users. Owners and
-- administrators can always see their own or all listings respectively.
create policy "products_select_published_or_owner_or_admin"
  on public.products
  for select
  to anon, authenticated
  using (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
    or (
      moderation_status in ('active', 'approved')
      and (
        (select auth.uid()) is null
        or exists (
          select 1
          from public.profiles p
          where p.id = (select auth.uid())
            and coalesce(p.is_active, true)
        )
      )
    )
  );

-- Only an active farmer owner, or an administrator, can create a listing.
create policy "products_insert_owner_or_admin"
  on public.products
  for insert
  to authenticated
  with check (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

-- Owners can edit their own listings; administrators can edit any listing.
-- The guard trigger below prevents owners from changing ownership or moderation
-- outcome fields.
create policy "products_update_owner_or_admin"
  on public.products
  for update
  to authenticated
  using (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  )
  with check (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

-- Owners can delete their own listings; administrators can delete any listing.
create policy "products_delete_owner_or_admin"
  on public.products
  for delete
  to authenticated
  using (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

-- Column-level protection that RLS cannot express. Farmers own their listing
-- content, but cannot transfer ownership, self-approve moderation, change report
-- counts, or modify verification state. Suspended farmers cannot manage listings.
create or replace function private.products_guard_owner_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  trusted_request boolean :=
    coalesce(auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role');
  active_user boolean := exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and coalesce(p.is_active, true)
  );
begin
  if tg_op = 'INSERT' then
    if not trusted_request and not private.is_admin() then
      if not active_user then
        raise exception 'Suspended or inactive accounts cannot create marketplace listings.'
          using errcode = '42501';
      end if;

      if new.farmer_id is distinct from auth.uid() then
        raise exception 'Marketplace listings may only be created for the authenticated farmer.'
          using errcode = '42501';
      end if;

      -- A farmer-created listing is published immediately, matching current
      -- application behaviour. Administrators may still moderate it afterwards.
      new.moderation_status := 'active';
      new.moderation_notes := null;
      new.report_count := 0;
      new.is_verified := false;
      new.farmer_verified := coalesce(new.farmer_verified, false);
    end if;

    new.created_at := coalesce(new.created_at, now());
    new.updated_at := now();
    return new;
  end if;

  if not trusted_request and not private.is_admin() then
    if not active_user then
      raise exception 'Suspended or inactive accounts cannot manage marketplace listings.'
        using errcode = '42501';
    end if;

    if new.farmer_id is distinct from old.farmer_id then
      raise exception 'Marketplace listing ownership cannot be changed by a farmer.'
        using errcode = '42501';
    end if;

    if new.moderation_status is distinct from old.moderation_status then
      raise exception 'Only administrators can change marketplace moderation status.'
        using errcode = '42501';
    end if;

    if new.moderation_notes is distinct from old.moderation_notes then
      raise exception 'Only administrators can change marketplace moderation notes.'
        using errcode = '42501';
    end if;

    if new.report_count is distinct from old.report_count then
      raise exception 'Report counts can only be changed by an administrator or trusted service.'
        using errcode = '42501';
    end if;

    if new.is_verified is distinct from old.is_verified then
      raise exception 'Only administrators can change marketplace verification state.'
        using errcode = '42501';
    end if;

    if new.farmer_verified is distinct from old.farmer_verified then
      raise exception 'Only administrators can change farmer verification state.'
        using errcode = '42501';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function private.products_guard_owner_fields()
  from public, anon, authenticated;

comment on function private.products_guard_owner_fields() is
  'Mundivo guard: prevents farmers from transferring product ownership, self-moderating, or changing verification and report state.';

drop trigger if exists products_guard_owner_fields on public.products;
create trigger products_guard_owner_fields
  before insert or update on public.products
  for each row
  execute function private.products_guard_owner_fields();

comment on table public.products is
  'Shared Mundivo marketplace product listings. Access is controlled by RLS and the products_guard_owner_fields trigger.';

commit;