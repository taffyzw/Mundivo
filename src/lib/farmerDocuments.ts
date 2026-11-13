import type { FarmerDocument, VerificationStatus } from '../types';
import { supabase } from './supabase';

export const FARMER_DOCUMENTS_BUCKET = 'farmer-documents';
export const FARMER_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const FARMER_DOCUMENT_SIGNED_URL_TTL_SECONDS = 5 * 60;
const FARMER_DOCUMENT_MAX_TYPE_LENGTH = 120;

const ALLOWED_EXTENSION_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const FARMER_DOCUMENT_ACCEPT = Object.keys(ALLOWED_EXTENSION_MIME).join(',');

export const FARMER_DOCUMENT_TYPES = [
  'National ID / Identity Verification',
  'Land Ownership / Lease Verification',
  'Farm Registration Document',
  'Agritex Inspection Certificate',
  'Company Registration / CR14',
  'Tax Clearance',
  'Farm Verification Photo',
  'Other Farmer Verification Document',
] as const;

export type FarmerDocumentErrorCode =
  | 'auth'
  | 'validation'
  | 'permission'
  | 'schema'
  | 'farm'
  | 'storage'
  | 'metadata'
  | 'unknown';

export class FarmerDocumentError extends Error {
  code: FarmerDocumentErrorCode;

  constructor(code: FarmerDocumentErrorCode, message: string) {
    super(message);
    this.name = 'FarmerDocumentError';
    this.code = code;
  }
}

type FarmDocumentRow = {
  id: string | number;
  farmer_id: string;
  farm_id: string;
  bucket_id: string | null;
  storage_path: string;
  document_type: string;
  file_name: string;
  mime_type: string | null;
  file_size_bytes: number | null;
  verification_status: string | null;
  verification_notes: string | null;
  uploaded_at: string | null;
};

/**
 * A document that is backed by a verified Supabase Storage object. Unlike the
 * legacy in-session/demo document shape, every storage field is guaranteed.
 */
export type StoredFarmerDocument = FarmerDocument & {
  id: string;
  farmerId: string;
  farmId: string;
  bucketId: string;
  storagePath: string;
};

const normalizeDocumentStatus = (status: string | null | undefined): VerificationStatus => {
  if (status === 'approved' || status === 'verified') return 'verified';
  if (status === 'rejected') return 'rejected';
  if (status === 'unverified') return 'unverified';
  return 'pending';
};

const errorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }
  return '';
};

const errorCode = (error: unknown): string => {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') return code;
  }
  return '';
};

const isAuthenticationFailure = (error: unknown): boolean => {
  const message = errorMessage(error).toLowerCase();
  return message.includes('jwt')
    || message.includes('session') && message.includes('expired')
    || message.includes('not authenticated')
    || message.includes('unauthorized');
};

const isNetworkFailure = (error: unknown): boolean => {
  const message = errorMessage(error).toLowerCase();
  return message.includes('failed to fetch')
    || message.includes('networkerror')
    || message.includes('network error')
    || message.includes('load failed')
    || message.includes('timeout');
};

const mapStorageError = (error: unknown): FarmerDocumentError => {
  const message = errorMessage(error).toLowerCase();
  const code = errorCode(error);

  if (isAuthenticationFailure(error) || code === '401') {
    return new FarmerDocumentError('auth', 'Your sign-in session has expired. Please sign in again before uploading documents.');
  }
  if (isNetworkFailure(error)) {
    return new FarmerDocumentError('unknown', 'The connection to secure document storage was interrupted. Check your network and try again.');
  }
  if (message.includes('bucket not found')) {
    return new FarmerDocumentError('schema', 'Document storage is not configured yet. Please contact Mundivo support.');
  }
  if (message.includes('row-level security') || message.includes('permission') || message.includes('access denied') || code === '403') {
    return new FarmerDocumentError('permission', 'You are not allowed to access this document. Please sign in with the owning farmer account.');
  }
  if (message.includes('payload too large') || message.includes('maximum allowed size') || message.includes('file size') || code === '413') {
    return new FarmerDocumentError('validation', 'That file is too large. Please upload a file smaller than 10 MB.');
  }
  if (message.includes('mime type')) {
    return new FarmerDocumentError('validation', 'That file type is not accepted. Please upload a PDF, JPG, PNG, DOC, or DOCX file.');
  }
  if (message.includes('not found')) {
    return new FarmerDocumentError('storage', 'The stored document file could not be found. It may have been removed. Please refresh the document list.');
  }
  return new FarmerDocumentError('storage', 'We could not upload the document. Your farm registration is still saved. Please try again.');
};

