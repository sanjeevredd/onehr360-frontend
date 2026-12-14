/* ============================================================
   Future backend integration layer.
   The UI imports `api` from here – never mockApi directly – so switching
   to a real backend is a change in this one file.

   Today: NEXT_PUBLIC_USE_MOCK_API !== "false"  →  api = mockApi (localStorage)
   Later: implement the same method signatures with `http()` below
          (see restCollection for the pattern) and export that instead.
   ============================================================ */
import { mockApi, ApiError, type CollectionApi } from "./mockApi";
import type { CollectionName, ID, ListQuery, ListResult, CollectionMap } from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false" || !BASE_URL;

/** Typed fetch wrapper with central error mapping. */
export async function http<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown, token?: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    const code = res.status === 404 ? "NOT_FOUND" : res.status === 403 ? "FORBIDDEN" : res.status === 409 ? "CONFLICT" : res.status === 422 || res.status === 400 ? "VALIDATION" : "UNKNOWN";
    throw new ApiError(code, msg || `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/** Example REST implementation of a collection with the same contract as mockApi collections. */
export function restCollection<K extends CollectionName>(resource: string): Omit<CollectionApi<K>, never> {
  type T = CollectionMap[K];
  const qs = (q?: ListQuery) => (q ? "?" + new URLSearchParams({ search: q.search ?? "", page: String(q.page ?? 0), pageSize: String(q.pageSize ?? 10), sortBy: q.sortBy ?? "", sortDir: q.sortDir ?? "asc", ...(q.filters ?? {}) }).toString() : "");
  return {
    getAll: (orgId: ID, q?: ListQuery) => http<ListResult<T>>("GET", `/orgs/${orgId}/${resource}${qs(q)}`),
    list: (orgId: ID) => http<T[]>("GET", `/orgs/${orgId}/${resource}?all=true`),
    getById: (orgId: ID, id: ID) => http<T>("GET", `/orgs/${orgId}/${resource}/${id}`),
    create: (orgId: ID, data) => http<T>("POST", `/orgs/${orgId}/${resource}`, data),
    update: (orgId: ID, id: ID, patch) => http<T>("PATCH", `/orgs/${orgId}/${resource}/${id}`, patch),
    delete: (orgId: ID, id: ID) => http<{ id: ID }>("DELETE", `/orgs/${orgId}/${resource}/${id}`),
  };
}

/** The single API surface used by the app. */
export const api = mockApi;
export { ApiError };

/** Normalise any thrown value into a user-facing message. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong. Please try again.";
}
