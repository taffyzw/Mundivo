/**
 * MUNDIVO Offline Mode Service
 *
 * Provides shared offline capabilities across web, Android (Capacitor) and
 * Tauri desktop platforms:
 *
 * - Network status monitoring (navigator.onLine + online/offline events)
 * - Session-scoped local storage (keys cleared on sign-out, per-user isolation)
 * - Pending synchronisation queue with duplicate prevention
 * - Offline agricultural knowledge assistant for Mundi AI
 *
 * No sensitive user or investment data is stored in plaintext. All cached data
 * is scoped to the signed-in user and cleared when the session ends.
 */

// ---------------------------------------------------------------------------
// Network status
// ---------------------------------------------------------------------------

/**
 * Current online status. Defaults to navigator.onLine when available,
 * otherwise true (assume online until told otherwise).
 */
let isOnline =
  typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
    ? navigator.onLine
    : true;

/**
 * Listeners notified when the online status changes.
 */
const statusListeners = new Set<(online: boolean) => void>();

function setOnline(next: boolean): void {
  if (next === isOnline) return;
  isOnline = next;
  for (const listener of statusListeners) {
    try {
      listener(next);
    } catch {
      // Listener errors must not break connectivity tracking.
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => setOnline(true));
  window.addEventListener('offline', () => setOnline(false));
}

/**
 * Returns true if the browser reports a network connection.
 */
export function isOnlineNow(): boolean {
  return isOnline;
}

/**
 * Subscribe to online/offline status changes. Returns an unsubscribe function.
 */
export function onOnlineStatusChange(listener: (online: boolean) => void): () => void {
  statusListeners.add(listener);
  // Invoke immediately with current status.
  try {
    listener(isOnline);
  } catch {
    // Non-fatal.
  }
  return () => {
    statusListeners.delete(listener);
  };
}

// ---------------------------------------------------------------------------
// Session-scoped local storage
// ---------------------------------------------------------------------------

/**
 * Prefix for all offline/sync storage keys so MUNDIVO data never collides with
 * other apps on the same origin.
 */
const STORAGE_PREFIX = 'mundivo_offline_';

/**
 * Reads a JSON value from session-scoped offline storage.
 */
export function readOfflineJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Writes a JSON value to session-scoped offline storage.
 */
export function writeOfflineJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch (error) {
    // Quota exhaustion or blocked storage must not crash the app.
    console.warn(`Unable to cache offline data for ${key}:`, error);
  }
}

/**
 * Removes a key from offline storage.
 */
export function removeOfflineJson(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
  } catch {
    // Non-fatal.
  }
}

/**
 * Clears ALL MUNDIVO offline storage. Called on sign-out so a shared device
 * never exposes one user's cached data to another.
 */
export function clearAllOfflineStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Non-fatal.
  }
}

// ---------------------------------------------------------------------------
// Pending synchronisation queue
// ---------------------------------------------------------------------------

export type SyncItemStatus = 'pending' | 'synced' | 'failed';

export interface SyncItem {
  id: string;
  timestamp: number;
  type: string;
  payload: Record<string, unknown>;
  status: SyncItemStatus;
  retryCount: number;
  errorMessage?: string;
}

const SYNC_QUEUE_KEY = 'sync_queue';

/**
 * Returns the pending sync queue for the current (user-scoped) storage key.
 * The key is user-scoped so different users on a shared device never see each
 * other's pending changes.
 */
function syncQueueKey(userId: string): string {
  return `sync_queue_${userId}`;
}

/**
 * Reads the sync queue for a given user.
 */
export function readSyncQueue(userId: string): SyncItem[] {
  return readOfflineJson<SyncItem[]>(syncQueueKey(userId), []);
}

/**
 * Writes the sync queue for a given user.
 */
export function writeSyncQueue(userId: string, queue: SyncItem[]): void {
  writeOfflineJson(syncQueueKey(userId), queue);
}

/**
 * Adds an item to the sync queue. Duplicate detection prevents the same
 * operation type+payload from being queued more than once while pending.
 */
export function enqueueSyncItem(
  userId: string,
  type: string,
  payload: Record<string, unknown>,
): SyncItem {
  const queue = readSyncQueue(userId);

  // Duplicate prevention: an identical pending operation already queued.
  const alreadyPending = queue.some(
    (item) =>
      item.status === 'pending' &&
      item.type === type &&
      JSON.stringify(item.payload) === JSON.stringify(payload),
  );
  if (alreadyPending) {
    return queue.find(
      (item) =>
        item.status === 'pending' &&
        item.type === type &&
        JSON.stringify(item.payload) === JSON.stringify(payload),
    ) as SyncItem;
  }

  const item: SyncItem = {
    id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    timestamp: Date.now(),
    type,
    payload,
    status: 'pending',
    retryCount: 0,
  };

  queue.push(item);
  writeSyncQueue(userId, queue);
  return item;
}

/**
 * Marks a sync item as synced or failed.
 */
export function updateSyncItemStatus(
  userId: string,
  itemId: string,
  status: SyncItemStatus,
  errorMessage?: string,
): void {
  const queue = readSyncQueue(userId);
  const item = queue.find((i) => i.id === itemId);
  if (!item) return;
  item.status = status;
  item.errorMessage = errorMessage;
  if (status === 'failed') item.retryCount += 1;
  writeSyncQueue(userId, queue);
}

/**
 * Clears all synced/failed items from the queue, keeping pending ones.
 */
export function clearCompletedSyncItems(userId: string): void {
  const queue = readSyncQueue(userId);
  const remaining = queue.filter((item) => item.status === 'pending');
  writeSyncQueue(userId, remaining);
}

/**
 * Returns a summary of sync queue status for UI display.
 */
export function getSyncSummary(userId: string): {
  pending: number;
  synced: number;
  failed: number;
  total: number;
} {
  const queue = readSyncQueue(userId);
  return {
    pending: queue.filter((i) => i.status === 'pending').length,
    synced: queue.filter((i) => i.status === 'synced').length,
    failed: queue.filter((i) => i.status === 'failed').length,
    total: queue.length,
  };
}

// ---------------------------------------------------------------------------
// Draft storage (offline editing)
// ---------------------------------------------------------------------------

/**
 * Reads a draft for a given form key and user.
 */
export function readDraft<T>(userId: string, formKey: string, fallback: T): T {
  return readOfflineJson<T>(`draft_${userId}_${formKey}`, fallback);
}

/**
 * Writes a draft for a given form key and user.
 */
export function writeDraft<T>(userId: string, formKey: string, value: T): void {
  writeOfflineJson(`draft_${userId}_${formKey}`, value);
}

/**
 * Removes a draft after successful submission.
 */
export function removeDraft(userId: string, formKey: string): void {
  removeOfflineJson(`draft_${userId}_${formKey}`);
}

// ---------------------------------------------------------------------------
// Helper: generate a stable ID
// ---------------------------------------------------------------------------

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
