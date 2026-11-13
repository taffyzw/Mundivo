-- Mundivo farmer verification document storage hardening
--
-- Apply this migration after 202611070001_farmer_documents_storage.sql.
-- It is rerunnable and data-preserving: it replaces RLS policy definitions,
-- including known legacy policy names, but does not delete documents, metadata
-- rows or Storage objects. Review it in the Supabase SQL editor or apply it
-- with the Supabase CLI. Do not apply it automatically during a web deployment.
--
-- Requirements from the existing project:
--   * public.farms(id uuid, farmer_id uuid)
--   * public.farm_documents (created by the previous migration)
--   * private.is_admin() -- the project's existing admin authorization helper
--
-- This migration deliberately does not define a second admin model. If the
-- helper is missing, the migration stops before changing policies so that an
-- operator can review the project's existing authorization design.

begin;

do $$
begin
  if to_regclass('public.farm_documents') is null then
    raise exception
      'public.farm_documents was not found. Apply 202611070001_farmer_documents_storage.sql first.';
  end if;

  if to_regprocedure('private.is_admin()') is null then
    raise exception
      'private.is_admin() was not found. Review the existing admin authorization helper before applying this migration.';
  end if;
end
$$;

-- A UUID primary key should have a server-side default so the client never
-- needs to invent a database identifier. This is a no-op when the default is
-- already present and is skipped for non-UUID legacy identifiers.
do $$
declare
  id_type text;
begin
  select c.data_type
    into id_type
    from information_schema.columns c
   where c.table_schema = 'public'
     and c.table_name = 'farm_documents'
     and c.column_name = 'id';

  if id_type = 'uuid' then
    alter table public.farm_documents
      alter column id set default gen_random_uuid();
  end if;
end
$$;

-- RLS policies call private.is_admin(); authenticated callers need to be able
-- to execute the existing helper. This grants no table or bucket access.
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Anonymous visitors must never read document metadata. Authenticated users
-- still only see rows allowed by the RLS policies below.
revoke all on public.farm_documents from anon;
grant select, insert, update, delete on public.farm_documents to authenticated;

-- Re-assert the private bucket configuration in case the previous migration
-- was applied manually without the bucket block.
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

-- Remove production legacy policy names again. The updated initial migration
-- already does this, but this block keeps the hardening migration safe when the
-- initial migration was applied before the legacy cleanup was added. PostgreSQL
-- ORs permissive policies, so an old owner INSERT/UPDATE policy left behind
-- would bypass the path and farm checks created below.
drop policy if exists "farm_documents_delete_admin" on public.farm_documents;
drop policy if exists "farm_documents_delete_owner" on public.farm_documents;
drop policy if exists "farm_documents_insert_owner" on public.farm_documents;
drop policy if exists "farm_documents_select_admin" on public.farm_documents;
drop policy if exists "farm_documents_select_owner" on public.farm_documents;
drop policy if exists "farm_documents_update_admin" on public.farm_documents;

-- Farmers may create metadata only for their own farm and only for a path in
-- their own storage folder. Admins are intentionally not granted INSERT here;
-- admin access is for reviewing existing rows.
drop policy if exists "farm_documents_insert_own_farm" on public.farm_documents;
create policy "farm_documents_insert_own_farm"
  on public.farm_documents
  for insert
  to authenticated
  with check (
    farmer_id = (select auth.uid())
    and bucket_id = 'farmer-documents'
    and storage_path is not null
    and split_part(storage_path, '/', 1) = (select auth.uid()::text)
    and split_part(storage_path, '/', 2) = farm_id::text
    and coalesce(array_length(string_to_array(storage_path, '/'), 1), 0) >= 3
    and exists (
      select 1
      from public.farms f
      where f.id = public.farm_documents.farm_id
        and f.farmer_id = (select auth.uid())
    )
  );

drop policy if exists "farm_documents_select_own_or_admin" on public.farm_documents;
create policy "farm_documents_select_own_or_admin"
  on public.farm_documents
  for select
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

drop policy if exists "farm_documents_update_own_or_admin" on public.farm_documents;
create policy "farm_documents_update_own_or_admin"
  on public.farm_documents
  for update
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  )
  with check (
    (
      farmer_id = (select auth.uid())
      and bucket_id = 'farmer-documents'
      and storage_path is not null
      and split_part(storage_path, '/', 1) = (select auth.uid()::text)
      and split_part(storage_path, '/', 2) = farm_id::text
      and coalesce(array_length(string_to_array(storage_path, '/'), 1), 0) >= 3
    )
    or (select private.is_admin())
  );

drop policy if exists "farm_documents_delete_own" on public.farm_documents;
-- Preserve the legacy admin delete capability through private.is_admin()
-- instead of retaining the old farm_documents_delete_admin policy.
create policy "farm_documents_delete_own"
  on public.farm_documents
  for delete
  to authenticated
  using (
    farmer_id = (select auth.uid())
    or (select private.is_admin())
  );

