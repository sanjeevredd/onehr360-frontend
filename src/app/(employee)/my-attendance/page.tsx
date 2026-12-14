"use client";
import { Alert, Box, Button, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { LogIn, LogOut } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState } from "@/components/common/States";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { hoursBetween, nowHHmm } from "@/features/attendance/time";
import { api } from "@/services/apiClient";
import { useNotify } from "@/hooks";
import { fmtDate, todayISO } from "@/utils/format";

export default function MyAttendancePage() {
  const notify = useNotify();
  const { data, loading, reload, orgId } = useMe(async (o, code) => (await api.attendance.list(o)).filter((a) => a.employeeCode === code).sort((a, b) => b.date.localeCompare(a.date)));
  if (loading && !data) return <LoadingState rows={8} />;
  const me = data?.me, rows = data?.extra ?? [];
  const today = rows.find((r) => r.date === todayISO());
  const checkIn = async () => {
    if (!me) return;
    const t = nowHHmm();
    await api.attendance.create(orgId, { employeeCode: me.code, employeeName: `${me.firstName} ${me.lastName}`, date: todayISO(), checkIn: t, checkOut: "—", hours: 0, shift: "General", status: t > "09:45" ? "Late" : "Present" });
    notify.success(`Checked in at ${t}`); reload();
  };
  const checkOut = async () => {
    if (!today) return;
    const t = nowHHmm();
    await api.attendance.update(orgId, today.id, { checkOut: t, hours: hoursBetween(today.checkIn, t) });
    notify.success(`Checked out at ${t}`); reload();
  };
  const c = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <PageHeader title="My attendance" subtitle="Check in and out, and see your recent attendance." />
      <EssNav />
      {!me ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} gap={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6">{fmtDate(todayISO(), "EEEE, dd MMM yyyy")}</Typography>
                <Typography color="text.secondary">{!today ? "You haven’t checked in today." : today.checkOut === "—" ? `Checked in at ${today.checkIn}.` : `Worked ${today.hours} hours (${today.checkIn} – ${today.checkOut}).`}</Typography>
              </Box>
              {!today && <Button variant="contained" size="large" startIcon={<LogIn size={18} />} onClick={checkIn}>Check in</Button>}
              {today && today.checkOut === "—" && <Button variant="contained" color="secondary" size="large" startIcon={<LogOut size={18} />} onClick={checkOut}>Check out</Button>}
            </Stack>
          </Paper>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}><StatCard label="Present" value={c("Present") + c("WFH")} tone="success" /></Grid>
            <Grid item xs={6} md={3}><StatCard label="Late" value={c("Late")} tone="warning" /></Grid>
            <Grid item xs={6} md={3}><StatCard label="Half days" value={c("Half day")} tone="secondary" /></Grid>
            <Grid item xs={6} md={3}><StatCard label="Absent" value={c("Absent")} tone="error" /></Grid>
          </Grid>
          <Paper sx={{ overflowX: "auto" }}>
            <Table size="small"><TableHead><TableRow><TableCell>Date</TableCell><TableCell>In</TableCell><TableCell>Out</TableCell><TableCell align="right">Hours</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
              <TableBody>{rows.map((a) => <TableRow key={a.id}><TableCell>{fmtDate(a.date, "EEE, dd MMM")}</TableCell><TableCell>{a.checkIn}</TableCell><TableCell>{a.checkOut}</TableCell><TableCell align="right">{a.hours}</TableCell><TableCell><StatusChip value={a.status} /></TableCell></TableRow>)}</TableBody>
            </Table>
          </Paper>
        </>
      )}
    </>
  );
}
