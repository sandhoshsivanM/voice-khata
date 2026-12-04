// On-device storage (IndexedDB). Nothing leaves the phone: there is no server.

const DB_NAME = 'voice-khata';
const DB_VERSION = 2;
// "Reset demo data" clears these. The field-test log is kept: it is the test's evidence.
const STORES = ['customers', 'entries', 'meta'];

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('customers')) db.createObjectStore('customers', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('entries')) db.createObjectStore('entries', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('fieldlog')) db.createObjectStore('fieldlog', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const done = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
});

const result = (req) => new Promise((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

export async function openStore() {
  const db = await openDb();
  // Ask the browser not to evict the ledger when the phone is low on space.
  navigator.storage?.persist?.().catch(() => {});

  return {
    all: (store) => result(db.transaction(store).objectStore(store).getAll()),

    /** Resolves only once the write is committed to disk. */
    async put(store, value) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value);
      await done(tx);
    },

    async putMany(store, values) {
      const tx = db.transaction(store, 'readwrite');
      const os = tx.objectStore(store);
      for (const v of values) os.put(v);
      await done(tx);
    },

    async getMeta(key) {
      const row = await result(db.transaction('meta').objectStore('meta').get(key));
      return row?.value;
    },

    async setMeta(key, value) {
      const tx = db.transaction('meta', 'readwrite');
      tx.objectStore('meta').put({ key, value });
      await done(tx);
    },

    async clearStore(store) {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      await done(tx);
    },

    async clear() {
      const tx = db.transaction(STORES, 'readwrite');
      for (const s of STORES) tx.objectStore(s).clear();
      await done(tx);
    },
  };
}
