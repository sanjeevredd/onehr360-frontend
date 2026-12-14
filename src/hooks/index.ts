"use client";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import { pushToast } from "@/store/uiSlice";
import { bumpData } from "@/store/tenantSlice";
import { errorMessage } from "@/services/apiClient";
import { OPEN_MODULES, type ModuleKey } from "@/config/app";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const useSession = () => useAppSelector((s) => s.auth.session);
export const useOrgId = (): string => useAppSelector((s) => s.tenant.currentOrgId) ?? "";
export const useDataVersion = () => useAppSelector((s) => s.tenant.dataVersion);

export function useNotify() {
  const dispatch = useAppDispatch();
  return {
    success: (message: string) => dispatch(pushToast({ message, severity: "success" })),
    error: (e: unknown) => dispatch(pushToast({ message: typeof e === "string" ? e : errorMessage(e), severity: "error" })),
    info: (message: string) => dispatch(pushToast({ message, severity: "info" })),
    /** Tell every data view to refetch (after cross-module changes). */
    refreshAll: () => dispatch(bumpData()),
  };
}

/** Can the user open this module's page? Open modules (the home page) are available to every role. */
export function useCanOpen() {
  const can = useCan();
  return useCallback((key: ModuleKey) => OPEN_MODULES.includes(key) || can(key), [can]);
}

export function useCan() {
  const session = useSession();
  const perms = useAppSelector((s) => s.tenant.permissions);
  return useCallback((key: ModuleKey) => {
    if (!session) return false;
    return perms.find((p) => p.role === session.role)?.modules.includes(key) ?? false;
  }, [session, perms]);
}

/** Load async data scoped to the current org; refetches on org switch or `reload()`. */
export function useOrgData<T>(loader: (orgId: string) => Promise<T>, deps: unknown[] = []) {
  const orgId = useOrgId();
  const version = useDataVersion();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!orgId) return;
    let alive = true;
    setLoading(true); setError(null);
    loader(orgId).then((d) => { if (alive) setData(d); }).catch((e) => { if (alive) setError(errorMessage(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, version, tick, ...deps]);
  return { data, loading, error, reload: () => setTick((t) => t + 1), orgId };
}
