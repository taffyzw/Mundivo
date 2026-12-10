# MUNDIVO Offline Mode

MUNDIVO supports offline use across the web, Android (Capacitor) and desktop
(Tauri) builds. The same React bundle is used everywhere; offline behaviour is
implemented in shared services under `src/lib/`.

## What works offline

- **Application access** - the app shell is bundled into the installed apps
  (Android/Tauri), and the service worker-less SPA can reopen from the local
  bundle without a network connection.
- **Mundi offline assistant** - when the device is offline, Mundi answers from
  a curated, locally bundled agricultural knowledge base
  (`src/lib/offlineKnowledge.ts`). Offline answers are explicitly labelled as
  limited knowledge-based assistance: they are NOT Gemini responses and do
  NOT use live data.
- **Cached data** - previously synchronised list data (opportunities,
  products, profiles) remains readable from local state.
- **Drafts** - forms can save drafts locally per user
  (`saveDraft` / `loadDraft` / `clearDraft` in `AppContext`).
- **Pending synchronisation queue** - supported actions can be queued while
  offline (`enqueueSync`) and marked `synced` only after the server confirms
  success (`markSyncItem`). Duplicate pending operations are rejected.

## What requires internet

These operations are refused offline with a clear message - they are never
simulated as successful:

- Payments and investment pledges/commitments
- Live investor communications and messaging
- Live marketplace updates
- Cloud authentication and account changes (sign-in, registration, password)
- Real-time information and external APIs (Gemini-powered Mundi)

## Storage and privacy

- All offline data uses the `mundivo_offline_` localStorage prefix.
- Sync queues and drafts are **user-scoped** by Supabase user ID, so two users
  on the same device never see each other's data.
- On sign-out (and account switch) all offline data is cleared via
  `clearAllOfflineStorage()`.
- No access tokens, passwords or signing secrets are stored by the offline
  layer.

## Connection indicator

The app shows an "Offline" indicator when `navigator.onLine` is false, and
automatically restores the online Gemini-powered Mundi route when connectivity
returns.

## Testing

- `tests/offlineStorage.test.ts` - storage, isolation, clearing
- `tests/offlineSync.test.ts` - sync queue, duplicate prevention, retries,
  reconnection status
- `tests/offlineKnowledge.test.ts` - offline assistant topics and labelling

Run with `npm test`.
