"use client";
import { Grid } from "@mui/material";
import { CalendarCheck2, Clock, Home, UserX } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { StatCard } from "@/components/common/StatCard";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { fmtDate } from "@/utils/format";
import { useOrgData } from "@/hooks";
import { hoursBetween } from "@/features/attendance/time";

const STATUSES = ["Present", "Late", "Absent", "Half day", "WFH"];

function Summary() {
  const { data } = useOrgData(async (o) => {
    const att = await api.attendance.list(o);
    const last = att.reduce((m, a) => (a.date > m ? a.date : m), "");
    return { last, rows: att.filter((a) => a.date === last) };
  });
  const c = (s: string) => data?.rows.filter((r) => r.status === s).length ?? 0;
  return (
    <Grid container spacing={2} sx={{ mb: 3 }}>
      <Grid item xs={6} md={3}><StatCard label="Present" value={c("Present") + c("WFH") + c("Half day")} hint={data ? `on ${fmtDate(data.last)}` : ""} icon={<CalendarCheck2 />} tone="success" /></Grid>
      <Grid item xs={6} md={3}><StatCard label="Late arrivals" value={c("Late")} icon={<Clock />} tone="warning" /></Grid>
      <Grid item xs={6} md={3}><StatCard label="Absent" value={c("Absent")} icon={<UserX />} tone="error" /></Grid>
      <Grid item xs={6} md={3}><StatCard label="Working from home" value={c("WFH")} icon={<Home />} tone="secondary" /></Grid>
    </Grid>
  );
}

export default function AttendancePage() {
  return (
    <>
      <PageHeader title="Attendance & shifts" subtitle="Daily attendance, late marks and shift definitions. Absences reduce paid days in payroll." />
      <Summary />
      <Tabbed tabs={[
        { label: "Daily attendance", content: <ResourceTable entity="Attendance record" api={api.attendance} exportName="attendance" initialSort={{ by: "date", dir: "desc" }} searchPlaceholder="Search employee or date"
            columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "date", label: "Date", render: (r) => fmtDate(r.date) }, { key: "checkIn", label: "In" }, { key: "checkOut", label: "Out" }, { key: "hours", label: "Hours", align: "right" }, { key: "shift", label: "Shift", hideOnMobile: true }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "date", label: "Date", type: "date", required: true, half: true }, { name: "shift", label: "Shift", type: "select", optionsFrom: opt.shifts, required: true, half: true }, { name: "checkIn", label: "Check-in", type: "time", half: true }, { name: "checkOut", label: "Check-out", type: "time", half: true }, { name: "status", label: "Status", type: "select", options: STATUSES, required: true }]}
            toPayload={(v, ex) => ({ ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), date: v.date, shift: v.shift, status: v.status, checkIn: v.checkIn || "—", checkOut: v.checkOut || "—", hours: v.status === "Absent" ? 0 : hoursBetween(String(v.checkIn), String(v.checkOut)) })}
            filters={[{ name: "status", label: "Status", options: STATUSES }]}
            transitions={[{ label: "Regularise as present", to: "Present", from: ["Late", "Absent", "Half day"], tone: "success" }, { label: "Mark absent", to: "Absent", from: ["Present", "Late", "WFH", "Half day"], extraPatch: () => ({ hours: 0 }) }]} /> },
        { label: "Shifts", content: <ResourceTable entity="Shift" api={api.shifts}
            columns={[{ key: "name", label: "Shift" }, { key: "startTime", label: "Starts" }, { key: "endTime", label: "Ends" }, { key: "graceMinutes", label: "Grace (min)", align: "right" }, { key: "weeklyOff", label: "Weekly off" }]}
            fields={[{ name: "name", label: "Shift name", required: true }, { name: "startTime", label: "Start time", type: "time", required: true, half: true }, { name: "endTime", label: "End time", type: "time", required: true, half: true }, { name: "graceMinutes", label: "Grace minutes", type: "number", required: true, min: 0, max: 120, half: true }, { name: "weeklyOff", label: "Weekly off", required: true, half: true, helper: "For example Sat, Sun" }]} /> },
      ]} />
    </>
  );
}
