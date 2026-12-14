"use client";
import { Alert, Button, Grid, IconButton, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography, Box } from "@mui/material";
import { CheckCircle2, XCircle, Users, CalendarClock, Receipt, Target } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { EmptyState, LoadingState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { useNotify, useOrgData, useSession } from "@/hooks";
import { fmtDate, inr } from "@/utils/format";

export default function ManagerPortalPage() {
  const session = useSession();
  const notify = useNotify();
  const code = session?.employeeCode ?? "";
  const { data, loading, reload, orgId } = useOrgData(async (o) => {
    const [emps, leaves, exps, att, apr] = await Promise.all([api.employees.list(o), api.leaveRequests.list(o), api.expenses.list(o), api.attendance.list(o), api.appraisals.list(o)]);
    // Direct reports; HR / admins see managers' teams via the full employee list instead.
    const team = emps.filter((e) => e.managerCode === code);
    const codes = new Set(team.map((t) => t.code));
    const last = att.reduce((m, a) => (a.date > m ? a.date : m), "");
    return {
      team,
      leaves: leaves.filter((l) => codes.has(l.employeeCode) && l.status === "Pending"),
      exps: exps.filter((x) => codes.has(x.employeeCode) && x.status === "Submitted"),
      today: att.filter((a) => a.date === last && codes.has(a.employeeCode)), last,
      reviews: apr.filter((a) => codes.has(a.employeeCode) && a.status === "Manager review"),
    };
  }, [code]);
  if (loading && !data) return <LoadingState rows={8} />;
  if (!data) return null;
  const act = async (fn: () => Promise<unknown>, msg: string) => { try { await fn(); notify.success(msg); reload(); notify.refreshAll(); } catch (e) { notify.error(e); } };

  return (
    <>
      <PageHeader title="Manager portal" subtitle="Your team, today’s attendance and everything waiting for your approval." />
      {data.team.length === 0 && <Alert severity="info" sx={{ mb: 2 }}>No one reports to {session?.employeeCode} in this organization. Sign in as the Team Leader or Department Manager demo user to see a team.</Alert>}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><StatCard label="Team size" value={data.team.length} icon={<Users />} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Present" value={`${data.today.filter((a) => a.status !== "Absent").length}/${data.today.length}`} hint={data.last ? fmtDate(data.last) : undefined} icon={<CalendarClock />} tone="success" /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Approvals waiting" value={data.leaves.length + data.exps.length} icon={<Receipt />} tone="warning" /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Reviews to complete" value={data.reviews.length} icon={<Target />} tone="secondary" /></Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={12} lg={7}>
          <Paper sx={{ mb: 2 }}>
            <Typography fontWeight={700} sx={{ p: 2, pb: 1 }}>Leave requests</Typography>
            {data.leaves.length === 0 ? <EmptyState title="No pending leave" /> : (
              <Box sx={{ overflowX: "auto" }}><Table size="small"><TableHead><TableRow><TableCell>Employee</TableCell><TableCell>Type</TableCell><TableCell>Dates</TableCell><TableCell align="right">Decision</TableCell></TableRow></TableHead><TableBody>
                {data.leaves.map((l) => <TableRow key={l.id}><TableCell><Person name={l.employeeName} sub={l.reason} /></TableCell><TableCell>{l.leaveType}</TableCell><TableCell>{fmtDate(l.fromDate, "dd MMM")} – {fmtDate(l.toDate, "dd MMM")} ({l.days}d)</TableCell>
                  <TableCell align="right"><Tooltip title="Approve"><IconButton color="success" aria-label="Approve leave" onClick={() => act(() => api.leaveRequests.update(orgId, l.id, { status: "Approved" }), "Leave approved")}><CheckCircle2 size={18} /></IconButton></Tooltip><Tooltip title="Reject"><IconButton color="error" aria-label="Reject leave" onClick={() => act(() => api.leaveRequests.update(orgId, l.id, { status: "Rejected" }), "Leave rejected")}><XCircle size={18} /></IconButton></Tooltip></TableCell></TableRow>)}
              </TableBody></Table></Box>
            )}
          </Paper>
          <Paper>
            <Typography fontWeight={700} sx={{ p: 2, pb: 1 }}>Expense claims</Typography>
            {data.exps.length === 0 ? <EmptyState title="No claims to review" /> : (
              <Box sx={{ overflowX: "auto" }}><Table size="small"><TableHead><TableRow><TableCell>Employee</TableCell><TableCell>Claim</TableCell><TableCell align="right">Amount</TableCell><TableCell align="right">Decision</TableCell></TableRow></TableHead><TableBody>
                {data.exps.map((x) => <TableRow key={x.id}><TableCell><Person name={x.employeeName} /></TableCell><TableCell>{x.category} · {x.description}</TableCell><TableCell align="right">{inr(x.amount)}</TableCell>
                  <TableCell align="right"><Tooltip title="Approve"><IconButton color="success" aria-label="Approve claim" onClick={() => act(() => api.expenses.update(orgId, x.id, { status: "Approved" }), "Claim approved")}><CheckCircle2 size={18} /></IconButton></Tooltip><Tooltip title="Reject"><IconButton color="error" aria-label="Reject claim" onClick={() => act(() => api.expenses.update(orgId, x.id, { status: "Rejected" }), "Claim rejected")}><XCircle size={18} /></IconButton></Tooltip></TableCell></TableRow>)}
              </TableBody></Table></Box>
            )}
          </Paper>
        </Grid>
        <Grid item xs={12} lg={5}>
          <Paper sx={{ mb: 2 }}>
            <Typography fontWeight={700} sx={{ p: 2, pb: 1 }}>My team</Typography>
            <Stack sx={{ px: 2, pb: 2 }} gap={1.2}>
              {data.team.map((e) => { const a = data.today.find((t) => t.employeeCode === e.code); return (
                <Stack key={e.id} direction="row" alignItems="center" justifyContent="space-between"><Person name={`${e.firstName} ${e.lastName}`} sub={e.designation} />{a ? <StatusChip value={a.status} /> : <Typography fontSize={13} color="text.secondary">No record</Typography>}</Stack>
              ); })}
              {data.team.length === 0 && <Typography color="text.secondary">No direct reports.</Typography>}
            </Stack>
          </Paper>
          <Paper>
            <Typography fontWeight={700} sx={{ p: 2, pb: 1 }}>Appraisals awaiting your rating</Typography>
            <Stack sx={{ px: 2, pb: 2 }} gap={1.2}>
              {data.reviews.length === 0 && <Typography color="text.secondary">Nothing waiting.</Typography>}
              {data.reviews.map((r) => (
                <Stack key={r.id} direction="row" alignItems="center" justifyContent="space-between" gap={1}>
                  <Person name={r.employeeName} sub={`Self rating ${r.selfRating}`} />
                  <Stack direction="row" gap={0.5}>{[3, 4, 5].map((n) => <Button key={n} size="small" variant="outlined" onClick={() => act(() => api.appraisals.update(orgId, r.id, { managerRating: n, finalRating: +((r.selfRating + n * 2) / 3).toFixed(1), status: "Calibrated" }), `Rated ${n} for ${r.employeeName}`)}>{n}</Button>)}</Stack>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </>
  );
}