const mapMetadataError = (error: unknown): FarmerDocumentError => {
  const code = errorCode(error);
  const message = errorMessage(error).toLowerCase();

  if (isAuthenticationFailure(error) || code === '401') {
    return new FarmerDocumentError('auth', 'Your sign-in session has expired. Please sign in again before managing documents.');
  }
  if (isNetworkFailure(error)) {
    return new FarmerDocumentError('unknown', 'The connection to the document service was interrupted. Check your network and try again.');
  }
  if (code === 'PGRST204' || code === '42P01' || code === '42703' || message.includes('schema cache') || message.includes('does not exist')) {
    return new FarmerDocumentError('schema', 'Document storage metadata is not configured yet. Please contact Mundivo support.');
  }
  if (code === '42501' || code === 'PGRST116' || message.includes('row-level security') || message.includes('permission denied') || message.includes('no rows')) {
    return new FarmerDocumentError('permission', 'You are not allowed to change this document. It may belong to another account or your session may have changed.');
  }
  if (code === '23503') {
    return new FarmerDocumentError('farm', 'The selected farm record could not be verified. Please reload and try again.');
  }
  return new FarmerDocumentError('metadata', 'The document metadata could not be saved. Any uploaded file was rolled back. Please try again.');
};

const toStringId = (value: string | number | null | undefined): string => (
  value === null || value === undefined ? '' : String(value)
);

/**
 * Used only to reconcile an ambiguous write (for example a network failure
 * after the database accepted the insert/update but before the response was
 * received). Returns the row if it exists; the caller decides whether cleanup
 * is safe when the read itself also fails.
 */
const findDocumentByStoragePath = async (
  userId: string,
  storagePath: string,
): Promise<{ document: StoredFarmerDocument | null; error: unknown }> => {
  const { data, error } = await supabase
    .from('farm_documents')
    .select('*')
    .eq('farmer_id', userId)
    .eq('storage_path', storagePath)
    .maybeSingle();

  return {
    document: data ? mapRow(data as FarmDocumentRow) : null,
    error,
  };
};

const mapRow = (row: FarmDocumentRow): StoredFarmerDocument => {
  const parsedSize = typeof row.file_size_bytes === 'number'
    ? row.file_size_bytes
    : Number(row.file_size_bytes);
  const storagePath = row.storage_path || '';

  return {
    id: toStringId(row.id),
    farmerId: toStringId(row.farmer_id),
    farmId: toStringId(row.farm_id),
    bucketId: row.bucket_id || FARMER_DOCUMENTS_BUCKET,
    storagePath,
    name: row.file_name || storagePath.split('/').pop() || 'Verification document',
    type: row.document_type || 'Verification document',
    status: normalizeDocumentStatus(row.verification_status),
    uploadedAt: row.uploaded_at || undefined,
    mimeType: row.mime_type || undefined,
    fileSizeBytes: Number.isFinite(parsedSize) && parsedSize > 0 ? parsedSize : undefined,
    documentNumber: toStringId(row.id),
    verificationNotes: row.verification_notes || undefined,
  };
};

const getAuthenticatedUser = async (expectedUserId?: string) => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    throw new FarmerDocumentError('auth', 'Your sign-in session has expired. Please sign in again before managing documents.');
  }
  if (expectedUserId && user.id !== expectedUserId) {
    throw new FarmerDocumentError('auth', 'Your account session changed. Please reload before managing documents.');
  }
  return user;
};

const normalizeDocumentType = (value: string): string => {
  const documentType = value?.trim() || '';
  if (!documentType) {
    throw new FarmerDocumentError('validation', 'Choose a document type before uploading.');
  }
  if (documentType.length > FARMER_DOCUMENT_MAX_TYPE_LENGTH) {
    throw new FarmerDocumentError('validation', 'The selected document type is too long. Please choose a shorter label.');
  }
  return documentType;
};

