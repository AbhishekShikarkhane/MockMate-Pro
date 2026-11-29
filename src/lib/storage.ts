/**
 * Centralized, safe LocalStorage manager for MockMate Prototype
 * Handles SSR safety with in-memory fallback for non-browser environments
 * and keeps prototype data isolated.
 */

const STORAGE_PREFIX = "mockmate_proto_";
const memoryStore = new Map<string, string>();

export const storage = {
  get<T>(key: string, defaultValue: T): T {
    if (typeof window === "undefined") {
      const item = memoryStore.get(STORAGE_PREFIX + key);
      if (item === undefined) return defaultValue;
      try {
        return JSON.parse(item) as T;
      } catch {
        return defaultValue;
      }
    }
    try {
      const item = window.localStorage.getItem(STORAGE_PREFIX + key);
      if (item === null) return defaultValue;
      return JSON.parse(item) as T;
    } catch (e) {
      console.warn(`Error reading localStorage key "${key}":`, e);
      return defaultValue;
    }
  },

  set<T>(key: string, value: T): void {
    if (typeof window === "undefined") {
      memoryStore.set(STORAGE_PREFIX + key, JSON.stringify(value));
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Error writing to localStorage key "${key}":`, e);
    }
  },

  remove(key: string): void {
    if (typeof window === "undefined") {
      memoryStore.delete(STORAGE_PREFIX + key);
      return;
    }
    try {
      window.localStorage.removeItem(STORAGE_PREFIX + key);
    } catch (e) {
      console.warn(`Error removing localStorage key "${key}":`, e);
    }
  },

  clearAll(): void {
    if (typeof window === "undefined") {
      memoryStore.clear();
      return;
    }
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch (e) {
      console.warn("Error clearing prototype localStorage:", e);
    }
  },
};
