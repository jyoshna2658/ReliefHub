import { openDB } from 'idb';

const DB_NAME = 'reliefhub_offline_store';
const STORE_NAME = 'pending_requests';
const DB_VERSION = 1;

export async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'uuid' });
      }
    },
  });
}

/**
 * Save an emergency request to IndexedDB for offline delivery
 */
export async function saveOfflineRequest(requestData) {
  const db = await getDb();
  await db.put(STORE_NAME, {
    ...requestData,
    savedLocallyAt: new Date().toISOString()
  });
  console.log('[OfflineDB] Saved pending request to IndexedDB:', requestData.uuid);
}

/**
 * Retrieve all pending offline requests
 */
export async function getPendingOfflineRequests() {
  const db = await getDb();
  return db.getAll(STORE_NAME);
}

/**
 * Delete a synced request from IndexedDB
 */
export async function removeOfflineRequest(uuid) {
  const db = await getDb();
  await db.delete(STORE_NAME, uuid);
  console.log('[OfflineDB] Cleared synced request from IndexedDB:', uuid);
}

/**
 * Count total pending offline requests
 */
export async function getPendingCount() {
  const db = await getDb();
  return db.count(STORE_NAME);
}
