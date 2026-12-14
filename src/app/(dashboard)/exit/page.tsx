"use client";
import { IconButton, Tooltip } from "@mui/material";
import { FileDown } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { fmtDate, inr } from "@/utils/format";
import { downloadFnfPdf } from "@/utils/pdf";
import { useAppSelector, useOrgId } from "@/hooks";
import type { ExitCase } from "@/types";

export default function ExitPage() {
  const orgId = useOrgId();
  const org = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === orgId));
  return (
    <>
      <PageHeader title="Exit & full-and-final" subtitle="Resignations, clearance and illustrative F&F settlement (pending salary + leave encashment − recoveries)." />
      <ResourceTable<ExitCase> entity="Exit case" api={api.exits} exportName="exits"
        columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "resignationDate", label: "Resigned", render: (r) => fmtDate(r.resignationDate) }, { key: "lastWorkingDay", label: "Last day", render: (r) => fmtDate(r.lastWorkingDay) }, { key: "reason", label: "Reason", hideOnMobile: true }, { key: "fnfAmount", label: "F&F amount", align: "right", render: (r) => inr(r.fnfAmount) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "resignationDate", label: "Resignation date", type: "date", required: true, half: true }, { name: "lastWorkingDay", label: "Last working day", type: "date", required: true, half: true }, { name: "reason", label: "Reason", type: "select", options: ["Better opportunity", "Higher studies", "Relocation", "Personal reasons", "Retirement"], required: true, half: true }, { name: "noticeDays", label: "Notice (days)", type: "number", required: true, min: 0, half: true }, { name: "pendingSalary", label: "Pending salary (₹)", type: "number", required: true, min: 0, half: true }, { name: "leaveEncashment", label: "Leave encashment (₹)", type: "number", required: true, min: 0, half: true }, { name: "recoveries", label: "Recoveries (₹)", type: "number", required: true, min: 0, helper: "Notice shortfall, loans, assets not returned" }]}
        toPayload={(v, ex) => ({ ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), resignationDate: v.resignationDate, lastWorkingDay: v.lastWorkingDay, reason: v.reason, noticeDays: Number(v.noticeDays), pendingSalary: Number(v.pendingSalary), leaveEncashment: Number(v.leaveEncashment), recoveries: Number(v.recoveries), fnfAmount: Number(v.pendingSalary) + Number(v.leaveEncashment) - Number(v.recoveries) })}
        defaults={{ status: "Initiated" }} filters={[{ name: "status", label: "Status", options: ["Initiated", "Clearance", "F&F pending", "Settled"] }]}
        transitions={[{ label: "Start clearance", to: "Clearance", from: ["Initiated"] }, { label: "Move to F&F", to: "F&F pending", from: ["Clearance"] }, { label: "Mark settled", to: "Settled", from: ["F&F pending"], tone: "success", confirm: true }]}
        extraRowActions={(r) => <Tooltip title="Download F&F statement (demo)"><IconButton size="small" aria-label="Download F&F statement" onClick={() => downloadFnfPdf(org?.name ?? "Company", r)}><FileDown size={17} /></IconButton></Tooltip>} />
    </>
  );
}
