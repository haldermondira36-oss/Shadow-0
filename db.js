/**
 * ASCEND — LOCAL DATABASE LAYER
 * Wraps IndexedDB with a simple promise-based key/value + collection API.
 * Falls back to localStorage transparently if IndexedDB is unavailable
 * (older WebViews, private browsing, some AppGeyser wrappers).
 *
 * Every write is committed immediately — there is no manual save step
 * anywhere in the application (see PART 6 — SAVE SYSTEM).
 */

const DB_NAME = 'ascend_db';
const DB_VERSION = 1;
const STORES = ['profile', 'settings', 'missions', 'quests', 'workouts', 'history', 'achievements', 'meta'];

class Database {
  constructor() {
    this._idb = null;
    this._ready = null;
    this._useFallback = !('indexedDB' in window);
  }

  /** Opens (and upgrades, if needed) the IndexedDB instance. */
  open() {
    if (this._ready) return this._ready;

    if (this._useFallback) {
      this._ready = Promise.resolve(false);
      return this._ready;
    }

    this._ready = new Promise((resolve) => {
      let request;
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (err) {
        this._useFallback = true;
        resolve(false);
        return;
      }

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        STORES.forEach((storeName) => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        });
      };

      request.onsuccess = (event) => {
        this._idb = event.target.result;
        this._idb.onversionchange = () => this._idb.close();
        resolve(true);
      };

      request.onerror = () => {
        this._useFallback = true;
        resolve(false);
      };
    });

    return this._ready;
  }

  async put(store, value) {
    if (!value || typeof value.id === 'undefined') {
      throw new Error(`db.put: record for store "${store}" requires an "id" field`);
    }
    const usingIdb = await this.open();
    if (!usingIdb) return this._fallbackPut(store, value);

    return new Promise((resolve, reject) => {
      try {
        const tx = this._idb.transaction(store, 'readwrite');
        tx.objectStore(store).put(value);
        tx.oncomplete = () => resolve(value);
        tx.onerror = () => reject(tx.error);
      } catch (err) {
        resolve(this._fallbackPut(store, value));
      }
    });
  }

  async get(store, id) {
    const usingIdb = await this.open();
    if (!usingIdb) return this._fallbackGet(store, id);

    return new Promise((resolve) => {
      try {
        const tx = this._idb.transaction(store, 'readonly');
        const req = tx.objectStore(store).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(this._fallbackGet(store, id));
      } catch (err) {
        resolve(this._fallbackGet(store, id));
      }
    });
  }

  async getAll(store) {
    const usingIdb = await this.open();
    if (!usingIdb) return this._fallbackGetAll(store);

    return new Promise((resolve) => {
      try {
        const tx = this._idb.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve(this._fallbackGetAll(store));
      } catch (err) {
        resolve(this._fallbackGetAll(store));
      }
    });
  }

  async delete(store, id) {
    const usingIdb = await this.open();
    if (!usingIdb) return this._fallbackDelete(store, id);

    return new Promise((resolve) => {
      try {
        const tx = this._idb.transaction(store, 'readwrite');
        tx.objectStore(store).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(this._fallbackDelete(store, id));
      } catch (err) {
        resolve(this._fallbackDelete(store, id));
      }
    });
  }

  async clearAll() {
    const usingIdb = await this.open();
    if (usingIdb) {
      await Promise.all(STORES.map((store) => new Promise((resolve) => {
        try {
          const tx = this._idb.transaction(store, 'readwrite');
          tx.objectStore(store).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (err) { resolve(); }
      })));
    }
    STORES.forEach((store) => localStorage.removeItem(this._fallbackKey(store)));
  }

  // ---------------- localStorage fallback ----------------

  _fallbackKey(store) {
    return `ascend:${store}`;
  }

  _fallbackReadStore(store) {
    try {
      const raw = localStorage.getItem(this._fallbackKey(store));
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      return {};
    }
  }

  _fallbackWriteStore(store, data) {
    try {
      localStorage.setItem(this._fallbackKey(store), JSON.stringify(data));
      return true;
    } catch (err) {
      // Storage quota exceeded or unavailable — fail silently, app must not crash.
      return false;
    }
  }

  _fallbackPut(store, value) {
    const data = this._fallbackReadStore(store);
    data[value.id] = value;
    this._fallbackWriteStore(store, data);
    return value;
  }

  _fallbackGet(store, id) {
    const data = this._fallbackReadStore(store);
    return data[id] || null;
  }

  _fallbackGetAll(store) {
    const data = this._fallbackReadStore(store);
    return Object.values(data);
  }

  _fallbackDelete(store, id) {
    const data = this._fallbackReadStore(store);
    delete data[id];
    this._fallbackWriteStore(store, data);
    return true;
  }
}

export const db = new Database();
