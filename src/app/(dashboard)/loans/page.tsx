"use client";
import { IconButton, Tooltip } from "@mui/material";
import { CalendarRange } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { calcEmi } from "@/features/loans/calc";
import { LoanCalculator, ScheduleDialog } from "@/features/loans/components";
import { fmtDate, inr, todayISO } from "@/utils/format";
import { useNotify, useOrgId } from "@/hooks";
import type { LoanApplication } from "@/types";

export default function LoansPage() {
  const orgId = useOrgId();
  const notify = useNotify();
  const [sched, setSched] = useState<LoanApplication | null>(null);
  return (
    <>
      <PageHeader title="Loans & salary advances" subtitle="Policies, eligibility checks, approvals and EMI schedules. Active loans are deducted automatically when payroll is processed." />
      <Tabbed tabs={[
        { label: "Applications", content: <ResourceTable<LoanApplication> entity="Loan application" api={api.loanApplications} exportName="loan-applications" initialSort={{ by: "appliedOn", dir: "desc" }}
            columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "policy", label: "Policy" }, { key: "amount", label: "Amount", align: "right", render: (r) => inr(r.amount) }, { key: "tenureMonths", label: "Tenure", align: "right", render: (r) => `${r.tenureMonths} mo` }, { key: "emi", label: "EMI", align: "right", render: (r) => inr(r.emi) }, { key: "paidInstallments", label: "Repaid", align: "right", render: (r) => `${r.paidInstallments}/${r.tenureMonths}`, hideOnMobile: true }, { key: "appliedOn", label: "Applied", render: (r) => fmtDate(r.appliedOn), hideOnMobile: true }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "policy", label: "Policy", type: "select", optionsFrom: opt.loanPolicies, required: true }, { name: "amount", label: "Amount (₹)", type: "number", required: true, min: 1000, half: true }, { name: "tenureMonths", label: "Tenure (months)", type: "number", required: true, min: 1, max: 60, half: true }, { name: "purpose", label: "Purpose", type: "select", options: ["Medical", "Home repair", "Education", "Wedding", "Relocation", "Other"], required: true }]}
            toPayload={async (v, ex) => {
              const policy = (await api.loanPolicies.list(orgId)).find((p) => p.name === v.policy);
              if (!policy) throw new Error("Choose an active loan policy.");
              const amount = Number(v.amount), tenure = Number(v.tenureMonths);
              if (tenure > policy.maxTenureMonths) throw new Error(`${policy.name} allows up to ${policy.maxTenureMonths} months.`);
              return { ...(v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode, employeeName: ex?.employeeName }), policy: policy.name, amount, tenureMonths: tenure, interestRate: policy.interestRate, emi: Math.round(calcEmi(amount, policy.interestRate, tenure)), purpose: v.purpose, appliedOn: ex?.appliedOn ?? todayISO() };
            }}
            defaults={{ status: "Pending", paidInstallments: 0 }}
            filters={[{ name: "status", label: "Status", options: ["Pending", "Approved", "Rejected", "Active", "Closed"] }]}
            transitions={[{ label: "Approve", to: "Approved", from: ["Pending"], tone: "success" }, { label: "Reject", to: "Rejected", from: ["Pending"], tone: "error", confirm: true }, { label: "Disburse & start EMIs", to: "Active", from: ["Approved"], confirm: true }, { label: "Close loan", to: "Closed", from: ["Active"], confirm: true }]}
            afterChange={notify.refreshAll}
            extraRowActions={(r) => <Tooltip title="Repayment schedule"><IconButton size="small" aria-label="View repayment schedule" onClick={() => setSched(r)}><CalendarRange size={17} /></IconButton></Tooltip>} /> },
        { label: "Eligibility & EMI calculator", content: <LoanCalculator /> },
        { label: "Policies", content: <ResourceTable entity="Loan policy" api={api.loanPolicies}
            columns={[{ key: "name", label: "Policy" }, { key: "maxMultipleOfSalary", label: "Max (× monthly pay)", align: "right" }, { key: "maxTenureMonths", label: "Max tenure", align: "right", render: (r) => `${r.maxTenureMonths} mo` }, { key: "interestRate", label: "Interest", align: "right", render: (r) => `${r.interestRate}%` }, { key: "minServiceMonths", label: "Min service", align: "right", render: (r) => `${r.minServiceMonths} mo` }, { key: "maxEmiPctOfNet", label: "EMI cap", align: "right", render: (r) => `${r.maxEmiPctOfNet}% of net` }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "name", label: "Policy name", required: true }, { name: "maxMultipleOfSalary", label: "Max amount (× monthly salary)", type: "number", required: true, min: 0.5, max: 24, half: true }, { name: "maxTenureMonths", label: "Max tenure (months)", type: "number", required: true, min: 1, max: 84, half: true }, { name: "interestRate", label: "Interest rate (% p.a.)", type: "number", required: true, min: 0, max: 30, half: true }, { name: "minServiceMonths", label: "Minimum service (months)", type: "number", required: true, min: 0, half: true }, { name: "maxEmiPctOfNet", label: "EMI cap (% of net pay)", type: "number", required: true, min: 5, max: 80, half: true }, { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"], required: true, half: true }]}
            transitions={[{ label: "Deactivate", to: "Inactive", from: ["Active"] }, { label: "Activate", to: "Active", from: ["Inactive"], tone: "success" }]} /> },
      ]} />
      <ScheduleDialog loan={sched} onClose={() => setSched(null)} />
    </>
  );
}
