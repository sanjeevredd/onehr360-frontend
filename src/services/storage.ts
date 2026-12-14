/* Safe browser persistence adapter: localStorage with an in-memory fallback (SSR, private mode, quota errors). */
const memory = new Map<string, string>();
const PREFIX = "OneHr360:";

function hasLocalStorage(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const k = "__zt_probe__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = hasLocalStorage() ? window.localStorage.getItem(PREFIX + key) : memory.get(PREFIX + key) ?? null;
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    const raw = JSON.stringify(value);
    try {
      if (hasLocalStorage()) window.localStorage.setItem(PREFIX + key, raw);
      else memory.set(PREFIX + key, raw);
    } catch {
      memory.set(PREFIX + key, raw);
    }
  },
  remove(key: string): void {
    try { if (hasLocalStorage()) window.localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
    memory.delete(PREFIX + key);
  },
  clearAll(): void {
    try {
      if (hasLocalStorage()) Object.keys(window.localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => window.localStorage.removeItem(k));
    } catch { /* ignore */ }
    memory.clear();
  },
};
