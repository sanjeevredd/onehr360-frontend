"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { api } from "@/services/apiClient";
import { opt } from "@/features/common/options";
import { fmtDate, inr } from "@/utils/format";
import { DEPARTMENTS } from "@/config/app";

export default function OrganizationPage() {
  return (
    <>
      <PageHeader title="Organization" subtitle="Branches, departments, designations and financial years for this company." />
      <Tabbed tabs={[
        { label: "Branches", content: <ResourceTable entity="Branch" api={api.branches} exportName="branches"
            columns={[{ key: "name", label: "Branch" }, { key: "city", label: "City" }, { key: "state", label: "State", hideOnMobile: true }, { key: "headCount", label: "Head count", align: "right" }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "name", label: "Branch name", required: true }, { name: "city", label: "City", required: true, half: true }, { name: "state", label: "State", required: true, half: true }, { name: "address", label: "Address", type: "textarea" }, { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"], required: true, editOnly: true }]}
            defaults={{ headCount: 0, status: "Active" }} filters={[{ name: "status", label: "Status", options: ["Active", "Inactive"] }]} transitions={[{ label: "Deactivate", to: "Inactive" }, { label: "Activate", to: "Active" }]} /> },
        { label: "Departments", content: <ResourceTable entity="Department" api={api.departments} exportName="departments"
            columns={[{ key: "name", label: "Department" }, { key: "head", label: "Head" }, { key: "costCenter", label: "Cost center" }, { key: "headCount", label: "Head count", align: "right" }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "name", label: "Department name", required: true }, { name: "head", label: "Department head", type: "select", optionsFrom: opt.employeeNames, required: true }, { name: "costCenter", label: "Cost center", required: true, half: true }, { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"], required: true, half: true }]}
            defaults={{ headCount: 0 }} /> },
        { label: "Designations", content: <ResourceTable entity="Designation" api={api.designations} exportName="designations"
            columns={[{ key: "title", label: "Designation" }, { key: "grade", label: "Grade" }, { key: "department", label: "Department" }, { key: "minCtc", label: "CTC band", render: (r) => `${inr(r.minCtc, { compact: true })} – ${inr(r.maxCtc, { compact: true })}` }]}
            fields={[{ name: "title", label: "Title", required: true }, { name: "grade", label: "Grade", required: true, half: true }, { name: "department", label: "Department", type: "select", options: DEPARTMENTS, required: true, half: true }, { name: "minCtc", label: "Minimum CTC (₹)", type: "number", required: true, min: 0, half: true }, { name: "maxCtc", label: "Maximum CTC (₹)", type: "number", required: true, min: 0, half: true }]}
            filters={[{ name: "department", label: "Department", options: DEPARTMENTS }]} /> },
        { label: "Financial years", content: <ResourceTable entity="Financial year" api={api.financialYears}
            columns={[{ key: "label", label: "Financial year" }, { key: "startDate", label: "Starts", render: (r) => fmtDate(r.startDate) }, { key: "endDate", label: "Ends", render: (r) => fmtDate(r.endDate) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "label", label: "Label", required: true, helper: "For example FY 2027-28" }, { name: "startDate", label: "Start date", type: "date", required: true, half: true }, { name: "endDate", label: "End date", type: "date", required: true, half: true }, { name: "status", label: "Status", type: "select", options: ["Upcoming", "Open", "Closed"], required: true }]}
            transitions={[{ label: "Open year", to: "Open", from: ["Upcoming"] }, { label: "Close year", to: "Closed", from: ["Open"], confirm: true }]} /> },
      ]} />
    </>
  );
}
