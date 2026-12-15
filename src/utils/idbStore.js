const DB_NAME = 'keypilot_db';
const DB_VERSION = 1;
const STORE_NAME = 'collections';

export const IDB_COLLECTIONS = {
  SESSIONS: 'sessions',
  CUSTOM_PASSAGES: 'custom_passages',
};

let dbPromise = null;

function hasIndexedDB() {
  try {
    return typeof globalThis !== 'undefined' && Boolean(globalThis.indexedDB);
  } catch {
    return false;
  }
}

function openDb() {
  if (!hasIndexedDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target?.result || request.result;
        if (db && !db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = (event) => {
        const db = event.target?.result || request.result;
        if (db && typeof db.addEventListener === 'function') {
          db.addEventListener('close', () => {
            dbPromise = null;
          });
        }
        resolve(db || null);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

/**
 * Checks whether IndexedDB can be opened and accessed in this browser context.
 * Returns false in private browsing / disabled storage environments.
 */
export async function isIdbAvailable() {
  const db = await openDb();
  return Boolean(db);
}

export async function idbGet(key) {
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);

      req.onsuccess = () => {
        const record = req.result;
        resolve(record && typeof record === 'object' && 'value' in record ? record.value : null);
      };
      req.onerror = () => resolve(null);
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet(key, value) {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        id: key,
        value,
        updatedAt: new Date().toISOString(),
      };
      const req = store.put(record);
      let settled = false;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
      req.onerror = () => finish(false);

      // Handle synchronous mock implementations without tx.oncomplete
      if (!('oncomplete' in tx) && typeof tx.oncomplete !== 'function') {
        req.onsuccess = () => finish(true);
      }
    } catch {
      resolve(false);
    }
  });
}

export async function idbDelete(key) {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      let settled = false;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
      req.onerror = () => finish(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetAll() {
  const db = await openDb();
  if (!db) return {};

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const records = Array.isArray(req.result) ? req.result : [];
        const out = {};
        for (const rec of records) {
          if (rec && typeof rec.id === 'string' && 'value' in rec) {
            out[rec.id] = rec.value;
          }
        }
        resolve(out);
      };
      req.onerror = () => resolve({});
      tx.onerror = () => resolve({});
      tx.onabort = () => resolve({});
    } catch {
      resolve({});
    }
  });
}

export async function idbClear() {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      let settled = false;

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
      req.onerror = () => finish(false);
    } catch {
      resolve(false);
    }
  });
}

export async function estimateIdbBytes() {
  try {
    const all = await idbGetAll();
    let totalChars = 0;
    for (const [k, v] of Object.entries(all)) {
      totalChars += k.length + JSON.stringify(v).length;
    }
    return totalChars * 2;
  } catch {
    return 0;
  }
}

export function _resetIdbConnectionForTests() {
  dbPromise = null;
}

export const idbStore = {
  isAvailable: isIdbAvailable,
  get: idbGet,
  set: idbSet,
  delete: idbDelete,
  del: idbDelete,
  getAll: idbGetAll,
  clear: idbClear,
  estimateBytes: estimateIdbBytes,
  _resetForTests: _resetIdbConnectionForTests,
};
