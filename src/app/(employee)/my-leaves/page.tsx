"use client";
import { Alert, Button, Grid, IconButton, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from "@mui/material";
import { Plus, XCircle } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState, EmptyState } from "@/components/common/States";
import { FormDialog } from "@/components/forms/FormDialog";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { leaveBalances } from "@/features/leaves/balance";
import { daysBetween } from "@/features/common/options";
import { api } from "@/services/apiClient";
import { useNotify } from "@/hooks";
import { fmtDate } from "@/utils/format";

export default function MyLeavesPage() {
  const notify = useNotify();
  const [apply, setApply] = useState(false);
  const { data, loading, reload, orgId } = useMe(async (o, code) => {
    const [types, reqs] = await Promise.all([api.leaveTypes.list(o), api.leaveRequests.list(o)]);
    return { types, mine: reqs.filter((r) => r.employeeCode === code).sort((a, b) => b.fromDate.localeCompare(a.fromDate)), balances: leaveBalances(types, reqs, code) };
  });
  if (loading && !data) return <LoadingState rows={8} />;
  const me = data?.me, x = data?.extra;
  return (
    <>
      <PageHeader title="My leave" subtitle="Balances, requests and their approval status." actions={me ? <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setApply(true)}>Apply for leave</Button> : undefined} />
      <EssNav />
      {!me || !x ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {x.balances.map((b) => (
              <Grid item xs={12} sm={6} md={3} key={b.code}>
                <Paper sx={{ p: 2.5 }}>
                  <Typography fontWeight={600} color="text.secondary" fontSize={14}>{b.type}</Typography>
                  <Typography fontSize={30} fontWeight={800}>{b.available}<Typography component="span" color="text.secondary" fontSize={15} fontWeight={600}> / {b.quota} days</Typography></Typography>
                  <LinearProgress variant="determinate" value={b.quota ? ((b.quota - b.available) / b.quota) * 100 : 0} sx={{ height: 7, borderRadius: 4, my: 1 }} />
                  <Typography fontSize={12.5} color="text.secondary">{b.used} used · {b.pending} pending</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
          <Paper sx={{ overflowX: "auto" }}>
            {x.mine.length === 0 ? <EmptyState title="No leave requests yet" action={<Button variant="contained" onClick={() => setApply(true)}>Apply for leave</Button>} /> : (
              <Table size="small"><TableHead><TableRow><TableCell>Type</TableCell><TableCell>From</TableCell><TableCell>To</TableCell><TableCell align="right">Days</TableCell><TableCell>Reason</TableCell><TableCell>Status</TableCell><TableCell align="right" /></TableRow></TableHead>
                <TableBody>{x.mine.map((l) => (
                  <TableRow key={l.id}><TableCell>{l.leaveType}</TableCell><TableCell>{fmtDate(l.fromDate)}</TableCell><TableCell>{fmtDate(l.toDate)}</TableCell><TableCell align="right">{l.days}</TableCell><TableCell>{l.reason}</TableCell><TableCell><StatusChip value={l.status} /></TableCell>
                    <TableCell align="right">{l.status === "Pending" && <Tooltip title="Cancel request"><IconButton size="small" aria-label="Cancel request" onClick={async () => { await api.leaveRequests.update(orgId, l.id, { status: "Cancelled" }); notify.success("Request cancelled"); reload(); }}><XCircle size={17} /></IconButton></Tooltip>}</TableCell></TableRow>
                ))}</TableBody>
              </Table>
            )}
          </Paper>
          <Stack sx={{ mt: 1 }}><Typography fontSize={13} color="text.secondary">Your manager is notified automatically when you apply.</Typography></Stack>
        </>
      )}
      {me && x && <FormDialog open={apply} title="Apply for leave" submitLabel="Submit request"
        fields={[{ name: "leaveType", label: "Leave type", type: "select", options: x.types.map((t) => t.name), required: true }, { name: "fromDate", label: "From", type: "date", required: true, half: true }, { name: "toDate", label: "To", type: "date", required: true, half: true }, { name: "reason", label: "Reason", type: "textarea", required: true }]}
        onClose={() => setApply(false)}
        onSubmit={async (v) => {
          const from = String(v.fromDate), to = String(v.toDate);
          if (to < from) { notify.error("The end date can’t be before the start date."); return; }
          const days = daysBetween(from, to);
          const bal = x.balances.find((b) => b.type === v.leaveType);
          if (bal && days > bal.available) { notify.error(`Only ${bal.available} day(s) of ${bal.type} available.`); return; }
          try { await api.leaveRequests.create(orgId, { employeeCode: me.code, employeeName: `${me.firstName} ${me.lastName}`, leaveType: String(v.leaveType), fromDate: from, toDate: to, days, reason: String(v.reason), status: "Pending" }); notify.success("Leave request submitted"); setApply(false); reload(); notify.refreshAll(); } catch (e) { notify.error(e); }
        }} />}
    </>
  );
}
