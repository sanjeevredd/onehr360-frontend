"use client";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, InputAdornment, Stack, Table, TableBody,
  TableCell, TableHead, TableRow, TextField, Tooltip, Typography, Box,
} from "@mui/material";
import { CheckCircle2, Download, FileDown, Lock, Play, RefreshCw, Search, Wallet, Users, Receipt, Eye } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusChip } from "@/components/common/StatusChip";
import { DataTable } from "@/components/tables/DataTable";
import { ConfirmDialog } from "@/components/dialogs/ConfirmDialog";
import { api } from "@/services/apiClient";
import { useAppSelector, useNotify, useOrgData, useOrgId } from "@/hooks";
import { inr } from "@/utils/format";
import { exportCsv } from "@/utils/csv";
import { downloadPayslipPdf } from "@/utils/pdf";
import type { PayrollRun } from "@/types";

function PayslipsDialog({ run, company, onClose }: { run: PayrollRun | null; company: string; onClose: () => void }) {
  const [q, setQ] = useState("");
  if (!run) return null;
  const rows = run.payslips.filter((p) => `${p.employeeName} ${p.employeeCode} ${p.department}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Payslips · {run.period} <StatusChip value={run.status} /></DialogTitle>
      <DialogContent dividers>
        <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} sx={{ mb: 2 }}>
          <TextField value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee" sx={{ maxWidth: 320 }} inputProps={{ "aria-label": "Search payslips" }} InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }} />
          <Box sx={{ flex: 1 }} />
          <Button variant="outlined" startIcon={<Download size={16} />} onClick={() => exportCsv(`payroll-${run.month}`, run.payslips.map((p) => ({ code: p.employeeCode, name: p.employeeName, department: p.department, paidDays: p.paidDays, gross: p.gross, deductions: p.totalDeductions, netPay: p.netPay })))}>Export register</Button>
        </Stack>
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead><TableRow><TableCell>Employee</TableCell><TableCell>Department</TableCell><TableCell align="right">Paid days</TableCell><TableCell align="right">Gross</TableCell><TableCell align="right">Deductions</TableCell><TableCell align="right">Net pay</TableCell><TableCell align="right">Payslip</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.employeeCode} hover>
                  <TableCell><Typography fontWeight={600} fontSize={14}>{p.employeeName}</Typography><Typography fontSize={12} color="text.secondary">{p.employeeCode}</Typography></TableCell>
                  <TableCell>{p.department}</TableCell>
                  <TableCell align="right">{p.paidDays}/{p.workingDays}</TableCell>
                  <TableCell align="right">{inr(p.gross)}</TableCell>
                  <TableCell align="right">{inr(p.totalDeductions)}</TableCell>
                  <TableCell align="right"><b>{inr(p.netPay)}</b></TableCell>
                  <TableCell align="right"><Tooltip title="Download PDF"><IconButton size="small" aria-label={`Download payslip for ${p.employeeName}`} onClick={() => void downloadPayslipPdf(company, run.period, p, { orgId: run.orgId, month: run.month, status: run.status })}><FileDown size={17} /></IconButton></Tooltip></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

export default function PayrollPage() {
  const orgId = useOrgId();
  const notify = useNotify();
  const company = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === orgId)?.name ?? "Company");
  const [month, setMonth] = useState(format(new Date(), "yyyy-MM"));
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<PayrollRun | null>(null);
  const [confirm, setConfirm] = useState<{ run: PayrollRun; to: PayrollRun["status"] } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const { data: latest, reload } = useOrgData(async (o) => (await api.payroll.list(o)).sort((a, b) => b.month.localeCompare(a.month))[0] ?? null, [reloadKey]);
  const refresh = () => { setReloadKey((k) => k + 1); reload(); };

  const process = async (m: string) => {
    setBusy(true);
    try { const run = await api.payroll.process(orgId, m); notify.success(`${run.period} processed for ${run.employees} employees`); refresh(); }
    catch (e) { notify.error(e); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Payroll" subtitle="Process monthly payroll from CTC, attendance and loan EMIs, then approve, lock and share payslips."
        actions={<>
          <TextField type="month" label="Payroll month" value={month} onChange={(e) => setMonth(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: 180 }} />
          <Button variant="contained" startIcon={<Play size={16} />} disabled={busy || !month} onClick={() => process(month)}>{busy ? "Processing…" : "Process payroll"}</Button>
        </>} />
      <Alert severity="info" sx={{ mb: 3 }}>Demo calculations: PF, professional tax and TDS are illustrative placeholders. Verify against your payroll policy and applicable law before using real numbers.</Alert>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Latest run" value={latest?.period ?? "—"} hint={latest ? <StatusChip value={latest.status} /> : "No runs yet"} icon={<Receipt />} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Employees paid" value={latest?.employees ?? 0} icon={<Users />} tone="secondary" /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Gross payout" value={inr(latest?.gross ?? 0, { compact: true })} icon={<Wallet />} tone="warning" /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Net payout" value={inr(latest?.netPay ?? 0, { compact: true })} hint={latest ? `Deductions ${inr(latest.deductions, { compact: true })}` : undefined} icon={<CheckCircle2 />} tone="success" /></Grid>
      </Grid>
      <DataTable<PayrollRun>
        reloadKey={reloadKey}
        fetcher={(o, q) => api.payroll.getAll(o, q)}
        initialSort={{ by: "month", dir: "desc" }}
        searchPlaceholder="Search period"
        filters={[{ name: "status", label: "Status", options: ["Processed", "Approved", "Locked"] }]}
        onExport={async (q) => { const r = await api.payroll.getAll(orgId, q); exportCsv("payroll-runs", r.items.map(({ payslips: _p, orgId: _o, ...rest }) => { void _p; void _o; return rest; })); }}
        emptyTitle="No payroll runs yet" emptyBody="Pick a month and process payroll to create the first run."
        onRowClick={setView}
        columns={[
          { key: "period", label: "Period", render: (r) => <Typography fontWeight={700} fontSize={14}>{r.period}</Typography> },
          { key: "employees", label: "Employees", align: "right" },
          { key: "gross", label: "Gross", align: "right", render: (r) => inr(r.gross) },
          { key: "deductions", label: "Deductions", align: "right", render: (r) => inr(r.deductions), hideOnMobile: true },
          { key: "netPay", label: "Net pay", align: "right", render: (r) => <b>{inr(r.netPay)}</b> },
          { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> },
        ]}
        rowActions={(r) => (
          <>
            <Tooltip title="View payslips"><IconButton size="small" aria-label="View payslips" onClick={() => setView(r)}><Eye size={17} /></IconButton></Tooltip>
            {(r.status === "Processed" || r.status === "Draft") && <Tooltip title="Reprocess"><IconButton size="small" aria-label="Reprocess payroll" onClick={() => process(r.month)}><RefreshCw size={17} /></IconButton></Tooltip>}
            {r.status === "Processed" && <Tooltip title="Approve"><IconButton size="small" color="success" aria-label="Approve payroll" onClick={() => setConfirm({ run: r, to: "Approved" })}><CheckCircle2 size={18} /></IconButton></Tooltip>}
            {r.status === "Approved" && <Tooltip title="Lock payroll"><IconButton size="small" color="primary" aria-label="Lock payroll" onClick={() => setConfirm({ run: r, to: "Locked" })}><Lock size={17} /></IconButton></Tooltip>}
          </>
        )}
      />
      <PayslipsDialog run={view} company={company} onClose={() => setView(null)} />
      <ConfirmDialog open={!!confirm} title={confirm?.to === "Locked" ? "Lock this payroll?" : "Approve this payroll?"}
        body={confirm?.to === "Locked" ? `Locking ${confirm.run.period} freezes payslips and records one EMI for each active loan. This can’t be undone.` : `Approving ${confirm?.run.period ?? ""} confirms ${inr(confirm?.run.netPay ?? 0)} net payout.`}
        confirmLabel={confirm?.to === "Locked" ? "Lock payroll" : "Approve"} onClose={() => setConfirm(null)}
        onConfirm={async () => { if (!confirm) return; try { await api.payroll.setStatus(orgId, confirm.run.id, confirm.to); notify.success(`${confirm.run.period} ${confirm.to.toLowerCase()}`); refresh(); notify.refreshAll(); } catch (e) { notify.error(e); } }} />
    </>
  );
}
