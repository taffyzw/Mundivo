import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';

/**
 * The offline storage service reads `window.localStorage` at call time. Node
 * has neither, so install a minimal in-memory polyfill *before* importing the
 * module under test.
 */
class MemoryStorage {
  private store = new Map<string, string>();
  get length(): number { return this.store.size; }
  key(index: number): string | null { return [...this.store.keys()][index] ?? null; }
  getItem(key: string): string | null { return this.store.get(key) ?? null; }
  setItem(key: string, value: string): void { this.store.set(key, String(value)); }
  removeItem(key: string): void { this.store.delete(key); }
  clear(): void { this.store.clear(); }
}

(globalThis as Record<string, unknown>).window = globalThis;
(globalThis as Record<string, unknown>).addEventListener = () => {};
Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});

const {
  readOfflineJson,
  writeOfflineJson,
  removeOfflineJson,
  clearAllOfflineStorage,
} = await import('../src/lib/offline');

describe('offline storage (session-scoped localStorage)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('writes and reads a JSON value', () => {
    writeOfflineJson('test_key', { foo: 'bar', number: 42 });
    const result = readOfflineJson<{ foo: string; number: number }>('test_key', { foo: '', number: 0 });
    assert.deepEqual(result, { foo: 'bar', number: 42 });
  });

  it('returns fallback when key does not exist', () => {
    assert.deepEqual(readOfflineJson('missing_key', { default: true }), { default: true });
  });

  it('returns fallback for malformed JSON', () => {
    localStorage.setItem('mundivo_offline_bad_key', '{not valid json');
    assert.deepEqual(readOfflineJson('bad_key', { fallback: 'value' }), { fallback: 'value' });
  });

  it('removes a key', () => {
    writeOfflineJson('temp_key', { value: 1 });
    removeOfflineJson('temp_key');
    assert.deepEqual(readOfflineJson('temp_key', { gone: true }), { gone: true });
  });

  it('clears all MUNDIVO offline storage but preserves unrelated keys', () => {
    writeOfflineJson('key_a', { a: 1 });
    writeOfflineJson('key_b', { b: 2 });
    localStorage.setItem('other_app_key', 'preserve');
    clearAllOfflineStorage();
    assert.deepEqual(readOfflineJson('key_a', { gone: true }), { gone: true });
    assert.deepEqual(readOfflineJson('key_b', { gone: true }), { gone: true });
    assert.equal(localStorage.getItem('other_app_key'), 'preserve');
  });

  it('isolates storage between users via separate keys', () => {
    writeOfflineJson('draft_user_a_profile', { user: 'a' });
    writeOfflineJson('draft_user_b_profile', { user: 'b' });
    assert.deepEqual(readOfflineJson('draft_user_a_profile', { user: '' }), { user: 'a' });
    assert.deepEqual(readOfflineJson('draft_user_b_profile', { user: '' }), { user: 'b' });
  });
});
