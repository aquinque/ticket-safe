/**
 * Vitest global setup (referenced from vitest.config.ts → test.setupFiles).
 *
 * jsdom does not implement DOMMatrix, but pdfjs-dist — imported transitively by
 * src/lib/qrValidator.ts — references it at module-evaluation time. Without a
 * stub the whole qrValidator test file fails to load with
 * "ReferenceError: DOMMatrix is not defined".
 *
 * Our tests only exercise the pure QR helpers (isQRTextValid, parseQRPayload,
 * input-validation throws) — never real PDF rendering — so a no-op stub is
 * enough to let the module import.
 */

class DOMMatrixStub {
  constructor(_init?: unknown) {
    void _init;
  }
}

const g = globalThis as unknown as { DOMMatrix?: unknown };
if (typeof g.DOMMatrix === "undefined") {
  g.DOMMatrix = DOMMatrixStub;
}

/**
 * Node 22+ ships its own `localStorage` global (undefined unless Node runs with
 * --localstorage-file) and it shadows jsdom's, so on a recent Node every test that
 * touches the bare `localStorage` throws. CI runs Node 20 and never sees it. Give
 * every test file the same small in-memory Storage when the global is unusable.
 */
class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

const storageWorks = (() => {
  try {
    return typeof globalThis.localStorage?.getItem === "function";
  } catch {
    return false;
  }
})();
if (!storageWorks) {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: new MemoryStorage() });
}
