"use client";
import { IconButton, Tooltip } from "@mui/material";
import { BadgeCheck } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { api } from "@/services/apiClient";
import { opt, splitEmp } from "@/features/common/options";
import { fmtDate, inr, todayISO } from "@/utils/format";
import { useNotify, useOrgId } from "@/hooks";
import type { Promotion } from "@/types";

export default function PromotionsPage() {
  const orgId = useOrgId();
  const notify = useNotify();
  const apply = async (p: Promotion, reload: () => void) => {
    try {
      const emp = (await api.employees.list(orgId)).find((e) => e.code === p.employeeCode);
      if (!emp) throw new Error("Employee not found in this organization.");
      await api.employees.update(orgId, emp.id, { designation: p.toDesignation, ctc: p.newCtc });
      await api.ctcRecords.create(orgId, { employeeCode: p.employeeCode, employeeName: p.employeeName, structure: p.newCtc > 1800000 ? "Leadership" : "Standard", annualCtc: p.newCtc, effectiveFrom: p.effectiveFrom || todayISO(), revisionReason: "Promotion" });
      await api.promotions.update(orgId, p.id, { status: "Applied" });
      notify.success(`${p.employeeName} is now ${p.toDesignation}. CTC record added.`);
      reload();
    } catch (e) { notify.error(e); }
  };
  return (
    <>
      <PageHeader title="Promotions & increments" subtitle="Propose, approve and apply promotions. Applying updates the employee’s designation, CTC and compensation history." />
      <ResourceTable<Promotion> entity="Promotion" api={api.promotions} exportName="promotions"
        columns={[{ key: "employeeName", label: "Employee", render: (r) => <Person name={r.employeeName} sub={r.employeeCode} /> }, { key: "fromDesignation", label: "From", hideOnMobile: true }, { key: "toDesignation", label: "To" }, { key: "incrementPct", label: "Increment", align: "right", render: (r) => `${r.incrementPct}%` }, { key: "newCtc", label: "New CTC", align: "right", render: (r) => inr(r.newCtc, { compact: true }) }, { key: "effectiveFrom", label: "Effective", render: (r) => fmtDate(r.effectiveFrom) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "employee", label: "Employee", type: "select", optionsFrom: opt.employees, required: true }, { name: "toDesignation", label: "New designation", type: "select", optionsFrom: opt.designations, required: true, half: true }, { name: "incrementPct", label: "Increment (%)", type: "number", required: true, min: 0, max: 100, half: true }, { name: "effectiveFrom", label: "Effective from", type: "date", required: true }]}
        toPayload={async (v, ex) => {
          const who = v.employee ? splitEmp(v) : { employeeCode: ex?.employeeCode ?? "", employeeName: ex?.employeeName ?? "" };
          const emp = (await api.employees.list(orgId)).find((e) => e.code === who.employeeCode);
          if (!emp) throw new Error("Select an employee from this organization.");
          const pct = Number(v.incrementPct);
          return { ...who, fromDesignation: emp.designation, toDesignation: v.toDesignation, currentCtc: emp.ctc, incrementPct: pct, newCtc: Math.round(emp.ctc * (1 + pct / 100)), effectiveFrom: v.effectiveFrom };
        }}
        defaults={{ status: "Proposed" }}
        filters={[{ name: "status", label: "Status", options: ["Proposed", "Approved", "Rejected", "Applied"] }]}
        transitions={[{ label: "Approve", to: "Approved", from: ["Proposed"], tone: "success" }, { label: "Reject", to: "Rejected", from: ["Proposed"], tone: "error", confirm: true }]}
        extraRowActions={(r, reload) => r.status === "Approved" ? <Tooltip title="Apply to employee record"><IconButton size="small" color="primary" aria-label="Apply promotion" onClick={() => apply(r, reload)}><BadgeCheck size={18} /></IconButton></Tooltip> : null}
      />
    </>
  );
}