/**
 * The bucket uses `{auth.uid()}/{farm_id}/{document}.{ext}`. Storage RLS is the
 * authority, but validating the shape here prevents a tampered metadata row
 * from making the client operate on another owner's object.
 */
const assertOwnedStoragePath = (
  storagePath: string,
  userId: string,
  farmId?: string,
): void => {
  const segments = storagePath.split('/');
  if (segments.length < 3 || !segments[2]) {
    throw new FarmerDocumentError('validation', 'This document has an invalid storage path.');
  }
  if (segments[0] !== userId) {
    throw new FarmerDocumentError('permission', 'You are not allowed to access this document.');
  }
  if (farmId && segments[1] !== farmId) {
    throw new FarmerDocumentError('permission', 'This document is not linked to the expected farm. Please refresh and try again.');
  }
};

const assertFarmOwnership = async (userId: string, farmId: string) => {
  const { data, error } = await supabase
    .from('farms')
    .select('id')
    .eq('id', farmId)
    .eq('farmer_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Farm ownership verification failed for document upload:', {
      userId,
      farmId,
      code: errorCode(error),
      message: errorMessage(error),
    });
    throw new FarmerDocumentError('farm', 'We could not verify your saved farm record. Please reload and try again.');
  }
  if (!data?.id) {
    throw new FarmerDocumentError('farm', 'The selected farm record could not be verified for this account.');
  }
};

export const validateFarmerDocumentFile = (file: File): { extension: string; contentType: string } => {
  if (!file || file.size <= 0) {
    throw new FarmerDocumentError('validation', 'Please choose a non-empty document file.');
  }
  if (file.size > FARMER_DOCUMENT_MAX_BYTES) {
    throw new FarmerDocumentError('validation', 'That file is larger than 10 MB. Please choose a smaller file.');
  }

  const dotIndex = file.name.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === file.name.length - 1) {
    throw new FarmerDocumentError('validation', 'Please choose a PDF, JPG, PNG, DOC, or DOCX file with a valid extension.');
  }
  const extension = file.name.slice(dotIndex).toLowerCase();
  const contentType = ALLOWED_EXTENSION_MIME[extension];
  if (!contentType) {
    throw new FarmerDocumentError('validation', 'That file type is not accepted. Please upload a PDF, JPG, PNG, DOC, or DOCX file.');
  }

  // Browsers sometimes report an empty or generic type. When they do provide a
  // specific type, require it to match the allowed extension rather than
  // trusting either value on its own.
  const declaredType = file.type.toLowerCase();
  if (declaredType && declaredType !== 'application/octet-stream' && declaredType !== contentType) {
    throw new FarmerDocumentError('validation', 'The selected file type does not match its extension. Please choose a valid PDF, JPG, PNG, DOC, or DOCX file.');
  }

  return { extension, contentType };
};

const createDocumentId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for older embedded webviews without randomUUID. This only needs
  // to be unique within the owner's folder; Supabase path RLS remains the
  // security boundary.
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};

const makeStoragePath = (
  userId: string,
  farmId: string,
  documentId: string,
  extension: string,
) => `${userId}/${farmId}/${documentId}${extension}`;

export const listFarmerDocuments = async (userId: string): Promise<StoredFarmerDocument[]> => {
  const user = await getAuthenticatedUser(userId);

  const { data, error } = await supabase
    .from('farm_documents')
    .select('*')
    .eq('farmer_id', user.id)
    .order('uploaded_at', { ascending: false });

  if (error) {
    console.error('Supabase farmer document lookup failed:', {
      userId,
      code: errorCode(error),
      message: errorMessage(error),
    });
    throw mapMetadataError(error);
  }

  return (data || []).map((row) => mapRow(row as FarmDocumentRow));
};

