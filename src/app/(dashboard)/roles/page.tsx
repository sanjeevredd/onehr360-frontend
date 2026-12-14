"use client";
import { Alert, Box, Button, Checkbox, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { RotateCcw, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { DEFAULT_PERMISSIONS, NAV, ROLES, ROLE_LABELS } from "@/config/app";
import { api } from "@/services/apiClient";
import { useAppDispatch, useAppSelector, useNotify } from "@/hooks";
import { setPermissions } from "@/store/tenantSlice";
import type { RolePermission } from "@/types";

export default function RolesPage() {
  const dispatch = useAppDispatch();
  const notify = useNotify();
  const current = useAppSelector((s) => s.tenant.permissions);
  const [draft, setDraft] = useState<RolePermission[]>(current);
  useEffect(() => setDraft(current), [current]);
  const has = (role: string, key: string) => draft.find((p) => p.role === role)?.modules.includes(key) ?? false;
  const toggle = (role: string, key: string) => setDraft((d) => d.map((p) => (p.role !== role ? p : { ...p, modules: p.modules.includes(key) ? p.modules.filter((m) => m !== key) : [...p.modules, key] })));
  const dirty = JSON.stringify(draft) !== JSON.stringify(current);
  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="Choose which modules each role can open. Changes apply to the sidebar and route access immediately."
        actions={<><Button variant="outlined" startIcon={<RotateCcw size={16} />} onClick={() => setDraft(DEFAULT_PERMISSIONS)}>Restore defaults</Button>
          <Button variant="contained" startIcon={<Save size={16} />} disabled={!dirty} onClick={async () => {
            if (!draft.find((p) => p.role === "SUPER_ADMIN")?.modules.includes("roles")) { notify.error("Super Admin must keep access to Roles & permissions."); return; }
            await api.permissions.set(draft); dispatch(setPermissions(draft)); notify.success("Permissions saved");
          }}>Save changes</Button></>} />
      <Alert severity="info" sx={{ mb: 2 }}>Frontend simulation: permissions are stored in this browser. In production, enforce them on the server too.</Alert>
      <Paper sx={{ overflow: "auto" }}>
        <Table size="small" stickyHeader sx={{ minWidth: 980 }}>
          <TableHead><TableRow><TableCell sx={{ minWidth: 200 }}>Module</TableCell>{ROLES.map((r) => <TableCell key={r} align="center" sx={{ minWidth: 96 }}>{ROLE_LABELS[r]}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {NAV.map((n) => (
              <TableRow key={n.key} hover>
                <TableCell><Typography fontWeight={600} fontSize={14}>{n.label}</Typography><Typography fontSize={12} color="text.secondary">{n.key === "dashboard" ? "Home is open to all roles; this controls Organization insights" : n.group}</Typography></TableCell>
                {ROLES.map((r) => (
                  <TableCell key={r} align="center" padding="checkbox">
                    <Checkbox checked={has(r, n.key)} onChange={() => toggle(r, n.key)} inputProps={{ "aria-label": `${ROLE_LABELS[r]} can open ${n.label}` }} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Box sx={{ mt: 2 }}><Stack direction="row" gap={1}><Typography fontSize={13} color="text.secondary">{dirty ? "You have unsaved changes." : "All changes saved."}</Typography></Stack></Box>
    </>
  );
}
