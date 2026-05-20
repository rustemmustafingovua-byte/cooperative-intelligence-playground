import type { AppServerState } from "./apiTypes";

const DB_NAME = "lifex_autonomous_v1";
const STORE = "app_state";
const KEY = "main";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
  });
}

export async function loadFromIndexedDB(): Promise<AppServerState | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve((req.result as AppServerState) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveToIndexedDB(state: AppServerState): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(state, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** One-time migration from legacy localStorage keys */
export async function migrateLegacyStorage(): Promise<AppServerState | null> {
  const keys = ["lifex_app_state", "synergy_decentralized_state"];
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw) as AppServerState;
        await saveToIndexedDB(parsed);
        localStorage.removeItem(k);
        return parsed;
      }
    } catch {}
  }
  return null;
}
