-- Mundivo farmer verification documents
--
-- Review this migration before running it in the Supabase SQL editor or through
-- the Supabase CLI. It is rerunnable and data-preserving: it replaces the
-- farm_documents RLS policy definitions, including known legacy policy names,
-- but does not delete existing farm_documents rows or Storage objects and does
-- not change the `farms` table. It requires the existing private.is_admin()
-- authorization helper.
--
-- Apply 202611080001_farmer_documents_storage_hardening.sql afterwards for the
-- stricter path validation, replacement review reset and reconciliation rules.
--
-- Storage path convention (inside the private `farmer-documents` bucket):
--   {auth.uid()}/{farm_id}/{document_id}.{extension}
--
-- The first path segment is always the authenticated owner. The second segment
-- must reference a farm owned by that same user. Storage RLS enforces both.

begin;

create extension if not exists pgcrypto;

create table if not exists public.farm_documents (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  bucket_id text not null default 'farmer-documents',
  storage_path text not null,
  document_type text not null,
  file_name text not null,
  mime_type text,
  file_size_bytes bigint,
  verification_status text not null default 'pending',
  verification_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  uploaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Preserve any existing structure and records. These are the only metadata
-- columns the application reads/writes. If a column already exists (including
-- a legacy column with a different type), ADD COLUMN IF NOT EXISTS is a no-op;
-- the operator should review any legacy type mismatch before applying.
alter table public.farm_documents
  add column if not exists farmer_id uuid,
  add column if not exists farm_id uuid,
  add column if not exists bucket_id text default 'farmer-documents',
  add column if not exists storage_path text,
  add column if not exists document_type text,
  add column if not exists file_name text,
  add column if not exists mime_type text,
  add column if not exists file_size_bytes bigint,
  add column if not exists verification_status text default 'pending',
  add column if not exists verification_notes text,
  add column if not exists reviewed_by uuid,
  add column if not exists reviewed_at timestamptz,
  add column if not exists uploaded_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();

create index if not exists farm_documents_farmer_uploaded_idx
  on public.farm_documents (farmer_id, uploaded_at desc);

create index if not exists farm_documents_farm_idx
  on public.farm_documents (farm_id);

create index if not exists farm_documents_storage_path_idx
  on public.farm_documents (bucket_id, storage_path);

alter table public.farm_documents enable row level security;

-- Only signed-in users receive table privileges. RLS below decides which rows
-- they may touch. Anonymous users intentionally receive no grant/policy.
revoke all on public.farm_documents from anon;
grant select, insert, update, delete on public.farm_documents to authenticated;

-- Fail before creating policies if the project's existing admin helper is not
-- present. This prevents silently inventing a second admin authorization model.
do $$
begin
  if to_regprocedure('private.is_admin()') is null then
    raise exception
      'private.is_admin() was not found. Review the existing admin authorization helper before applying this migration.';
  end if;
end
$$;

-- RLS policies call private.is_admin(). Authenticated callers need to resolve
-- the existing helper. These grants expose no table or Storage access.
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- RLS can restrict rows but not columns. These triggers prevent a farmer from
-- marking their own upload as approved or changing its owner/farm pointers.
-- The farmer may still reset a document to pending when replacing its file;
-- only private.is_admin() can set a review outcome.
create or replace function private.farm_documents_guard_review_fields()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verification_status := 'pending';
    new.verification_notes := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    return new;
  end if;

  if new.farmer_id is distinct from old.farmer_id
    or new.farm_id is distinct from old.farm_id
    or new.bucket_id is distinct from old.bucket_id then
    raise exception 'Farm document ownership fields cannot be changed by a farmer.'
      using errcode = '42501';
  end if;

  if new.verification_status is distinct from old.verification_status
    and new.verification_status is distinct from 'pending' then
    raise exception 'Farmers cannot approve or reject their own documents.'
      using errcode = '42501';
  end if;

  -- A farmer replacement resets review state. They cannot forge reviewer
  -- identity or a review timestamp.
  if new.verification_notes is distinct from old.verification_notes then
    new.verification_notes := null;
  end if;
  if new.reviewed_by is distinct from old.reviewed_by then
    new.reviewed_by := null;
  end if;
  if new.reviewed_at is distinct from old.reviewed_at then
    new.reviewed_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists farm_documents_guard_review_fields on public.farm_documents;
create trigger farm_documents_guard_review_fields
  before insert or update on public.farm_documents
  for each row execute function private.farm_documents_guard_review_fields();

-- Production has legacy policy names from an earlier farm-document design.
-- PostgreSQL ORs multiple permissive policies for the same command, so leaving
-- any of these in place can create a weaker path around the canonical policies
-- below (for example, a legacy owner INSERT that does not verify the farm or
-- storage path). Drop every known legacy and current name before recreating the
-- canonical policy set. DROP POLICY only changes pg_policies; it never deletes
-- farm_documents rows or Storage objects.
drop policy if exists "farm_documents_delete_admin" on public.farm_documents;
drop policy if exists "farm_documents_delete_owner" on public.farm_documents;
drop policy if exists "farm_documents_insert_owner" on public.farm_documents;
drop policy if exists "farm_documents_select_admin" on public.farm_documents;
drop policy if exists "farm_documents_select_owner" on public.farm_documents;
drop policy if exists "farm_documents_update_admin" on public.farm_documents;

-- Current canonical names are dropped as well so this migration is safe to
-- rerun and does not rely on duplicated policy definitions.
drop policy if exists "farm_documents_select_own_or_admin" on public.farm_documents;
drop policy if exists "farm_documents_insert_own_farm" on public.farm_documents;
drop policy if exists "farm_documents_update_own_or_admin" on public.farm_documents;
drop policy if exists "farm_documents_delete_own" on public.farm_documents;

create policy "farm_documents_select_own_or_admin"
  on public.farm_documents
  for select
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

create policy "farm_documents_insert_own_farm"
  on public.farm_documents
  for insert
  to authenticated
  with check (
    farmer_id = (select auth.uid())
    and exists (
      select 1
      from public.farms f
      where f.id = public.farm_documents.farm_id
        and f.farmer_id = (select auth.uid())
    )
  );

create policy "farm_documents_update_own_or_admin"
  on public.farm_documents
  for update
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Preserve the legacy admin delete capability through private.is_admin()
-- instead of leaving the old farm_documents_delete_admin policy in place.
create policy "farm_documents_delete_own"
  on public.farm_documents
  for delete
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Private bucket. `public = false` is essential: document URLs must never be
-- publicly readable. The bucket repeats the application-side type/size limits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'farmer-documents',
  'farmer-documents',
  false,
  10485760,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS. These policies apply only to this bucket and never grant
-- bucket-wide access to anonymous users or to other farmers' folders.
drop policy if exists "farmer_documents_storage_insert_own" on storage.objects;
create policy "farmer_documents_storage_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'farmer-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and exists (
      select 1
      from public.farms f
      where f.id::text = (storage.foldername(name))[2]
        and f.farmer_id = (select auth.uid())
    )
  );

drop policy if exists "farmer_documents_storage_select_own_or_admin" on storage.objects;
create policy "farmer_documents_storage_select_own_or_admin"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'farmer-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid()::text)
      or (select private.is_admin())
    )
  );

-- Replacement uploads a new object and then moves the metadata pointer, so
-- in-place Storage UPDATE is deliberately not granted. This avoids silently
-- swapping the bytes behind an already-approved metadata record.

drop policy if exists "farmer_documents_storage_delete_own" on storage.objects;
create policy "farmer_documents_storage_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'farmer-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

commit;
