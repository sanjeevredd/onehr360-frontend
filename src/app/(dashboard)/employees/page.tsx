"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@mui/material";
import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { fmtDate, inr } from "@/utils/format";
import { DEPARTMENTS } from "@/config/app";
import { employeeFields } from "@/features/employees/fields";
import Link from "next/link";
import type { Employee } from "@/types";


function EmployeesInner() {
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  return (
    <>
      <PageHeader title="Employees" subtitle="Everyone in this organization. Select a row to open the full profile."
        actions={<Button component={Link} href="/onboarding" variant="outlined" startIcon={<UserPlus size={16} />}>Onboarding tasks</Button>} />
      <ResourceTable<Employee> entity="Employee" api={api.employees} exportName="employees" initialSearch={q} searchPlaceholder="Search name, code, email or role"
        initialSort={{ by: "code", dir: "asc" }}
        onRowClick={(r) => router.push(`/employees/${r.id}`)}
        columns={[
          { key: "firstName", label: "Employee", render: (r) => <Person name={`${r.firstName} ${r.lastName}`} sub={`${r.code} · ${r.email}`} /> },
          { key: "department", label: "Department" },
          { key: "designation", label: "Designation", hideOnMobile: true },
          { key: "joiningDate", label: "Joined", render: (r) => fmtDate(r.joiningDate), hideOnMobile: true },
          { key: "ctc", label: "CTC", align: "right", render: (r) => inr(r.ctc, { compact: true }) },
          { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> },
        ]}
        fields={employeeFields}
        defaults={{ status: "Probation", bankAccount: "", managerCode: "" }}
        toPayload={(v) => ({ ...v, pan: String(v.pan).toUpperCase() })}
        filters={[{ name: "department", label: "Department", options: DEPARTMENTS }, { name: "status", label: "Status", options: ["Active", "Probation", "Notice", "Exited"] }, { name: "employmentType", label: "Type", options: ["Full-time", "Contract", "Intern"] }]}
        transitions={[{ label: "Confirm employment", to: "Active", from: ["Probation"] }, { label: "Mark on notice", to: "Notice", from: ["Active", "Probation"] }, { label: "Mark exited", to: "Exited", from: ["Notice"], confirm: true, tone: "error" }]}
      />
    </>
  );
}
export default function EmployeesPage() { return <Suspense fallback={null}><EmployeesInner /></Suspense>; }
