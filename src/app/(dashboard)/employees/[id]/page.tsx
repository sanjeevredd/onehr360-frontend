"use client";
import { Avatar, Box, Button, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useNotify, useOrgData } from "@/hooks";
import { api } from "@/services/apiClient";
import { ErrorState, LoadingState, EmptyState } from "@/components/common/States";
import { StatusChip } from "@/components/common/StatusChip";
import { Tabbed } from "@/components/common/Tabbed";
import { FormDialog } from "@/components/forms/FormDialog";
import { employeeFields } from "@/features/employees/fields";
import { fmtDate, inr, initials } from "@/utils/format";
import type { FormValues } from "@/components/forms/fields";
import type { Employee } from "@/types";
import type { NewRecord } from "@/services/mockApi";

function Rows({ rows }: { rows: [string, string | number][] }) {
  return (
    <Grid container spacing={2}>
      {rows.map(([k, v]) => (
        <Grid item xs={12} sm={6} md={4} key={k}><Typography fontSize={12.5} color="text.secondary" fontWeight={600}>{k}</Typography><Typography fontWeight={600}>{v || "—"}</Typography></Grid>
      ))}
    </Grid>
  );
}

export default function EmployeeProfilePage() {
  const { id } = useParams<{ id: string }>();
  const notify = useNotify();
  const [edit, setEdit] = useState(false);
  const { data, loading, error, reload, orgId } = useOrgData(async (o) => {
    const emp = await api.employees.getById(o, id);
    const [ctc, att, leaves, assets] = await Promise.all([api.ctcRecords.list(o), api.attendance.list(o), api.leaveRequests.list(o), api.assets.list(o)]);
    const name = `${emp.firstName} ${emp.lastName}`;
    return { emp, ctc: ctc.filter((c) => c.employeeCode === emp.code), att: att.filter((a) => a.employeeCode === emp.code).slice(0, 10), leaves: leaves.filter((l) => l.employeeCode === emp.code), assets: assets.filter((a) => a.assignedTo === name) };
  }, [id]);

  if (loading && !data) return <LoadingState rows={8} />;
  if (error || !data) return <ErrorState message={error ?? "Employee not found"} onRetry={reload} />;
  const { emp } = data;
  const name = `${emp.firstName} ${emp.lastName}`;

  return (
    <>
      <Button component={Link} href="/employees" startIcon={<ArrowLeft size={16} />} sx={{ mb: 2 }}>All employees</Button>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} gap={2.5} alignItems={{ sm: "center" }}>
          <Avatar sx={{ width: 72, height: 72, fontSize: 26, fontWeight: 800, bgcolor: "primary.main" }}>{initials(name)}</Avatar>
          <Box sx={{ flex: 1 }}>
            <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap"><Typography variant="h5">{name}</Typography><StatusChip value={emp.status} /></Stack>
            <Typography color="text.secondary">{emp.designation} · {emp.department} · {emp.code}</Typography>
          </Box>
          <Button variant="contained" startIcon={<Pencil size={16} />} onClick={() => setEdit(true)}>Edit profile</Button>
        </Stack>
      </Paper>
      <Tabbed tabs={[
        { label: "Overview", content: <Paper sx={{ p: 3 }}><Rows rows={[["Work email", emp.email], ["Mobile", emp.phone], ["Gender", emp.gender], ["Date of birth", fmtDate(emp.dob)], ["Joining date", fmtDate(emp.joiningDate)], ["Employment type", emp.employmentType], ["Branch", emp.branch], ["City", emp.city], ["Manager", emp.managerCode], ["PAN", emp.pan], ["Bank account", emp.bankAccount], ["Annual CTC", inr(emp.ctc)]]} /></Paper> },
        { label: "Compensation", content: <Paper sx={{ overflowX: "auto" }}>{data.ctc.length ? <Table size="small"><TableHead><TableRow><TableCell>Effective from</TableCell><TableCell>Structure</TableCell><TableCell>Reason</TableCell><TableCell align="right">Annual CTC</TableCell></TableRow></TableHead><TableBody>{data.ctc.map((c) => <TableRow key={c.id}><TableCell>{fmtDate(c.effectiveFrom)}</TableCell><TableCell>{c.structure}</TableCell><TableCell>{c.revisionReason}</TableCell><TableCell align="right">{inr(c.annualCtc)}</TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No CTC records" />}</Paper> },
        { label: "Attendance", content: <Paper sx={{ overflowX: "auto" }}>{data.att.length ? <Table size="small"><TableHead><TableRow><TableCell>Date</TableCell><TableCell>In</TableCell><TableCell>Out</TableCell><TableCell align="right">Hours</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{data.att.map((a) => <TableRow key={a.id}><TableCell>{fmtDate(a.date)}</TableCell><TableCell>{a.checkIn}</TableCell><TableCell>{a.checkOut}</TableCell><TableCell align="right">{a.hours}</TableCell><TableCell><StatusChip value={a.status} /></TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No attendance recorded" />}</Paper> },
        { label: "Leave", content: <Paper sx={{ overflowX: "auto" }}>{data.leaves.length ? <Table size="small"><TableHead><TableRow><TableCell>Type</TableCell><TableCell>From</TableCell><TableCell>To</TableCell><TableCell align="right">Days</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{data.leaves.map((l) => <TableRow key={l.id}><TableCell>{l.leaveType}</TableCell><TableCell>{fmtDate(l.fromDate)}</TableCell><TableCell>{fmtDate(l.toDate)}</TableCell><TableCell align="right">{l.days}</TableCell><TableCell><StatusChip value={l.status} /></TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No leave requests" />}</Paper> },
        { label: "Assets", content: <Paper sx={{ overflowX: "auto" }}>{data.assets.length ? <Table size="small"><TableHead><TableRow><TableCell>Tag</TableCell><TableCell>Asset</TableCell><TableCell>Serial</TableCell><TableCell>Status</TableCell></TableRow></TableHead><TableBody>{data.assets.map((a) => <TableRow key={a.id}><TableCell>{a.tag}</TableCell><TableCell>{a.name}</TableCell><TableCell>{a.serialNo}</TableCell><TableCell><StatusChip value={a.status} /></TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No assets assigned" />}</Paper> },
      ]} />
      <FormDialog open={edit} isEdit title="Edit employee" fields={employeeFields} initial={emp as unknown as FormValues} onClose={() => setEdit(false)}
        onSubmit={async (v) => { try { await api.employees.update(orgId, emp.id, { ...v, pan: String(v.pan).toUpperCase() } as Partial<NewRecord<Employee>>); notify.success("Profile updated"); setEdit(false); reload(); } catch (e) { notify.error(e); } }} />
    </>
  );
}
