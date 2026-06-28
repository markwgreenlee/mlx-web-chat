import '@testing-library/jest-dom/vitest';

// Node.js 22+ exposes a native localStorage stub (node:internal/webstorage) that
// lacks .clear(), .key(), and a working .length. Vitest's jsdom populateGlobal skips
// keys that already exist in globalThis unless they're in its hard-coded KEYS list
// (localStorage is not). Patch it here so tests can use the full Storage API.
if (typeof localStorage === 'undefined' || typeof localStorage.clear !== 'function') {
  const _store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem(key: string): string | null {
        return _store.has(key) ? _store.get(key)! : null;
      },
      setItem(key: string, value: string): void {
        _store.set(key, String(value));
      },
      removeItem(key: string): void {
        _store.delete(key);
      },
      clear(): void {
        _store.clear();
      },
      get length(): number {
        return _store.size;
      },
      key(index: number): string | null {
        return [..._store.keys()][index] ?? null;
      },
    } satisfies Storage,
    configurable: true,
    writable: true,
  });
}
