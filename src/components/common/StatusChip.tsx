import { Chip } from "@mui/material";

const GOOD = ["Active", "Approved", "Present", "Done", "Completed", "Published", "Hired", "Resolved", "Settled", "Reimbursed", "Success", "Open", "On track", "Applied", "Paid", "Calibrated", "Available", "Locked", "Closed (paid)"];
const WARN = ["Pending", "Probation", "Late", "In progress", "Submitted", "Screening", "Interview", "Offer", "Processed", "Proposed", "On hold", "Self review", "Manager review", "Clearance", "F&F pending", "At risk", "Scheduled", "Ongoing", "Half day", "In repair", "Draft", "Upcoming", "Initiated", "Medium"];
const BAD = ["Rejected", "Absent", "Exited", "Notice", "Cancelled", "Escalated", "Failed", "Suspended", "Inactive", "Retired", "High"];

export function StatusChip({ value }: { value: string | boolean }) {
  const v = typeof value === "boolean" ? (value ? "Enabled" : "Disabled") : value;
  const color = v === "Enabled" ? "success" : v === "Disabled" ? "default" : BAD.includes(v) ? "error" : WARN.includes(v) ? "warning" : GOOD.includes(v) ? "success" : v === "WFH" || v === "Assigned" || v === "Approved " ? "info" : "default";
  return <Chip size="small" label={v} color={color as "success" | "warning" | "error" | "info" | "default"} variant="outlined" sx={{ bgcolor: (t) => (color === "default" ? undefined : `${t.palette[color as "success"].main}14`), borderColor: "transparent" }} />;
}
