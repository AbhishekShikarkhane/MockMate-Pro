/**
 * IndexedDB helper for MockMate Prototype
 * Used for persistent storage of larger client-side files like candidate resumes and video recordings.
 */

const DB_NAME = "MockMateProtoDB";
const DB_VERSION = 1;
const RESUME_STORE = "resumes";
const RECORDING_STORE = "recordings";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB not supported in this environment"));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(RESUME_STORE)) {
        db.createObjectStore(RESUME_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(RECORDING_STORE)) {
        db.createObjectStore(RECORDING_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const fileStorage = {
  async saveResumeFile(id: string, file: File | Blob, filename: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RESUME_STORE, "readwrite");
      const store = tx.objectStore(RESUME_STORE);
      const req = store.put({
        id,
        filename,
        blob: file,
        size: file.size,
        type: file.type,
        savedAt: new Date().toISOString(),
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },

  async getResumeFile(id: string): Promise<{ blob: Blob; filename: string } | null> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(RESUME_STORE, "readonly");
        const store = tx.objectStore(RESUME_STORE);
        const req = store.get(id);
        req.onsuccess = () => {
          if (req.result) {
            resolve({ blob: req.result.blob, filename: req.result.filename });
          } else {
            resolve(null);
          }
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  },

  async deleteResumeFile(id: string): Promise<void> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(RESUME_STORE, "readwrite");
        const store = tx.objectStore(RESUME_STORE);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      // ignore
    }
  },

  async saveRecording(id: string, blob: Blob): Promise<void> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(RECORDING_STORE, "readwrite");
        const store = tx.objectStore(RECORDING_STORE);
        const req = store.put({
          id,
          blob,
          size: blob.size,
          savedAt: new Date().toISOString(),
        });
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch {
      // ignore
    }
  },

  async getRecording(id: string): Promise<Blob | null> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(RECORDING_STORE, "readonly");
        const store = tx.objectStore(RECORDING_STORE);
        const req = store.get(id);
        req.onsuccess = () => {
          if (req.result) {
            resolve(req.result.blob);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  },
};
