import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';

class MemoryStorage {
  private store = new Map<string, string>();
  get length(): number { return this.store.size; }
  key(index: number): string | null { return [...this.store.keys()][index] ?? null; }
  getItem(key: string): string | null { return this.store.get(key) ?? null; }
  setItem(key: string, value: string): void { this.store.set(key, String(value)); }
  removeItem(key: string): void { this.store.delete(key); }
  clear(): void { this.store.clear(); }
}

const listeners = new Map<string, Set<() => void>>();
(globalThis as Record<string, unknown>).window = globalThis;
Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});
Object.defineProperty(globalThis, 'navigator', {
  value: { onLine: true },
  configurable: true,
  writable: true,
});
(globalThis as Record<string, unknown>).addEventListener = (event: string, handler: () => void) => {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event)!.add(handler);
};

const {
  enqueueSyncItem,
  updateSyncItemStatus,
  clearCompletedSyncItems,
  getSyncSummary,
  readSyncQueue,
  onOnlineStatusChange,
} = await import('../src/lib/offline');

const TEST_USER = 'test_user_123';

describe('offline sync queue', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('enqueues a new sync item', () => {
    const item = enqueueSyncItem(TEST_USER, 'save_profile', { farmName: 'Test Farm' });
    assert.equal(item.type, 'save_profile');
    assert.equal(item.status, 'pending');
    assert.deepEqual(item.payload, { farmName: 'Test Farm' });
    assert.equal(item.retryCount, 0);
    assert.ok(item.id.startsWith('sync_'));
  });

  it('prevents duplicate pending submissions', () => {
    const payload = { farmName: 'Duplicate Farm' };
    const first = enqueueSyncItem(TEST_USER, 'save_profile', payload);
    const second = enqueueSyncItem(TEST_USER, 'save_profile', payload);
    assert.equal(first.id, second.id);
    assert.equal(readSyncQueue(TEST_USER).filter((i) => i.type === 'save_profile').length, 1);
  });

  it('allows different operation types with the same payload shape', () => {
    enqueueSyncItem(TEST_USER, 'save_profile', { name: 'A' });
    enqueueSyncItem(TEST_USER, 'create_product', { name: 'A' });
    assert.equal(readSyncQueue(TEST_USER).length, 2);
  });

  it('marks an item as synced only after server confirmation is recorded', () => {
    const item = enqueueSyncItem(TEST_USER, 'save_profile', { farmName: 'Status Test' });
    assert.equal(readSyncQueue(TEST_USER)[0].status, 'pending');
    updateSyncItemStatus(TEST_USER, item.id, 'synced');
    const updated = readSyncQueue(TEST_USER).find((i) => i.id === item.id);
    assert.equal(updated?.status, 'synced');
    assert.equal(updated?.errorMessage, undefined);
  });

  it('records failure with an error message and increments retries', () => {
    const item = enqueueSyncItem(TEST_USER, 'save_profile', { farmName: 'Fail Test' });
    updateSyncItemStatus(TEST_USER, item.id, 'failed', 'Network timeout');
    const updated = readSyncQueue(TEST_USER).find((i) => i.id === item.id);
    assert.equal(updated?.status, 'failed');
    assert.equal(updated?.errorMessage, 'Network timeout');
    assert.equal(updated?.retryCount, 1);
  });

  it('clears completed items while keeping pending work', () => {
    const pending = enqueueSyncItem(TEST_USER, 'save_profile', { name: 'Pending' });
    const synced = enqueueSyncItem(TEST_USER, 'save_profile', { name: 'Synced' });
    const failed = enqueueSyncItem(TEST_USER, 'save_profile', { name: 'Failed' });
    updateSyncItemStatus(TEST_USER, synced.id, 'synced');
    updateSyncItemStatus(TEST_USER, failed.id, 'failed', 'Error');
    clearCompletedSyncItems(TEST_USER);
    const queue = readSyncQueue(TEST_USER);
    assert.equal(queue.length, 1);
    assert.equal(queue[0].id, pending.id);
    assert.equal(queue[0].status, 'pending');
  });

  it('reports a summary of pending, synced and failed changes', () => {
    const a = enqueueSyncItem(TEST_USER, 'save_profile', { name: 'A' });
    const b = enqueueSyncItem(TEST_USER, 'save_profile', { name: 'B' });
    enqueueSyncItem(TEST_USER, 'save_profile', { name: 'C' });
    updateSyncItemStatus(TEST_USER, a.id, 'synced');
    updateSyncItemStatus(TEST_USER, b.id, 'failed', 'Failed');
    const summary = getSyncSummary(TEST_USER);
    assert.equal(summary.pending, 1);
    assert.equal(summary.synced, 1);
    assert.equal(summary.failed, 1);
    assert.equal(summary.total, 3);
  });

  it('isolates queues between users on a shared device', () => {
    enqueueSyncItem('user_alpha', 'save_profile', { name: 'Alpha' });
    enqueueSyncItem('user_beta', 'save_profile', { name: 'Beta' });
    assert.deepEqual(readSyncQueue('user_alpha')[0].payload, { name: 'Alpha' });
    assert.deepEqual(readSyncQueue('user_beta')[0].payload, { name: 'Beta' });
    assert.equal(readSyncQueue('user_alpha').length, 1);
    assert.equal(readSyncQueue('user_beta').length, 1);
  });
});

describe('offline reconnection status', () => {
  it('notifies subscribers immediately and on online/offline events', () => {
    const seen: boolean[] = [];
    const unsubscribe = onOnlineStatusChange((online) => seen.push(online));
    assert.deepEqual(seen, [true]);

    listeners.get('offline')?.forEach((handler) => handler());
    listeners.get('online')?.forEach((handler) => handler());

    assert.deepEqual(seen, [true, false, true]);
    unsubscribe();
    listeners.get('offline')?.forEach((handler) => handler());
    assert.deepEqual(seen, [true, false, true]);
  });
});
