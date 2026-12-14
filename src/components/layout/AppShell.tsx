"use client";
import {
  AppBar, Avatar, Badge, Box, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText,
  Menu, MenuItem, Stack, Toolbar, Tooltip, Typography, useMediaQuery, useTheme, ListSubheader, Chip, CircularProgress,
} from "@mui/material";
import { Bell, ChevronsLeft, ChevronsRight, LogOut, Menu as MenuIcon, Moon, Sun, UserRound, Building2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BRAND, NAV, ROLE_LABELS, ROUTE_MODULE } from "@/config/app";
import { useAppDispatch, useAppSelector, useCanOpen, useNotify, useOrgId, useSession } from "@/hooks";
import { setMode, setUnread, toggleSidebar } from "@/store/uiSlice";
import { switchOrg, bumpData } from "@/store/tenantSlice";
import { loggedOut } from "@/store/authSlice";
import { clearSession } from "@/features/auth/session";
import { storage } from "@/services/storage";
import { api } from "@/services/apiClient";
import { Icon } from "@/components/common/Icon";
import { NoAccess } from "@/components/common/States";
import { initials } from "@/utils/format";
import { formatDistanceToNow } from "date-fns";
import type { AppNotification } from "@/types";
import { AiSearch } from "@/features/home/AiSearch";
import { portalBackground } from "@/theme/background";

const W = 264, WC = 76;

import { Logo } from "@/components/brand/Logo";
export { Logo };

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const canOpen = useCanOpen();
  const items = NAV.filter((n) => canOpen(n.key));
  const groups = Array.from(new Set(items.map((i) => i.group)));
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Header: same height as the top bar so the two borders line up */}
      <Box sx={{ height: { xs: 60, md: 66 }, flex: "none", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "flex-start", px: collapsed ? 0 : 2.5, borderBottom: 1, borderColor: "divider" }}>
        <Link href="/dashboard" style={{ textDecoration: "none", display: "flex" }} onClick={onNavigate} aria-label={`${BRAND.product} home`}><Logo compact={collapsed} /></Link>
      </Box>
      <Box sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", px: 1.5, py: 1 }}>
        {groups.map((g, gi) => (
          <List key={g} dense disablePadding sx={{ mt: gi === 0 ? 0.5 : collapsed ? 1 : 1.5 }}
            subheader={!collapsed
              ? <ListSubheader disableSticky sx={{ bgcolor: "transparent", lineHeight: "28px", px: 1.5, fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "text.disabled" }}>{g}</ListSubheader>
              : (gi > 0 ? <Divider sx={{ mx: 1.5, mb: 1 }} /> : undefined)}>
            {items.filter((i) => i.group === g).map((i) => {
              const active = pathname === i.href || pathname.startsWith(i.href + "/") || (i.key === "ess" && pathname.startsWith("/my-")) || (i.key === "platform" && pathname.startsWith("/organizations"));
              return (
                <Tooltip key={i.key} title={collapsed ? i.label : ""} placement="right">
                  <ListItemButton component={Link} href={i.href} onClick={onNavigate} selected={active}
                    sx={{ borderRadius: 2, mb: 0.25, minHeight: 40, px: 1.5, py: 0.75, justifyContent: collapsed ? "center" : "flex-start", color: active ? "primary.main" : "text.secondary",
                      "&.Mui-selected": { bgcolor: (t) => `${t.palette.primary.main}18`, "&:hover": { bgcolor: (t) => `${t.palette.primary.main}22` } } }}>
                    <ListItemIcon sx={{ minWidth: collapsed ? 0 : 34, color: "inherit", justifyContent: "center" }}><Icon name={i.icon} /></ListItemIcon>
                    {!collapsed && <ListItemText primary={i.label} sx={{ my: 0 }} primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 700 : 500, noWrap: true }} />}
                  </ListItemButton>
                </Tooltip>
              );
            })}
          </List>
        ))}
      </Box>
      {!collapsed && (
        <Box sx={{ flex: "none", px: 2.5, py: 1.75, borderTop: 1, borderColor: "divider" }}>
          <Typography fontSize={12} fontWeight={700} color="text.primary">{BRAND.product}</Typography>
          <Typography fontSize={11.5} color="text.secondary" sx={{ lineHeight: 1.45 }}>{BRAND.positioning}</Typography>
        </Box>
      )}
    </Box>
  );
}

