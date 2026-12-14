"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt } from "@/features/common/options";

const CATS = ["Payroll", "Leave", "IT access", "Policy", "Documents"];
export default function HelpdeskPage() {
  return (
    <>
      <PageHeader title="HR helpdesk" subtitle="Employee queries routed to HR, with priorities and status tracking." />
      <ResourceTable entity="Ticket" api={api.tickets} exportName="tickets"
        columns={[{ key: "ticketNo", label: "Ticket" }, { key: "subject", label: "Subject" }, { key: "employeeName", label: "Raised by", render: (r) => <Person name={r.employeeName} /> }, { key: "category", label: "Category", hideOnMobile: true }, { key: "priority", label: "Priority", render: (r) => <StatusChip value={r.priority} /> }, { key: "assignee", label: "Assignee", hideOnMobile: true }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "employeeName", label: "Raised by", type: "select", optionsFrom: opt.employeeNames, required: true }, { name: "subject", label: "Subject", required: true }, { name: "category", label: "Category", type: "select", options: CATS, required: true, half: true }, { name: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High"], required: true, half: true }, { name: "assignee", label: "Assign to", type: "select", options: ["Kiran Shah", "Kavya Iyer", "Sneha Kulkarni"], required: true }]}
        toPayload={(v, ex) => ({ ...v, ticketNo: ex?.ticketNo ?? `HR-${Math.floor(3000 + Math.random() * 6000)}` })}
        defaults={{ status: "Open" }}
        filters={[{ name: "status", label: "Status", options: ["Open", "In progress", "Resolved", "Closed"] }, { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] }]}
        transitions={[{ label: "Start working", to: "In progress", from: ["Open"] }, { label: "Resolve", to: "Resolved", from: ["Open", "In progress"], tone: "success" }, { label: "Close", to: "Closed", from: ["Resolved"] }, { label: "Reopen", to: "Open", from: ["Resolved", "Closed"] }]} />
    </>
  );
}
