"use client";
import { api } from "@/services/apiClient";
import { useOrgData, useSession } from "@/hooks";

/** The signed-in user's employee record in the current organization. */
export function useMe<T>(loader: (orgId: string, code: string) => Promise<T>, deps: unknown[] = []) {
  const session = useSession();
  const code = session?.employeeCode ?? "";
  return useOrgData(async (o) => {
    const me = await api.people.byCode(o, code);
    return { me, extra: me ? await loader(o, code) : null };
  }, [code, ...deps]);
}
