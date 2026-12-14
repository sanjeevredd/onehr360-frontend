"use client";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v14-appRouter";
import { Alert, CssBaseline, Snackbar, Stack, ThemeProvider } from "@mui/material";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "@/store/store";
import { hydrate } from "@/store/authSlice";
import { setOrgs, setPermissions, switchOrg } from "@/store/tenantSlice";
import { dismissToast, setMode } from "@/store/uiSlice";
import { createAppTheme } from "@/theme/theme";
import { storage } from "@/services/storage";
import { api } from "@/services/apiClient";
import { useAppDispatch, useAppSelector } from "@/hooks";
import type { Session } from "@/types";

function Bootstrap({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((s) => s.ui.mode);
  const toasts = useAppSelector((s) => s.ui.toasts);
  const theme = useMemo(() => createAppTheme(mode), [mode]);

  useEffect(() => {
    const session = storage.get<Session | null>("session", null);
    const m = storage.get<"light" | "dark" | null>("themeMode", null);
    dispatch(setMode(m ?? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")));
    dispatch(setPermissions(api.permissions.getSync()));
    api.organizations.getAll().then((orgs) => {
      dispatch(setOrgs(orgs));
      const saved = storage.get<string | null>("currentOrgId", null);
      const allowed = orgs.filter((o) => !session || session.orgIds.includes(o.id));
      const pick = allowed.find((o) => o.id === saved && o.status === "Active") ?? allowed.find((o) => o.status === "Active") ?? allowed[0];
      if (pick) dispatch(switchOrg(pick.id));
      dispatch(hydrate(session));
    });
  }, [dispatch]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
      <Stack sx={{ position: "fixed", bottom: 16, right: 16, zIndex: 2000, gap: 1 }}>
        {toasts.slice(-3).map((t) => (
          <Snackbar key={t.id} open autoHideDuration={4000} onClose={() => dispatch(dismissToast(t.id))} sx={{ position: "static", transform: "none" }}>
            <Alert severity={t.severity} variant="filled" onClose={() => dispatch(dismissToast(t.id))} sx={{ minWidth: 280, boxShadow: 6 }}>{t.message}</Alert>
          </Snackbar>
        ))}
      </Stack>
    </ThemeProvider>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  const storeRef = useRef<AppStore>();
  if (!storeRef.current) storeRef.current = makeStore();
  return (
    <AppRouterCacheProvider options={{ key: "mui" }}>
      <Provider store={storeRef.current}>
        <Bootstrap>{children}</Bootstrap>
      </Provider>
    </AppRouterCacheProvider>
  );
}
