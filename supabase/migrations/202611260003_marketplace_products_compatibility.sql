-- Mundivo shared marketplace product compatibility
--
-- Additive, data-preserving production migration.
-- Extends the legacy products table with the fields required by the Phase 2
-- marketplace implementation, backfills compatible values, and adds owner and
-- moderation protection. Existing product rows are preserved.

begin;

alter table public.products
  add column if not exists farmer_name text,
  add column if not exists farmer_avatar text,
  add column if not exists farmer_verified boolean not null default false,
  add column if not exists farm_name text,
  add column if not exists price_per_unit numeric(14,2),
  add column if not exists quantity_available numeric(14,2),
  add column if not exists minimum_order_quantity numeric(14,2),
  add column if not exists minimum_order numeric(14,2),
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
  add column if not exists report_count integer not null default 0;

-- Backfill compatible legacy fields without overwriting existing values.
update public.products
set quantity_available = quantity
where quantity_available is null;

update public.products
set price_per_unit = price
where price_per_unit is null;

update public.products
set images = array[image_url]
where image_url is not null
  and coalesce(array_length(images, 1), 0) = 0;

update public.products
set status = case when is_active then 'available' else 'sold_out' end,
    availability_status = case when is_active then 'in_stock' else 'sold_out' end
where status is null or availability_status is null;

update public.products
set moderation_status = 'active'
where moderation_status is null;

update public.products p
set farmer_name = coalesce(
      p.farmer_name,
      nullif(trim(pr.first_name || ' ' || pr.last_name), '')
    )
from public.profiles pr
where pr.id = p.farmer_id
  and p.farmer_name is null;

update public.products p
set farmer_avatar = coalesce(p.farmer_avatar, pr.avatar_url)
from public.profiles pr
where pr.id = p.farmer_id
  and p.farmer_avatar is null;

update public.products p
set farm_name = coalesce(p.farm_name, f.farm_name)
from public.farms f
where f.id = p.farm_id
  and p.farm_name is null;

-- Preserve data integrity for numeric fields.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_quantity_available_nonnegative'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_quantity_available_nonnegative
      check (quantity_available is null or quantity_available >= 0);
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

-- Replace product policies with the strengthened canonical set.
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

create policy "products_select_authenticated"
  on public.products
  for select
  to authenticated
  using (
    is_active = true
    or farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy "products_insert_active_farmer_or_admin"
  on public.products
  for insert
  to authenticated
  with check (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and (select private.is_farmer())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

create policy "products_update_active_owner_or_admin"
  on public.products
  for update
  to authenticated
  using (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and (select private.is_farmer())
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
      and (select private.is_farmer())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

create policy "products_delete_active_owner_or_admin"
  on public.products
  for delete
  to authenticated
  using (
    (select private.is_admin())
    or (
      farmer_id = (select auth.uid())
      and (select private.is_farmer())
      and exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and coalesce(p.is_active, true)
      )
    )
  );

-- Column-level protection that RLS cannot express.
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

commit;