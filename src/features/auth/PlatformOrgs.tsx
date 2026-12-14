"use client";
import { Button, IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography, Box } from "@mui/material";
import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { FormDialog } from "@/components/forms/FormDialog";
import { ConfirmDialog } from "@/components/dialogs/ConfirmDialog";
import { LoadingState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { useAppDispatch, useNotify, useOrgData } from "@/hooks";
import { setOrgs } from "@/store/tenantSlice";
import { fmtDate } from "@/utils/format";
import type { FieldDef, FormValues } from "@/components/forms/fields";
import type { Organization } from "@/types";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Organization name", required: true }, { name: "code", label: "Short code", required: true, half: true, pattern: { regex: /^[A-Z]{2,5}$/, message: "2–5 capital letters" } },
  { name: "industry", label: "Industry", required: true, half: true }, { name: "city", label: "City", required: true, half: true },
  { name: "plan", label: "Plan", type: "select", options: ["Starter", "Growth", "Enterprise"], required: true, half: true },
  { name: "email", label: "HR email", type: "email", required: true, half: true }, { name: "phone", label: "Phone", required: true, half: true },
  { name: "gstin", label: "GSTIN", required: true, pattern: { regex: /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z\d]$/, message: "Enter a valid 15-character GSTIN" } },
];

export function PlatformOrgs() {
  const dispatch = useAppDispatch();
  const notify = useNotify();
  const { data, loading, reload } = useOrgData(() => api.organizations.getAll());
  const [form, setForm] = useState<{ open: boolean; org?: Organization }>({ open: false });
  const [del, setDel] = useState<Organization | null>(null);
  const sync = async () => { const orgs = await api.organizations.getAll(); dispatch(setOrgs(orgs)); reload(); };
  if (loading && !data) return <LoadingState />;
  return (
    <>
      <PageHeader title="Organizations" subtitle="Create tenants, change plans and suspend access. New organizations are seeded with demo data on first open."
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setForm({ open: true })}>Add organization</Button>} />
      <Paper sx={{ overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 820 }}>
          <TableHead><TableRow><TableCell>Organization</TableCell><TableCell>Industry</TableCell><TableCell>Plan</TableCell><TableCell>GSTIN</TableCell><TableCell>Created</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
          <TableBody>
            {(data ?? []).map((o) => (
              <TableRow key={o.id} hover>
                <TableCell><Typography fontWeight={700} fontSize={14}>{o.name}</Typography><Typography fontSize={12} color="text.secondary">{o.code} · {o.email}</Typography></TableCell>
                <TableCell>{o.industry}</TableCell><TableCell>{o.plan}</TableCell><TableCell>{o.gstin}</TableCell><TableCell>{fmtDate(o.createdAt)}</TableCell><TableCell><StatusChip value={o.status} /></TableCell>
                <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                  <Tooltip title="Edit"><IconButton size="small" aria-label={`Edit ${o.name}`} onClick={() => setForm({ open: true, org: o })}><Pencil size={17} /></IconButton></Tooltip>
                  <Tooltip title={o.status === "Active" ? "Suspend" : "Reactivate"}><IconButton size="small" aria-label={`${o.status === "Active" ? "Suspend" : "Reactivate"} ${o.name}`} onClick={async () => { await api.organizations.update(o.id, { status: o.status === "Active" ? "Suspended" : "Active" }); notify.success(`${o.name} ${o.status === "Active" ? "suspended" : "reactivated"}`); sync(); }}><Power size={17} /></IconButton></Tooltip>
                  <Tooltip title="Delete"><IconButton size="small" color="error" aria-label={`Delete ${o.name}`} onClick={() => setDel(o)}><Trash2 size={17} /></IconButton></Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Box sx={{ mt: 1.5 }}><Typography fontSize={13} color="text.secondary">Demo organizations can be suspended but not deleted. New tenants appear in the Super Admin’s organization switcher.</Typography></Box>
      <FormDialog open={form.open} isEdit={!!form.org} title={form.org ? "Edit organization" : "Add organization"} submitLabel={form.org ? "Save changes" : "Add organization"} fields={FIELDS} initial={form.org as unknown as FormValues | undefined}
        onClose={() => setForm({ open: false })}
        onSubmit={async (v) => {
          try {
            const payload = { name: String(v.name), code: String(v.code), industry: String(v.industry), city: String(v.city), plan: v.plan as Organization["plan"], email: String(v.email), phone: String(v.phone), gstin: String(v.gstin) };
            if (form.org) await api.organizations.update(form.org.id, payload); else await api.organizations.create({ ...payload, status: "Active" });
            notify.success(form.org ? "Organization updated" : "Organization created"); setForm({ open: false }); sync();
          } catch (e) { notify.error(e); }
        }} />
      <ConfirmDialog open={!!del} danger title="Delete organization?" body={`${del?.name ?? ""} and its access will be removed.`} confirmLabel="Delete" onClose={() => setDel(null)}
        onConfirm={async () => { if (!del) return; try { await api.organizations.delete(del.id); notify.success("Organization deleted"); sync(); } catch (e) { notify.error(e); } }} />
    </>
  );
}