-- Column-level rules that RLS cannot express. A farmer can never award a
-- review outcome, and any replacement of the stored file/document identity
-- returns the row to pending and clears all previous review information.
create or replace function private.farm_documents_guard_review_fields()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  current_uid uuid := auth.uid();
  path_owner text;
  path_farm text;
  storage_changed boolean;
begin
  -- Admin review updates pass through. Authorization for the admin identity
  -- itself is defined by the project's private.is_admin() helper.
  if private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if current_uid is null then
      raise exception 'Authentication is required to create a farm document.'
        using errcode = '42501';
    end if;

    if new.farmer_id is distinct from current_uid then
      raise exception 'Farm document ownership must match the authenticated farmer.'
        using errcode = '42501';
    end if;
    if new.bucket_id is distinct from 'farmer-documents' then
      raise exception 'Farm documents must use the private farmer-documents bucket.'
        using errcode = '42501';
    end if;

    path_owner := split_part(coalesce(new.storage_path, ''), '/', 1);
    path_farm := split_part(coalesce(new.storage_path, ''), '/', 2);
    if coalesce(new.storage_path, '') = ''
      or path_owner is distinct from current_uid::text
      or path_farm is distinct from new.farm_id::text
      or coalesce(array_length(string_to_array(new.storage_path, '/'), 1), 0) < 3 then
      raise exception 'Farm document storage path must be {{auth.uid()}}/{{farm_id}}/{{document}}.'
        using errcode = '42501';
    end if;

    new.verification_status := 'pending';
    new.verification_notes := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.uploaded_at := coalesce(new.uploaded_at, now());
    new.updated_at := now();
    return new;
  end if;

  -- UPDATE by a farmer (the admin branch returned above).
  if new.farmer_id is distinct from old.farmer_id
    or new.farm_id is distinct from old.farm_id
    or new.bucket_id is distinct from old.bucket_id then
    raise exception 'Farm document ownership fields cannot be changed by a farmer.'
      using errcode = '42501';
  end if;

  storage_changed := new.storage_path is distinct from old.storage_path
    or new.document_type is distinct from old.document_type
    or new.file_name is distinct from old.file_name
    or new.mime_type is distinct from old.mime_type
    or new.file_size_bytes is distinct from old.file_size_bytes;

  if storage_changed then
    path_owner := split_part(coalesce(new.storage_path, ''), '/', 1);
    path_farm := split_part(coalesce(new.storage_path, ''), '/', 2);
    if new.bucket_id is distinct from 'farmer-documents'
      or coalesce(new.storage_path, '') = ''
      or path_owner is distinct from current_uid::text
      or path_farm is distinct from new.farm_id::text
      or coalesce(array_length(string_to_array(new.storage_path, '/'), 1), 0) < 3 then
      raise exception 'Replacement farm document path must remain inside the owner''s farm folder.'
        using errcode = '42501';
    end if;

    -- Replacing bytes or changing the document identity invalidates the old
    -- review. The farmer cannot keep an approved status on a new file.
    new.verification_status := 'pending';
    new.verification_notes := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.uploaded_at := now();
    new.updated_at := now();
    return new;
  end if;

  if new.verification_status is distinct from old.verification_status then
    if new.verification_status is distinct from 'pending' then
      raise exception 'Farmers cannot approve or reject their own documents.'
        using errcode = '42501';
    end if;
    new.verification_notes := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;

  -- A farmer cannot forge reviewer identity or a review timestamp.
  if new.verification_notes is distinct from old.verification_notes then
    new.verification_notes := null;
  end if;
  if new.reviewed_by is distinct from old.reviewed_by then
    new.reviewed_by := null;
  end if;
  if new.reviewed_at is distinct from old.reviewed_at then
    new.reviewed_at := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists farm_documents_guard_review_fields on public.farm_documents;
create trigger farm_documents_guard_review_fields
  before insert or update on public.farm_documents
  for each row execute function private.farm_documents_guard_review_fields();

-- Storage object policies. The first path segment is always auth.uid(); the
-- second is the farm ID that must belong to that same farmer. Admin SELECT is
-- allowed only through private.is_admin().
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
      (
        (storage.foldername(name))[1] = (select auth.uid()::text)
        and exists (
          select 1
          from public.farms f
          where f.id::text = (storage.foldername(name))[2]
            and f.farmer_id = (select auth.uid())
        )
      )
      or (select private.is_admin())
    )
  );

-- Replacement uploads a new object and then moves the metadata pointer, so
-- in-place Storage UPDATE is deliberately not granted. This prevents silently
-- swapping the bytes behind an already-reviewed metadata record.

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
