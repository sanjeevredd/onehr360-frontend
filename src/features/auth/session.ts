import { storage } from "@/services/storage";
import type { Session } from "@/types";

/** Persist the demo session (localStorage + cookie the middleware can read). */
export function saveSession(s: Session): void {
  storage.set("session", s);
  document.cookie = `zt_session=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}
export function clearSession(): void {
  storage.remove("session");
  document.cookie = "zt_session=; path=/; max-age=0; SameSite=Lax";
}
