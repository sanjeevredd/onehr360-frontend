"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { daysBetween, opt, splitEmp } from "@/features/common/options";
import { fmtDate } from "@/utils/format";
import { useNotify } from "@/hooks";

export default function LeavesPage() {
  const notify = useNotify();
  return (
    <>
      <PageHeader title="Leave" subtitle="Approve requests and manage leave types. New requests notify the reporting manager through the leave workflow." />
      <Tabbed tabs={[
        { label: "Requests", content: <ResourceTable entity="Leave request" api={api.leaveRequests} exportName="leave-requests" initialSort={{ by: "fromDate", dir: "desc" }}
            columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "leaveType", label: "Type" }, { key: "fromDate", label: "From", render: (r) => fmtDate(r.fromDate) }, { key: "toDate", label: "To", render: (r) => fmtDate(r.toDate) }, { key: "days", label: "Days", align: "right" }, { key: "reason", label: "Reason", hideOnMobile: true }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "leaveType", label: "Leave type", type: "select", optionsFrom: opt.leaveTypes, required: true }, { name: "fromDate", label: "From", type: "date", required: true, half: true }, { name: "toDate", label: "To", type: "date", required: true, half: true }, { name: "reason", label: "Reason", type: "textarea", required: true }]}
            toPayload={(v, ex) => ({ ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), leaveType: v.leaveType, fromDate: v.fromDate, toDate: v.toDate, reason: v.reason, days: daysBetween(String(v.fromDate), String(v.toDate)) })}
            defaults={{ status: "Pending" }} afterChange={notify.refreshAll}
            filters={[{ name: "status", label: "Status", options: ["Pending", "Approved", "Rejected", "Cancelled"] }]}
            transitions={[{ label: "Approve", to: "Approved", from: ["Pending"], tone: "success" }, { label: "Reject", to: "Rejected", from: ["Pending"], tone: "error", confirm: true }, { label: "Cancel request", to: "Cancelled", from: ["Pending", "Approved"], confirm: true }]} /> },
        { label: "Leave types", content: <ResourceTable entity="Leave type" api={api.leaveTypes}
            columns={[{ key: "name", label: "Leave type" }, { key: "code", label: "Code" }, { key: "annualQuota", label: "Annual quota", align: "right" }, { key: "carryForward", label: "Carry forward" }, { key: "paid", label: "Pay", render: (r) => <StatusChip value={r.paid} /> }]}
            fields={[{ name: "name", label: "Name", required: true }, { name: "code", label: "Code", required: true, half: true }, { name: "annualQuota", label: "Annual quota (days)", type: "number", required: true, min: 0, max: 60, half: true }, { name: "carryForward", label: "Carry forward", type: "select", options: ["Yes", "No"], required: true, half: true }, { name: "paid", label: "Pay", type: "select", options: ["Paid", "Unpaid"], required: true, half: true }]} /> },
      ]} />
    </>
  );
}
