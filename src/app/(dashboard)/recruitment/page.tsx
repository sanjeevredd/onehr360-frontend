"use client";
import { Grid, Paper, Typography } from "@mui/material";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { PATTERNS } from "@/components/forms/fields";
import { api } from "@/services/apiClient";
import { opt } from "@/features/common/options";
import { fmtDate, inr, todayISO } from "@/utils/format";
import { BRANCHES, DEPARTMENTS } from "@/config/app";
import { useOrgData } from "@/hooks";

const STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected"] as const;

function Pipeline() {
  const { data } = useOrgData((o) => api.candidates.list(o));
  return (
    <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
      {STAGES.map((s) => (
        <Grid item xs={6} sm={4} md={2} key={s}>
          <Paper sx={{ p: 1.8, textAlign: "center" }}><Typography fontSize={26} fontWeight={800}>{data?.filter((c) => c.stage === s).length ?? "–"}</Typography><Typography fontSize={13} color="text.secondary" fontWeight={600}>{s}</Typography></Paper>
        </Grid>
      ))}
    </Grid>
  );
}

export default function RecruitmentPage() {
  return (
    <>
      <PageHeader title="Recruitment" subtitle="Open roles and the candidate pipeline from application to hire." />
      <Tabbed tabs={[
        { label: "Candidates", content: <>
          <Pipeline />
          <ResourceTable entity="Candidate" api={api.candidates} exportName="candidates" initialSort={{ by: "appliedOn", dir: "desc" }}
            columns={[{ key: "name", label: "Candidate", render: (r) => <Person name={r.name} sub={r.email} /> }, { key: "position", label: "Position" }, { key: "source", label: "Source", hideOnMobile: true }, { key: "experience", label: "Exp (yrs)", align: "right" }, { key: "expectedCtc", label: "Expected CTC", align: "right", render: (r) => inr(r.expectedCtc, { compact: true }) }, { key: "stage", label: "Stage", render: (r) => <StatusChip value={r.stage} /> }]}
            fields={[{ name: "name", label: "Full name", required: true }, { name: "email", label: "Email", type: "email", required: true, half: true }, { name: "phone", label: "Mobile", required: true, half: true, pattern: PATTERNS.phone }, { name: "position", label: "Position", type: "select", optionsFrom: opt.jobs, required: true, half: true }, { name: "source", label: "Source", type: "select", options: ["LinkedIn", "Referral", "Naukri", "Careers page", "Agency"], required: true, half: true }, { name: "experience", label: "Experience (years)", type: "number", required: true, min: 0, half: true }, { name: "expectedCtc", label: "Expected CTC (₹)", type: "number", required: true, min: 0, half: true }, { name: "stage", label: "Stage", type: "select", options: [...STAGES], required: true, editOnly: true }]}
            defaults={{ stage: "Applied", appliedOn: todayISO() }}
            filters={[{ name: "stage", label: "Stage", options: [...STAGES] }]}
            transitions={[
              { label: "Move to screening", to: "Screening", field: "stage", from: ["Applied"] }, { label: "Schedule interview", to: "Interview", field: "stage", from: ["Screening"] },
              { label: "Make offer", to: "Offer", field: "stage", from: ["Interview"] }, { label: "Mark hired", to: "Hired", field: "stage", from: ["Offer"], tone: "success" },
              { label: "Reject", to: "Rejected", field: "stage", from: ["Applied", "Screening", "Interview", "Offer"], tone: "error", confirm: true },
            ]} />
        </> },
        { label: "Job openings", content: <ResourceTable entity="Job opening" api={api.jobOpenings} exportName="job-openings"
            columns={[{ key: "title", label: "Role" }, { key: "department", label: "Department" }, { key: "location", label: "Location", hideOnMobile: true }, { key: "openings", label: "Openings", align: "right" }, { key: "experience", label: "Experience" }, { key: "postedOn", label: "Posted", render: (r) => fmtDate(r.postedOn) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "title", label: "Role title", required: true }, { name: "department", label: "Department", type: "select", options: DEPARTMENTS, required: true, half: true }, { name: "location", label: "Location", type: "select", options: BRANCHES, required: true, half: true }, { name: "openings", label: "Openings", type: "number", required: true, min: 1, half: true }, { name: "experience", label: "Experience", required: true, half: true, helper: "For example 2-5 yrs" }, { name: "status", label: "Status", type: "select", options: ["Open", "On hold", "Closed"], required: true, editOnly: true }]}
            defaults={{ status: "Open", postedOn: todayISO() }} filters={[{ name: "status", label: "Status", options: ["Open", "On hold", "Closed"] }]}
            transitions={[{ label: "Put on hold", to: "On hold", from: ["Open"] }, { label: "Reopen", to: "Open", from: ["On hold", "Closed"] }, { label: "Close role", to: "Closed", from: ["Open", "On hold"], confirm: true }]} /> },
      ]} />
    </>
  );
}
