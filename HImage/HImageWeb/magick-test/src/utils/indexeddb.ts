const DB_NAME = 'himage-engine';
const STORE_NAME = 'artifacts';
const DB_VERSION = 1;

export type StoredArtifact = {
  id: string;
  blob: Blob;
  createdAt: number;
  mimeType: string;
};

let dbPromise: Promise<IDBDatabase> | null = null;

export function openImageDatabase(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = () => reject(request.error);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
    });
  }
  return dbPromise;
}

export async function saveArtifact(artifact: StoredArtifact): Promise<void> {
  const db = await openImageDatabase();
  await requestToPromise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
    tx.objectStore(STORE_NAME).put(artifact);
  });
}

export async function loadArtifact(id: string): Promise<StoredArtifact | undefined> {
  const db = await openImageDatabase();
  return requestToPromise<StoredArtifact | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    tx.onerror = () => reject(tx.error);
    const request = tx.objectStore(STORE_NAME).get(id);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result as StoredArtifact | undefined);
  });
}

export async function deleteArtifact(id: string): Promise<void> {
  const db = await openImageDatabase();
  await requestToPromise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
    tx.objectStore(STORE_NAME).delete(id);
  });
}

function requestToPromise<T>(executor: (resolve: (value: T) => void, reject: (reason?: unknown) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => executor(resolve, reject));
}