export const uploadFarmerDocumentToStorage = async (options: {
  file: File;
  userId: string;
  farmId: string;
  documentType: string;
}): Promise<StoredFarmerDocument> => {
  const { file, userId, farmId } = options;
  const { extension, contentType } = validateFarmerDocumentFile(file);
  const documentType = normalizeDocumentType(options.documentType);
  const user = await getAuthenticatedUser(userId);
  await assertFarmOwnership(user.id, farmId);

  const documentId = createDocumentId();
  const storagePath = makeStoragePath(user.id, farmId, documentId, extension);

  const { error: uploadError } = await supabase.storage
    .from(FARMER_DOCUMENTS_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      contentType,
      upsert: false,
      metadata: {
        farmerId: user.id,
        farmId,
        documentType,
      },
    });

  if (uploadError) {
    console.error('Supabase Storage document upload failed:', {
      userId: user.id,
      farmId,
      code: errorCode(uploadError),
      message: errorMessage(uploadError),
    });
    throw mapStorageError(uploadError);
  }

  const { data, error: metadataError } = await supabase
    .from('farm_documents')
    .insert({
      farmer_id: user.id,
      farm_id: farmId,
      bucket_id: FARMER_DOCUMENTS_BUCKET,
      storage_path: storagePath,
      document_type: documentType,
      file_name: file.name,
      mime_type: contentType,
      file_size_bytes: file.size,
      verification_status: 'pending',
      uploaded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (metadataError || !data) {
    console.error('Supabase document metadata insert failed:', {
      userId: user.id,
      farmId,
      code: errorCode(metadataError),
      message: errorMessage(metadataError),
    });

    // A network failure can happen after the database committed the insert.
    // Check the deterministic storage path before deleting the object; deleting
    // it blindly would leave a metadata row pointing at a missing file.
    const { document: recovered, error: recoveryError } = await findDocumentByStoragePath(user.id, storagePath);
    if (recovered) {
      return recovered;
    }
    if (recoveryError && isNetworkFailure(recoveryError)) {
      // We cannot determine whether the insert committed. Keep the object for
      // now and ask the user to refresh; a later successful read will reveal
      // the metadata row, or support can reconcile the orphaned object.
      throw new FarmerDocumentError(
        'unknown',
        'The upload could not be confirmed because the connection was interrupted. Refresh the page before retrying, and contact Mundivo support if the document is not listed.',
      );
    }

    // Never leave an unreferenced file behind when the database write failed.
    const { error: cleanupError } = await supabase.storage
      .from(FARMER_DOCUMENTS_BUCKET)
      .remove([storagePath]);
    if (cleanupError) {
      console.error('Supabase Storage cleanup after metadata failure failed:', {
        storagePath,
        message: errorMessage(cleanupError),
      });
    }
    throw mapMetadataError(metadataError);
  }

  return mapRow(data as FarmDocumentRow);
};

export const createFarmerDocumentSignedUrl = async (
  storagePath: string,
  expiresIn = FARMER_DOCUMENT_SIGNED_URL_TTL_SECONDS,
): Promise<string> => {
  const normalizedPath = storagePath?.trim().replace(/^\/+/, '') || '';
  if (!normalizedPath) {
    throw new FarmerDocumentError('validation', 'This document has no stored file path.');
  }
  if (normalizedPath.includes('..')) {
    throw new FarmerDocumentError('validation', 'This document has an invalid storage path.');
  }
  if (!Number.isFinite(expiresIn) || expiresIn < 30 || expiresIn > 60 * 60) {
    throw new FarmerDocumentError('validation', 'The signed link duration is invalid.');
  }

  const { data, error } = await supabase.storage
    .from(FARMER_DOCUMENTS_BUCKET)
    .createSignedUrl(normalizedPath, expiresIn);

  if (error || !data?.signedUrl) {
    console.error('Supabase signed document URL creation failed:', {
      storagePath: normalizedPath,
      code: errorCode(error),
      message: errorMessage(error),
    });
    throw mapStorageError(error);
  }

  return data.signedUrl;
};

export const replaceFarmerDocumentInStorage = async (options: {
  document: FarmerDocument;
  file: File;
  userId: string;
}): Promise<StoredFarmerDocument> => {
  const { document, file, userId } = options;
  const { extension, contentType } = validateFarmerDocumentFile(file);
  const documentType = normalizeDocumentType(document.type);
  const user = await getAuthenticatedUser(userId);

  if (!document.id || !document.farmerId || !document.farmId) {
    throw new FarmerDocumentError('validation', 'This document is missing storage information and cannot be replaced.');
  }
  if (document.farmerId !== user.id) {
    throw new FarmerDocumentError('permission', 'You are not allowed to replace this document.');
  }
  await assertFarmOwnership(user.id, document.farmId);

  if (document.storagePath) {
    assertOwnedStoragePath(document.storagePath, user.id, document.farmId);
  }

  const newStoragePath = makeStoragePath(
    user.id,
    document.farmId,
    `${document.id}-${Date.now()}`,
    extension,
  );

  const { error: uploadError } = await supabase.storage
    .from(FARMER_DOCUMENTS_BUCKET)
    .upload(newStoragePath, file, {
      cacheControl: '3600',
      contentType,
      upsert: false,
      metadata: {
        farmerId: user.id,
        farmId: document.farmId,
        documentType,
      },
    });

  if (uploadError) {
    console.error('Supabase Storage document replacement upload failed:', {
      userId: user.id,
      documentId: document.id,
      code: errorCode(uploadError),
      message: errorMessage(uploadError),
    });
    throw mapStorageError(uploadError);
  }

  // The storage_path predicate prevents two tabs from silently replacing the
  // same row with different files. If another replacement won the race, this
  // update matches no row and the newly uploaded object is rolled back below.
  let replacementQuery = supabase
    .from('farm_documents')
    .update({
      bucket_id: FARMER_DOCUMENTS_BUCKET,
      storage_path: newStoragePath,
      document_type: documentType,
      file_name: file.name,
      mime_type: contentType,
      file_size_bytes: file.size,
      verification_status: 'pending',
      verification_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      uploaded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', document.id)
    .eq('farmer_id', user.id);

  if (document.storagePath) {
    replacementQuery = replacementQuery.eq('storage_path', document.storagePath);
  }

  const { data, error: metadataError } = await replacementQuery
    .select('*')
    .single();

  let savedDocument = data ? mapRow(data as FarmDocumentRow) : null;

  if (!savedDocument) {
    console.error('Supabase document replacement metadata update failed:', {
      userId: user.id,
      documentId: document.id,
      code: errorCode(metadataError),
      message: errorMessage(metadataError),
    });

    // Reconcile an ambiguous network failure before deciding that the new
    // object is orphaned. If the update committed, this row will be present.
    const { document: recovered, error: recoveryError } = await findDocumentByStoragePath(user.id, newStoragePath);
    if (recovered && recovered.id === document.id) {
      savedDocument = recovered;
    } else {
      if (recoveryError && isNetworkFailure(recoveryError)) {
        throw new FarmerDocumentError(
          'unknown',
          'The replacement could not be confirmed because the connection was interrupted. Refresh the page before retrying, and do not upload the file again until the document list reloads.',
        );
      }

      const { error: cleanupError } = await supabase.storage
        .from(FARMER_DOCUMENTS_BUCKET)
        .remove([newStoragePath]);
      if (cleanupError) {
        console.error('Supabase Storage cleanup after replacement metadata failure failed:', {
          storagePath: newStoragePath,
          message: errorMessage(cleanupError),
        });
      }
      throw mapMetadataError(metadataError);
    }
  }

  if (document.storagePath && document.storagePath !== newStoragePath) {
    const { error: removeOldError } = await supabase.storage
      .from(FARMER_DOCUMENTS_BUCKET)
      .remove([document.storagePath]);
    if (removeOldError) {
      // The replacement has already succeeded. Keep the old object rather than
      // failing the user's replacement or deleting the new verified record.
      console.warn('Old document object could not be removed after replacement:', {
        storagePath: document.storagePath,
        message: errorMessage(removeOldError),
      });
    }
  }

  return savedDocument;
};

export const deleteFarmerDocumentFromStorage = async (document: FarmerDocument, userId: string): Promise<void> => {
  const user = await getAuthenticatedUser(userId);
  if (!document.id || !document.farmerId) {
    throw new FarmerDocumentError('validation', 'This document is missing its record information and cannot be deleted.');
  }
  if (document.farmerId !== user.id) {
    throw new FarmerDocumentError('permission', 'You are not allowed to delete this document.');
  }

  // Remove the object first. If the metadata delete then fails (for example a
  // transient network error), the user can retry and the missing object is
  // treated as already removed, so the retry can finish the metadata cleanup.
  if (document.storagePath) {
    const segments = document.storagePath.split('/');
    const ownerMatches = segments[0] === user.id;
    const bucketMatches = (document.bucketId || FARMER_DOCUMENTS_BUCKET) === FARMER_DOCUMENTS_BUCKET;

    if (ownerMatches && bucketMatches && segments.length >= 3) {
      const { error: storageError } = await supabase.storage
        .from(FARMER_DOCUMENTS_BUCKET)
        .remove([document.storagePath]);
      if (storageError) {
        const message = errorMessage(storageError).toLowerCase();
        if (!message.includes('not found')) {
          throw mapStorageError(storageError);
        }
      }
    } else {
      // Legacy metadata may point outside the current bucket/path convention.
      // Do not attempt to delete a foreign object; still allow the owner to
      // remove the stale metadata row.
      console.warn('Skipping storage cleanup for a legacy or foreign document path:', {
        documentId: document.id,
        bucketId: document.bucketId,
      });
    }
  }

  const { data, error: metadataError } = await supabase
    .from('farm_documents')
    .delete()
    .eq('id', document.id)
    .eq('farmer_id', user.id)
    .select('id');

  if (metadataError) {
    console.error('Supabase document metadata delete failed:', {
      userId: user.id,
      documentId: document.id,
      code: errorCode(metadataError),
      message: errorMessage(metadataError),
    });
    throw mapMetadataError(metadataError);
  }

  if (!data || data.length === 0) {
    // If the delete response was lost, the row may already be gone. Re-read it
    // so a successful deletion is not reported as a failure.
    const { data: remaining, error: reconciliationError } = await supabase
      .from('farm_documents')
      .select('id')
      .eq('id', document.id)
      .eq('farmer_id', user.id)
      .maybeSingle();

    if (!reconciliationError && !remaining) {
      return;
    }

    throw new FarmerDocumentError(
      'permission',
      'The document record could not be confirmed as deleted. Refresh the list and try again, or contact Mundivo support.',
    );
  }
};

export const listAllFarmerDocumentsForAdmin = async (): Promise<StoredFarmerDocument[]> => {
  // This validates the session, not the role. The database policy using
  // private.is_admin() is the authority for whether rows are visible.
  await getAuthenticatedUser();

  const { data, error } = await supabase
    .from('farm_documents')
    .select('*')
    .order('uploaded_at', { ascending: false });

  if (error) {
    console.error('Supabase admin document queue lookup failed:', {
      code: errorCode(error),
      message: errorMessage(error),
    });
    throw mapMetadataError(error);
  }

  return (data || []).map((row) => mapRow(row as FarmDocumentRow));
};

export const reviewFarmerDocumentRecord = async (options: {
  documentId: string;
  adminId: string;
  status: 'approved' | 'rejected' | 'pending';
  notes?: string;
}): Promise<StoredFarmerDocument> => {
  const { documentId, adminId, status, notes } = options;
  if (!documentId) {
    throw new FarmerDocumentError('validation', 'This review request is missing a document identifier.');
  }
  if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
    throw new FarmerDocumentError('validation', 'The selected review status is not valid.');
  }

  const admin = await getAuthenticatedUser(adminId);
  const cleanedNotes = notes?.trim() || null;
  if (cleanedNotes && cleanedNotes.length > 2000) {
    throw new FarmerDocumentError('validation', 'Review notes must be 2,000 characters or fewer.');
  }
  if (status === 'rejected' && !cleanedNotes) {
    throw new FarmerDocumentError('validation', 'Add a note explaining why the document was rejected.');
  }

  const { data, error } = await supabase
    .from('farm_documents')
    .update({
      verification_status: status,
      verification_notes: cleanedNotes,
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', documentId)
    .select('*')
    .single();

  if (error || !data) {
    console.error('Supabase document review update failed:', {
      documentId,
      adminId,
      code: errorCode(error),
      message: errorMessage(error),
    });
    throw mapMetadataError(error);
  }

  return mapRow(data as FarmDocumentRow);
};

export const formatFarmerDocumentDate = (value?: string): string => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatFarmerDocumentSize = (bytes?: number): string => {
  if (typeof bytes !== 'number' || bytes <= 0) return 'Size unavailable';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};
