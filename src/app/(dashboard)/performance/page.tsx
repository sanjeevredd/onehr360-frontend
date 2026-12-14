"use client";
import { LinearProgress, Stack, Typography } from "@mui/material";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { fmtDate } from "@/utils/format";

const Stars = ({ v }: { v: number }) => <Typography fontWeight={700} color={v >= 4 ? "success.main" : v >= 3 ? "text.primary" : "error.main"}>{v ? v.toFixed(1) : "—"}</Typography>;

export default function PerformancePage() {
  return (
    <>
      <PageHeader title="Performance" subtitle="Appraisal cycles with self and manager ratings, plus goals that track progress through the year." />
      <Tabbed tabs={[
        { label: "Appraisals", content: <ResourceTable entity="Appraisal" api={api.appraisals} exportName="appraisals"
            columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "cycle", label: "Cycle" }, { key: "selfRating", label: "Self", align: "right", render: (r) => <Stars v={r.selfRating} /> }, { key: "managerRating", label: "Manager", align: "right", render: (r) => <Stars v={r.managerRating} /> }, { key: "finalRating", label: "Final", align: "right", render: (r) => <Stars v={r.finalRating} /> }, { key: "status", label: "Stage", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "cycle", label: "Cycle", type: "select", options: ["H1 2026", "H2 2026", "Annual 2026"], required: true }, { name: "selfRating", label: "Self rating (1–5)", type: "number", min: 0, max: 5, half: true }, { name: "managerRating", label: "Manager rating (1–5)", type: "number", min: 0, max: 5, half: true }]}
            toPayload={(v, ex) => { const s = Number(v.selfRating || 0), m = Number(v.managerRating || 0); return { ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), cycle: v.cycle, selfRating: s, managerRating: m, finalRating: m ? +((s + m * 2) / 3).toFixed(1) : s }; }}
            defaults={{ status: "Self review" }} filters={[{ name: "status", label: "Stage", options: ["Self review", "Manager review", "Calibrated", "Closed"] }, { name: "cycle", label: "Cycle", options: ["H1 2026", "H2 2026", "Annual 2026"] }]}
            transitions={[{ label: "Send to manager", to: "Manager review", from: ["Self review"] }, { label: "Calibrate", to: "Calibrated", from: ["Manager review"] }, { label: "Close appraisal", to: "Closed", from: ["Calibrated"], tone: "success", confirm: true }]} /> },
        { label: "Goals", content: <ResourceTable entity="Goal" api={api.goals} exportName="goals"
            columns={[{ key: "employeeName", label: "Owner", render: (r) => <Person name={r.employeeName} /> }, { key: "title", label: "Goal" }, { key: "weight", label: "Weight", align: "right", render: (r) => `${r.weight}%` }, { key: "progress", label: "Progress", render: (r) => <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 140 }}><LinearProgress variant="determinate" value={r.progress} sx={{ flex: 1, height: 7, borderRadius: 4 }} /><Typography fontSize={12.5}>{r.progress}%</Typography></Stack> }, { key: "dueDate", label: "Due", render: (r) => fmtDate(r.dueDate) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "employeeName", label: "Owner", type: "select", optionsFrom: opt.employeeNames, required: true }, { name: "title", label: "Goal", required: true }, { name: "weight", label: "Weight (%)", type: "number", required: true, min: 5, max: 100, half: true }, { name: "progress", label: "Progress (%)", type: "number", required: true, min: 0, max: 100, half: true }, { name: "dueDate", label: "Due date", type: "date", required: true, half: true }, { name: "status", label: "Status", type: "select", options: ["On track", "At risk", "Completed"], required: true, half: true }]}
            toPayload={(v) => ({ ...v, status: Number(v.progress) >= 100 ? "Completed" : v.status })}
            filters={[{ name: "status", label: "Status", options: ["On track", "At risk", "Completed"] }]}
            transitions={[{ label: "Mark completed", to: "Completed", tone: "success", extraPatch: () => ({ progress: 100 }) }, { label: "Flag at risk", to: "At risk", from: ["On track"] }]} /> },
      ]} />
    </>
  );
}
