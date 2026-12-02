import type { PersistedState } from './types';

const DB_NAME = 'broadcast-studio';
const DB_VERSION = 1;
const STORE = 'kv';
const KEY = 'state';
const MIRROR_KEY = 'bs:mirror';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function loadPersisted(): Promise<{ state: PersistedState | null; mode: string }> {
  const db = await openDb();
  if (db) {
    try {
      const value = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (value && typeof value === 'object') return { state: value as PersistedState, mode: 'IndexedDB' };
    } catch {
      // fall through to mirror
    }
  }
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    if (raw) return { state: JSON.parse(raw) as PersistedState, mode: 'localStorage (espelho)' };
  } catch {
    // ignore
  }
  return { state: null, mode: db ? 'IndexedDB' : 'Memória (sem armazenamento)' };
}

async function writeMirror(state: PersistedState): Promise<boolean> {
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(state));
    return true;
  } catch {
    try {
      const { assets, ...rest } = state as PersistedState & { assets?: unknown[] };
      localStorage.setItem(
        MIRROR_KEY,
        JSON.stringify({ ...rest, assets: [], assetsDropped: (assets ?? []).length }),
      );
      return true;
    } catch {
      return false;
    }
  }
}

export async function savePersisted(state: PersistedState): Promise<string> {
  const mirrorOk = await writeMirror(state);
  const db = await openDb();
  if (!db) return mirrorOk ? 'localStorage (espelho)' : 'Memória (sem armazenamento)';
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(state, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return 'IndexedDB';
  } catch {
    return mirrorOk ? 'localStorage (espelho)' : 'Memória (sem armazenamento)';
  }
}

export function readStoredProgram(): unknown {
  try {
    const raw = localStorage.getItem('bs:program');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStoredProgram(program: unknown): void {
  try {
    if (program === null) localStorage.removeItem('bs:program');
    else localStorage.setItem('bs:program', JSON.stringify(program));
  } catch {
    // ignore storage pressure
  }
}

export function readStoredSettings(): unknown {
  try {
    const raw = localStorage.getItem('bs:settings');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeStoredSettings(settings: unknown): void {
  try {
    localStorage.setItem('bs:settings', JSON.stringify(settings));
  } catch {
    // ignore
  }
}
