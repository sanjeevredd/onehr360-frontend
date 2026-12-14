"use client";
import { Box, Button, Dialog, DialogContent, DialogTitle, Stack, Table, TableBody, TableCell, TableRow, Typography, IconButton, Tooltip, DialogActions } from "@mui/material";
import { Eye } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { calcPayslip, DEFAULT_STRUCTURE } from "@/features/payroll/calc";
import { fmtDate, inr, todayISO } from "@/utils/format";
import { useOrgData } from "@/hooks";
import type { CtcRecord } from "@/types";

function Breakdown({ rec, onClose }: { rec: CtcRecord | null; onClose: () => void }) {
  const { data: structures } = useOrgData((o) => api.salaryStructures.list(o));
  if (!rec) return null;
  const s = structures?.find((x) => x.name === rec.structure) ?? DEFAULT_STRUCTURE;
  const p = calcPayslip({ code: rec.employeeCode, firstName: rec.employeeName, lastName: "", designation: "", department: "", ctc: rec.annualCtc }, 22, 22, s);
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Monthly CTC breakdown</DialogTitle>
      <DialogContent dividers>
        <Typography fontWeight={700}>{rec.employeeName}</Typography>
        <Typography color="text.secondary" fontSize={14} sx={{ mb: 2 }}>{rec.structure} structure · {inr(rec.annualCtc)} per year</Typography>
        <Table size="small"><TableBody>
          {p.earnings.map((e) => <TableRow key={e.label}><TableCell>{e.label}</TableCell><TableCell align="right">{inr(e.amount)}</TableCell></TableRow>)}
          <TableRow><TableCell sx={{ fontWeight: 700 }}>Gross</TableCell><TableCell align="right" sx={{ fontWeight: 700 }}>{inr(p.gross)}</TableCell></TableRow>
          {p.deductions.map((e) => <TableRow key={e.label}><TableCell>{e.label}</TableCell><TableCell align="right">−{inr(e.amount)}</TableCell></TableRow>)}
          <TableRow><TableCell sx={{ fontWeight: 800 }}>Estimated take-home</TableCell><TableCell align="right" sx={{ fontWeight: 800, color: "success.main" }}>{inr(p.netPay)}</TableCell></TableRow>
        </TableBody></Table>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>Demo calculation – verify statutory components against your payroll policy.</Typography>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

export default function CompensationPage() {
  const [view, setView] = useState<CtcRecord | null>(null);
  return (
    <>
      <PageHeader title="CTC & compensation" subtitle="Employee-wise CTC, revision history and salary structures used by payroll." />
      <Tabbed tabs={[
        { label: "Employee CTC", content: <ResourceTable<CtcRecord> entity="CTC record" api={api.ctcRecords} exportName="ctc-records" initialSort={{ by: "employeeCode", dir: "asc" }}
            columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "structure", label: "Structure" }, { key: "annualCtc", label: "Annual CTC", align: "right", render: (r) => inr(r.annualCtc) }, { key: "_monthly", label: "Monthly", align: "right", render: (r) => inr(r.annualCtc / 12) }, { key: "effectiveFrom", label: "Effective from", render: (r) => fmtDate(r.effectiveFrom) }, { key: "revisionReason", label: "Reason", hideOnMobile: true }]}
            fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "structure", label: "Salary structure", type: "select", optionsFrom: opt.structures, required: true, half: true }, { name: "annualCtc", label: "Annual CTC (₹)", type: "number", required: true, min: 100000, half: true }, { name: "effectiveFrom", label: "Effective from", type: "date", required: true, half: true }, { name: "revisionReason", label: "Reason", type: "select", options: ["Joining CTC", "Annual revision", "Promotion", "Market correction"], required: true, half: true }]}
            toPayload={(v, ex) => ({ ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), structure: v.structure, annualCtc: Number(v.annualCtc), effectiveFrom: v.effectiveFrom || todayISO(), revisionReason: v.revisionReason })}
            extraRowActions={(r) => <Tooltip title="View breakdown"><IconButton size="small" aria-label="View CTC breakdown" onClick={() => setView(r)}><Eye size={17} /></IconButton></Tooltip>} /> },
        { label: "Salary structures", content: <>
          <ResourceTable entity="Salary structure" api={api.salaryStructures}
            columns={[{ key: "name", label: "Structure" }, { key: "basicPct", label: "Basic %", align: "right" }, { key: "hraPct", label: "HRA %", align: "right" }, { key: "specialPct", label: "Special %", align: "right" }, { key: "pfPct", label: "PF %", align: "right" }, { key: "ptMonthly", label: "PT / month", align: "right", render: (r) => inr(r.ptMonthly) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "name", label: "Structure name", required: true }, { name: "basicPct", label: "Basic (% of CTC)", type: "number", required: true, min: 0, max: 100, half: true }, { name: "hraPct", label: "HRA (% of CTC)", type: "number", required: true, min: 0, max: 100, half: true }, { name: "specialPct", label: "Special allowance (%)", type: "number", required: true, min: 0, max: 100, half: true }, { name: "pfPct", label: "PF (% of basic)", type: "number", required: true, min: 0, max: 24, half: true }, { name: "ptMonthly", label: "Professional tax / month (₹)", type: "number", required: true, min: 0, half: true }, { name: "status", label: "Status", type: "select", options: ["Active", "Draft"], required: true, half: true }]}
            toPayload={(v) => { const sum = Number(v.basicPct) + Number(v.hraPct) + Number(v.specialPct); if (sum !== 100) throw new Error(`Basic + HRA + Special must total 100% (now ${sum}%).`); return v; }}
            transitions={[{ label: "Activate", to: "Active", from: ["Draft"], tone: "success" }]} />
          <Box sx={{ mt: 1.5 }}><Stack direction="row"><Typography variant="caption" color="text.secondary">Components must total 100% of CTC. Calculations are illustrative until verified against your payroll policy.</Typography></Stack></Box>
        </> },
      ]} />
      <Breakdown rec={view} onClose={() => setView(null)} />
    </>
  );
}
