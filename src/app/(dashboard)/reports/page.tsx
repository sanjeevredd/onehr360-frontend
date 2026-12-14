"use client";
import { Button, Grid, Paper, Stack, Typography } from "@mui/material";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingState } from "@/components/common/States";
import { Bars, ChartCard, Donut } from "@/components/charts/Charts";
import { api } from "@/services/apiClient";
import { useNotify, useOrgData } from "@/hooks";
import { exportCsv } from "@/utils/csv";
import { inr } from "@/utils/format";

const count = <T,>(rows: T[], key: (r: T) => string) => Object.entries(rows.reduce<Record<string, number>>((a, r) => { const k = key(r); a[k] = (a[k] ?? 0) + 1; return a; }, {})).map(([name, value]) => ({ name, value }));

export default function ReportsPage() {
  const notify = useNotify();
  const { data, loading, orgId } = useOrgData(async (o) => {
    const [emps, leaves, att, exps, loans, cand, runs] = await Promise.all([api.employees.list(o), api.leaveRequests.list(o), api.attendance.list(o), api.expenses.list(o), api.loanApplications.list(o), api.candidates.list(o), api.payroll.list(o)]);
    const deptCost = Object.entries(emps.reduce<Record<string, number>>((a, e) => { a[e.department] = (a[e.department] ?? 0) + e.ctc; return a; }, {})).map(([dept, ctc]) => ({ dept, ctc }));
    return { emps, leaves, att, exps, loans, cand, runs, deptCost,
      byStatus: count(emps, (e) => e.status), leaveByType: count(leaves.filter((l) => l.status === "Approved"), (l) => l.leaveType).map((x) => ({ type: x.name, days: x.value })),
      attByStatus: count(att, (a) => a.status), expByCat: Object.entries(exps.reduce<Record<string, number>>((a, x) => { a[x.category] = (a[x.category] ?? 0) + x.amount; return a; }, {})).map(([cat, amount]) => ({ cat, amount })),
      funnel: ["Applied", "Screening", "Interview", "Offer", "Hired"].map((s) => ({ stage: s, count: cand.filter((c) => c.stage === s).length })) };
  });
  if (loading && !data) return <LoadingState rows={10} />;
  if (!data) return null;
  const strip = <T extends object>(rows: T[]) => rows.map((r) => { const { orgId: _o, payslips: _p, ...rest } = r as Record<string, unknown>; void _o; void _p; return rest; });
  const exports: [string, () => void][] = [
    ["Employee master", () => exportCsv(`employees-${orgId}`, strip(data.emps))],
    ["Attendance register", () => exportCsv(`attendance-${orgId}`, strip(data.att))],
    ["Leave register", () => exportCsv(`leave-${orgId}`, strip(data.leaves))],
    ["Payroll summary", () => exportCsv(`payroll-${orgId}`, strip(data.runs))],
    ["Loan book", () => exportCsv(`loans-${orgId}`, strip(data.loans))],
    ["Expense claims", () => exportCsv(`expenses-${orgId}`, strip(data.exps))],
    ["Recruitment pipeline", () => exportCsv(`candidates-${orgId}`, strip(data.cand))],
  ];
  return (
    <>
      <PageHeader title="Reports & analytics" subtitle="Workforce, cost, attendance and hiring analytics for this organization, with CSV exports." />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} lg={7}><ChartCard title="Annual CTC by department"><Bars data={data.deptCost} x="dept" series={[{ key: "ctc", label: "Annual CTC" }]} format={(v) => inr(v, { compact: true })} layout="vertical" /></ChartCard></Grid>
        <Grid item xs={12} sm={6} lg={5}><ChartCard title="Employees by status"><Donut data={data.byStatus} /></ChartCard></Grid>
        <Grid item xs={12} sm={6} lg={4}><ChartCard title="Attendance mix"><Donut data={data.attByStatus} /></ChartCard></Grid>
        <Grid item xs={12} sm={6} lg={4}><ChartCard title="Approved leave by type"><Bars data={data.leaveByType} x="type" series={[{ key: "days", label: "Requests" }]} /></ChartCard></Grid>
        <Grid item xs={12} sm={6} lg={4}><ChartCard title="Hiring funnel"><Bars data={data.funnel} x="stage" series={[{ key: "count", label: "Candidates", color: "#16A34A" }]} /></ChartCard></Grid>
        <Grid item xs={12} lg={6}><ChartCard title="Expense claims by category"><Bars data={data.expByCat} x="cat" series={[{ key: "amount", label: "Amount", color: "#F59E0B" }]} format={(v) => inr(v, { compact: true })} /></ChartCard></Grid>
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 2.5, height: "100%" }}>
            <Typography fontWeight={700} sx={{ mb: 2 }}>Export data</Typography>
            <Stack gap={1}>
              {exports.map(([label, fn]) => (
                <Stack key={label} direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 1.2, border: 1, borderColor: "divider", borderRadius: 2 }}>
                  <Typography fontSize={14} fontWeight={600}>{label}</Typography>
                  <Button size="small" startIcon={<Download size={15} />} onClick={() => { fn(); notify.success(`${label} exported`); }}>CSV</Button>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