function Notifications() {
  const orgId = useOrgId();
  const dispatch = useAppDispatch();
  const unread = useAppSelector((s) => s.ui.unread);
  const version = useAppSelector((s) => s.tenant.dataVersion);
  const router = useRouter();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<AppNotification[]>([]);
  const load = () => { if (orgId) api.notifications.list(orgId).then((l) => { setItems(l); dispatch(setUnread(l.filter((n) => !n.read).length)); }); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [orgId, version]);
  useEffect(() => { const t = setInterval(load, 8000); return () => clearInterval(t); }); // pick up workflow notifications
  return (
    <>
      <Tooltip title="Notifications"><IconButton aria-label={`Notifications, ${unread} unread`} onClick={(e) => { setAnchor(e.currentTarget); load(); }}><Badge badgeContent={unread} color="error"><Bell size={20} /></Badge></IconButton></Tooltip>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} PaperProps={{ sx: { width: 360, maxHeight: 460 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 2, py: 1 }}>
          <Typography fontWeight={700}>Notifications</Typography>
          <Typography component="button" onClick={async () => { await api.notifications.markRead(orgId); load(); }} sx={{ border: 0, bgcolor: "transparent", color: "primary.main", fontWeight: 600, cursor: "pointer", fontSize: 13 }}>Mark all read</Typography>
        </Stack>
        <Divider />
        {items.length === 0 && <Typography color="text.secondary" sx={{ p: 3, textAlign: "center" }}>You’re all caught up.</Typography>}
        {items.slice(0, 12).map((n) => (
          <MenuItem key={n.id} onClick={async () => { await api.notifications.markRead(orgId, n.id); setAnchor(null); load(); if (n.link) router.push(n.link); }} sx={{ whiteSpace: "normal", alignItems: "flex-start", gap: 1.2, py: 1.2 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: "50%", mt: 0.8, flex: "none", bgcolor: n.read ? "transparent" : "primary.main" }} />
            <Box><Typography fontSize={14} fontWeight={600}>{n.title}</Typography><Typography fontSize={13} color="text.secondary">{n.body}</Typography><Typography fontSize={12} color="text.secondary">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</Typography></Box>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const notify = useNotify();
  const session = useSession();
  const orgs = useAppSelector((s) => s.tenant.orgs);
  const orgId = useOrgId();
  const mode = useAppSelector((s) => s.ui.mode);
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const [userMenu, setUserMenu] = useState<HTMLElement | null>(null);
  const [orgMenu, setOrgMenu] = useState<HTMLElement | null>(null);
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const myOrgs = orgs.filter((o) => (session?.role === "SUPER_ADMIN" || session?.orgIds.includes(o.id)) && o.status === "Active");
  const current = orgs.find((o) => o.id === orgId);

  return (
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", bgcolor: (t) => t.palette.mode === "dark" ? "rgba(17,29,49,.82)" : "rgba(255,255,255,.82)", backdropFilter: "blur(10px)" }}>
      <Toolbar sx={{ gap: 1, minHeight: { xs: 60, md: 66 } }}>
        {desktop
          ? <IconButton aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => dispatch(toggleSidebar())}>{collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}</IconButton>
          : <IconButton aria-label="Open menu" onClick={onMenu}><MenuIcon size={22} /></IconButton>}
        <Box component="button" onClick={(e) => setOrgMenu(e.currentTarget)} aria-label="Switch organization"
          sx={{ display: "flex", alignItems: "center", gap: 1, border: 1, borderColor: "divider", bgcolor: "background.default", color: "text.primary", borderRadius: 2, px: 1.2, py: 0.6, cursor: "pointer", font: "inherit", minWidth: 0 }}>
          <Building2 size={16} />
          <Typography noWrap fontWeight={700} fontSize={14} sx={{ maxWidth: { xs: 110, sm: 220 } }}>{current?.name ?? "Select organization"}</Typography>
          <Chip size="small" label={current?.code ?? ""} sx={{ height: 20, fontSize: 11, display: { xs: "none", sm: "inline-flex" } }} />
        </Box>
        <Menu anchorEl={orgMenu} open={!!orgMenu} onClose={() => setOrgMenu(null)}>
          <ListSubheader sx={{ lineHeight: "32px" }}>Switch organization</ListSubheader>
          {myOrgs.map((o) => (
            <MenuItem key={o.id} selected={o.id === orgId} onClick={() => { dispatch(switchOrg(o.id)); storage.set("currentOrgId", o.id); setOrgMenu(null); notify.info(`Switched to ${o.name}`); }}>
              <ListItemText primary={o.name} secondary={`${o.industry} · ${o.city}`} />
            </MenuItem>
          ))}
        </Menu>
        <Box sx={{ flex: 1 }} />
        <AiSearch variant="bar" />
        <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
          <IconButton aria-label="Toggle colour mode" onClick={() => { const m = mode === "dark" ? "light" : "dark"; dispatch(setMode(m)); storage.set("themeMode", m); }}>{mode === "dark" ? <Sun size={19} /> : <Moon size={19} />}</IconButton>
        </Tooltip>
        <Notifications />
        <Box component="button" onClick={(e) => setUserMenu(e.currentTarget)} aria-label="Account menu" sx={{ display: "flex", alignItems: "center", gap: 1, border: 0, bgcolor: "transparent", color: "inherit", cursor: "pointer", font: "inherit", pl: 0.5 }}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: 14, fontWeight: 700 }}>{initials(session?.name ?? "")}</Avatar>
          <Box sx={{ textAlign: "left", display: { xs: "none", md: "block" } }}>
            <Typography fontSize={14} fontWeight={700} lineHeight={1.2}>{session?.name}</Typography>
            <Typography fontSize={12} color="text.secondary">{session ? ROLE_LABELS[session.role] : ""}</Typography>
          </Box>
        </Box>
        <Menu anchorEl={userMenu} open={!!userMenu} onClose={() => setUserMenu(null)}>
          <MenuItem onClick={() => { setUserMenu(null); router.push("/my-profile"); }}><ListItemIcon><UserRound size={16} /></ListItemIcon>My profile</MenuItem>
          <MenuItem onClick={async () => { setUserMenu(null); await api.admin.resetDemo(orgId); dispatch(bumpData()); notify.success("Demo data for this organization was reset"); }}><ListItemIcon><RotateCcw size={16} /></ListItemIcon>Reset demo data</MenuItem>
          <Divider />
          <MenuItem onClick={() => { clearSession(); dispatch(loggedOut()); router.replace("/login"); }}><ListItemIcon><LogOut size={16} /></ListItemIcon>Log out</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}

function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const can = useCanOpen();
  const mod = useMemo(() => [...ROUTE_MODULE].sort((a, b) => b.prefix.length - a.prefix.length).find((r) => pathname.startsWith(r.prefix))?.key, [pathname]);
  const blocked = !!mod && !can(mod);
  useEffect(() => { if (blocked && mod === "dashboard") router.replace("/my-profile"); }, [blocked, mod, router]);
  if (blocked) return mod === "dashboard" ? null : <NoAccess />;
  return <>{children}</>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hydrated = useAppSelector((s) => s.auth.hydrated);
  const session = useSession();
  const orgId = useOrgId();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const width = collapsed ? WC : W;

  useEffect(() => { if (hydrated && !session) { clearSession(); router.replace("/login"); } }, [hydrated, session, router]);

  if (!hydrated || !session || !orgId) {
    return <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><Stack alignItems="center" gap={2}><Logo /><CircularProgress size={26} /></Stack></Box>;
  }

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", ...portalBackground(theme.palette.mode) }}>
      {desktop ? (
        <Drawer variant="permanent" sx={{ width, flexShrink: 0, transition: "width .2s", "& .MuiDrawer-paper": { width, transition: "width .2s", overflowX: "hidden", borderRight: 1, borderColor: "divider" } }}>
          <SidebarContent collapsed={collapsed} />
        </Drawer>
      ) : (
        <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ "& .MuiDrawer-paper": { width: W } }}>
          <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Topbar onMenu={() => setMobileOpen(true)} />
        <Box component="main" key={orgId} sx={{ flex: 1, p: { xs: 2, md: 3 }, maxWidth: 1600, width: "100%", mx: "auto" }}>
          <RouteGuard>{children}</RouteGuard>
        </Box>
      </Box>
    </Box>
  );
}
