"use client";
import { IconButton, LinearProgress, Stack, Tooltip, Typography } from "@mui/material";
import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { api } from "@/services/apiClient";
import { fmtDate } from "@/utils/format";
import { useNotify, useOrgId } from "@/hooks";
import type { Training } from "@/types";

export default function TrainingPage() {
  const orgId = useOrgId();
  const notify = useNotify();
  return (
    <>
      <PageHeader title="Training & learning" subtitle="Schedule programs, track seats and enrol employees." />
      <ResourceTable<Training> entity="Training" api={api.trainings} exportName="trainings" initialSort={{ by: "startDate", dir: "asc" }}
        columns={[{ key: "title", label: "Program" }, { key: "trainer", label: "Trainer", hideOnMobile: true }, { key: "mode", label: "Mode" }, { key: "startDate", label: "Starts", render: (r) => fmtDate(r.startDate) }, { key: "durationHours", label: "Hours", align: "right" }, { key: "enrolled", label: "Seats filled", render: (r) => <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 130 }}><LinearProgress variant="determinate" value={(r.enrolled / r.seats) * 100} sx={{ flex: 1, height: 7, borderRadius: 4 }} /><Typography fontSize={12.5}>{r.enrolled}/{r.seats}</Typography></Stack> }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "title", label: "Program title", required: true }, { name: "trainer", label: "Trainer", required: true, half: true }, { name: "mode", label: "Mode", type: "select", options: ["Online", "Classroom"], required: true, half: true }, { name: "startDate", label: "Start date", type: "date", required: true, half: true }, { name: "durationHours", label: "Duration (hours)", type: "number", required: true, min: 1, half: true }, { name: "seats", label: "Seats", type: "number", required: true, min: 1, half: true }]}
        toPayload={(v, ex) => ({ ...v, enrolled: Math.min(ex?.enrolled ?? 0, Number(v.seats)) })}
        defaults={{ status: "Scheduled" }} filters={[{ name: "status", label: "Status", options: ["Scheduled", "Ongoing", "Completed"] }, { name: "mode", label: "Mode", options: ["Online", "Classroom"] }]}
        transitions={[{ label: "Start program", to: "Ongoing", from: ["Scheduled"] }, { label: "Mark completed", to: "Completed", from: ["Ongoing"], tone: "success" }]}
        extraRowActions={(r, reload) => r.status !== "Completed" ? (
          <Tooltip title={r.enrolled >= r.seats ? "No seats left" : "Enrol one employee"}><span>
            <IconButton size="small" disabled={r.enrolled >= r.seats} aria-label="Enrol employee" onClick={async () => { try { await api.trainings.update(orgId, r.id, { enrolled: r.enrolled + 1 }); notify.success("Enrolled"); reload(); } catch (e) { notify.error(e); } }}><UserPlus size={17} /></IconButton>
          </span></Tooltip>) : null} />
    </>
  );
}
