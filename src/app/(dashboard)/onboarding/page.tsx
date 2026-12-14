"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt } from "@/features/common/options";
import { fmtDate } from "@/utils/format";

export default function OnboardingPage() {
  return (
    <>
      <PageHeader title="Onboarding" subtitle="Checklist tasks for new joiners across HR, IT, Admin and Payroll. New employees trigger the onboarding workflow automatically." />
      <ResourceTable entity="Task" api={api.onboardingTasks} exportName="onboarding-tasks" initialSort={{ by: "dueDate", dir: "asc" }}
        columns={[{ key: "employeeName", label: "New joiner", render: (r) => <Person name={r.employeeName} /> }, { key: "task", label: "Task" }, { key: "owner", label: "Owner" }, { key: "dueDate", label: "Due", render: (r) => fmtDate(r.dueDate) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "employeeName", label: "New joiner", type: "select", optionsFrom: opt.employeeNames, required: true }, { name: "task", label: "Task", required: true }, { name: "owner", label: "Owner", type: "select", options: ["HR", "IT", "Admin", "Manager", "Payroll"], required: true, half: true }, { name: "dueDate", label: "Due date", type: "date", required: true, half: true }, { name: "status", label: "Status", type: "select", options: ["Pending", "In progress", "Done"], required: true, editOnly: true }]}
        defaults={{ status: "Pending" }} filters={[{ name: "status", label: "Status", options: ["Pending", "In progress", "Done"] }, { name: "owner", label: "Owner", options: ["HR", "IT", "Admin", "Manager", "Payroll"] }]}
        transitions={[{ label: "Start", to: "In progress", from: ["Pending"] }, { label: "Mark done", to: "Done", from: ["Pending", "In progress"], tone: "success" }]} />
    </>
  );
}
