"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { fmtDate, inr } from "@/utils/format";

const CATS = ["Travel", "Food", "Internet", "Client meeting", "Training", "Other"];
export default function ExpensesPage() {
  return (
    <>
      <PageHeader title="Expenses & reimbursements" subtitle="Review claims, approve or reject them, and mark approved claims as reimbursed. Claims above ₹10,000 create a Finance review task." />
      <ResourceTable entity="Expense claim" api={api.expenses} exportName="expenses" initialSort={{ by: "date", dir: "desc" }}
        columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "category", label: "Category" }, { key: "description", label: "Description", hideOnMobile: true }, { key: "date", label: "Date", render: (r) => fmtDate(r.date) }, { key: "amount", label: "Amount", align: "right", render: (r) => inr(r.amount) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "category", label: "Category", type: "select", options: CATS, required: true, half: true }, { name: "amount", label: "Amount (₹)", type: "number", required: true, min: 1, half: true }, { name: "date", label: "Expense date", type: "date", required: true }, { name: "description", label: "Description", type: "textarea", required: true }]}
        toPayload={(v, ex) => ({ ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), category: v.category, amount: Number(v.amount), date: v.date, description: v.description })}
        defaults={{ status: "Submitted" }}
        filters={[{ name: "status", label: "Status", options: ["Submitted", "Approved", "Rejected", "Reimbursed"] }, { name: "category", label: "Category", options: CATS }]}
        transitions={[{ label: "Approve", to: "Approved", from: ["Submitted"], tone: "success" }, { label: "Reject", to: "Rejected", from: ["Submitted"], tone: "error", confirm: true }, { label: "Mark reimbursed", to: "Reimbursed", from: ["Approved"], confirm: true }]} />
    </>
  );
}
