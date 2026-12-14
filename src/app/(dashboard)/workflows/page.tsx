"use client";
import {
  Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem, Paper, Stack, Switch, TextField, Tooltip, Typography, Alert,
} from "@mui/material";
import { ArrowDown, Bell, Clock, FlaskConical, GitBranch, Mail, Pencil, Plus, ShieldAlert, ListTodo, Trash2, Zap, CheckCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { DataTable } from "@/components/tables/DataTable";
import { ConfirmDialog } from "@/components/dialogs/ConfirmDialog";
import { EmptyState, LoadingState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { useNotify, useOrgData, useOrgId } from "@/hooks";
import { fmtDate, titleCase } from "@/utils/format";
import type { Workflow, WorkflowAction, WorkflowCondition, WorkflowLog, WorkflowTrigger } from "@/types";
import type { NewRecord } from "@/services/mockApi";

const TRIGGERS: { value: WorkflowTrigger; label: string; fields: string[]; sample: Record<string, string | number> }[] = [
  { value: "leave.created", label: "Leave request created", fields: ["days", "leaveType", "employeeName"], sample: { days: 3, leaveType: "Casual leave", employeeName: "Ananya Rao" } },
  { value: "expense.created", label: "Expense claim submitted", fields: ["amount", "category", "employeeName"], sample: { amount: 14500, category: "Travel", employeeName: "Rahul Verma" } },
  { value: "employee.joined", label: "Employee added", fields: ["department", "employmentType", "status"], sample: { department: "Engineering", employmentType: "Full-time", status: "Probation" } },
  { value: "loan.created", label: "Loan application submitted", fields: ["amount", "policy", "tenureMonths"], sample: { amount: 150000, policy: "Personal loan", tenureMonths: 12 } },
  { value: "ticket.created", label: "Helpdesk ticket raised", fields: ["priority", "category"], sample: { priority: "High", category: "Payroll" } },
  { value: "schedule.daily", label: "Every day at 10:00 (scheduled)", fields: ["status"], sample: { status: "Absent" } },
];
const ACTIONS: { value: WorkflowAction["type"]; label: string; icon: JSX.Element }[] = [
  { value: "notify", label: "Send in-app notification", icon: <Bell size={16} /> },
  { value: "send_email", label: "Send email (simulated)", icon: <Mail size={16} /> },
  { value: "create_task", label: "Create follow-up task", icon: <ListTodo size={16} /> },
  { value: "escalate", label: "Escalate after delay", icon: <ShieldAlert size={16} /> },
  { value: "auto_approve", label: "Auto-approve (log only)", icon: <CheckCheck size={16} /> },
];
const OPS: WorkflowCondition["operator"][] = ["equals", "greater_than", "less_than", "contains"];
const trigLabel = (t: WorkflowTrigger) => TRIGGERS.find((x) => x.value === t)?.label ?? t;

type Draft = NewRecord<Workflow>;
const blank = (): Draft => ({ name: "", description: "", trigger: "leave.created", conditions: [], actions: [{ type: "notify", target: "Reporting manager", message: "", delayHours: 0 }], enabled: true, runs: 0, lastRun: null });

function Node({ icon, title, children, tone }: { icon: JSX.Element; title: string; children: ReactNode; tone: string }) {
  return (
    <Paper sx={{ p: 2, borderLeft: 4, borderLeftColor: tone }}>
      <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1.5, color: tone }}>{icon}<Typography fontWeight={700} color="text.primary">{title}</Typography></Stack>
      {children}
    </Paper>
  );
}
const Arrow = () => <Box sx={{ display: "grid", placeItems: "center", py: 0.5, color: "text.secondary" }}><ArrowDown size={18} /></Box>;

function Builder({ initial, onClose, onSaved }: { initial: Workflow | Draft | null; onClose: () => void; onSaved: () => void }) {
  const notify = useNotify();
  const orgId = useOrgId();
  const [d, setD] = useState<Draft>(() => (initial ? { ...blank(), ...initial } : blank()));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!initial) return null;
  const fields = TRIGGERS.find((t) => t.value === d.trigger)?.fields ?? [];
  const setCond = (i: number, p: Partial<WorkflowCondition>) => setD({ ...d, conditions: d.conditions.map((c, k) => (k === i ? { ...c, ...p } : c)) });
  const setAct = (i: number, p: Partial<WorkflowAction>) => setD({ ...d, actions: d.actions.map((a, k) => (k === i ? { ...a, ...p } : a)) });

  const save = async () => {
    if (!d.name.trim()) return setErr("Give the workflow a name.");
    if (!d.actions.length) return setErr("Add at least one action.");
    if (d.actions.some((a) => !a.target.trim() || !a.message.trim())) return setErr("Every action needs a target and a message.");
    if (d.conditions.some((c) => !c.value.trim())) return setErr("Every condition needs a value.");
    setBusy(true);
    try {
      if ("id" in initial) await api.workflows.update(orgId, initial.id, d); else await api.workflows.create(orgId, d);
      notify.success("Workflow saved"); onSaved(); onClose();
    } catch (e) { notify.error(e); } finally { setBusy(false); }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{"id" in initial ? "Edit workflow" : "New workflow"}</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: "background.default" }}>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6}><TextField label="Workflow name" required value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Description" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></Grid>
        </Grid>
        <Node icon={<Zap size={18} />} title="When this happens" tone="#1557A5">
          <TextField select label="Trigger" value={d.trigger} onChange={(e) => setD({ ...d, trigger: e.target.value as WorkflowTrigger, conditions: [] })}>
            {TRIGGERS.map((t) => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
          </TextField>
        </Node>
        <Arrow />
        <Node icon={<GitBranch size={18} />} title="Only if (all conditions match)" tone="#F59E0B">
          {d.conditions.length === 0 && <Typography color="text.secondary" fontSize={14} sx={{ mb: 1 }}>No conditions — runs every time.</Typography>}
          {d.conditions.map((c, i) => (
            <Stack key={i} direction={{ xs: "column", sm: "row" }} gap={1} sx={{ mb: 1 }}>
              <TextField select label="Field" value={c.field} onChange={(e) => setCond(i, { field: e.target.value })}>{fields.map((f) => <MenuItem key={f} value={f}>{titleCase(f)}</MenuItem>)}</TextField>
              <TextField select label="Operator" value={c.operator} onChange={(e) => setCond(i, { operator: e.target.value as WorkflowCondition["operator"] })}>{OPS.map((o) => <MenuItem key={o} value={o}>{titleCase(o)}</MenuItem>)}</TextField>
              <TextField label="Value" value={c.value} onChange={(e) => setCond(i, { value: e.target.value })} />
              <IconButton aria-label="Remove condition" onClick={() => setD({ ...d, conditions: d.conditions.filter((_, k) => k !== i) })}><Trash2 size={17} /></IconButton>
            </Stack>
          ))}
          <Button size="small" startIcon={<Plus size={15} />} onClick={() => setD({ ...d, conditions: [...d.conditions, { field: fields[0] ?? "status", operator: "equals", value: "" }] })}>Add condition</Button>
        </Node>
        <Arrow />
        <Node icon={<ListTodo size={18} />} title="Then do this" tone="#16A34A">
          {d.actions.map((a, i) => (
            <Paper key={i} variant="outlined" sx={{ p: 1.5, mb: 1.2 }}>
              <Grid container spacing={1.2}>
                <Grid item xs={12} sm={4}><TextField select label="Action" value={a.type} onChange={(e) => setAct(i, { type: e.target.value as WorkflowAction["type"] })}>{ACTIONS.map((x) => <MenuItem key={x.value} value={x.value}>{x.label}</MenuItem>)}</TextField></Grid>
                <Grid item xs={12} sm={4}><TextField label="Target" value={a.target} onChange={(e) => setAct(i, { target: e.target.value })} helperText="Person or role" /></Grid>
                <Grid item xs={9} sm={3}><TextField type="number" label="Delay (hours)" value={a.delayHours} onChange={(e) => setAct(i, { delayHours: Math.max(0, Number(e.target.value)) })} /></Grid>
                <Grid item xs={3} sm={1}><IconButton aria-label="Remove action" disabled={d.actions.length === 1} onClick={() => setD({ ...d, actions: d.actions.filter((_, k) => k !== i) })}><Trash2 size={17} /></IconButton></Grid>
                <Grid item xs={12}><TextField label="Message" value={a.message} onChange={(e) => setAct(i, { message: e.target.value })} /></Grid>
              </Grid>
            </Paper>
          ))}
          <Button size="small" startIcon={<Plus size={15} />} onClick={() => setD({ ...d, actions: [...d.actions, { type: "create_task", target: "", message: "", delayHours: 24 }] })}>Add action</Button>
        </Node>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Stack direction="row" alignItems="center" gap={1} sx={{ mr: "auto" }}><Switch checked={d.enabled} onChange={(e) => setD({ ...d, enabled: e.target.checked })} inputProps={{ "aria-label": "Enabled" }} /><Typography fontSize={14}>Enabled</Typography></Stack>
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save workflow"}</Button>
      </DialogActions>
    </Dialog>
  );
}

function Automations() {
  const notify = useNotify();
  const { data, loading, reload, orgId } = useOrgData((o) => api.workflows.list(o));
  const [edit, setEdit] = useState<Workflow | Draft | null>(null);
  const [del, setDel] = useState<Workflow | null>(null);
  const [test, setTest] = useState<{ wf: Workflow; payload: string } | null>(null);
  if (loading && !data) return <LoadingState />;
  return (
    <>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}><Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setEdit(blank())}>New workflow</Button></Stack>
      {!data?.length ? <EmptyState title="No workflows yet" body="Automate reminders, tasks and escalations." /> : (
        <Grid container spacing={2}>
          {data.map((w) => (
            <Grid item xs={12} lg={6} key={w.id}>
              <Paper sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column" }}>
                <Stack direction="row" justifyContent="space-between" gap={1}>
                  <Box><Typography variant="h6" fontSize={17}>{w.name}</Typography><Typography color="text.secondary" fontSize={14}>{w.description}</Typography></Box>
                  <Switch checked={w.enabled} inputProps={{ "aria-label": `${w.enabled ? "Disable" : "Enable"} ${w.name}` }} onChange={async (e) => { await api.workflows.update(orgId, w.id, { enabled: e.target.checked }); notify.success(e.target.checked ? "Workflow enabled" : "Workflow paused"); reload(); }} />
                </Stack>
                <Stack direction="row" flexWrap="wrap" gap={0.8} alignItems="center" sx={{ my: 2 }}>
                  <Chip size="small" icon={<Zap size={14} />} label={trigLabel(w.trigger)} color="primary" variant="outlined" />
                  {w.conditions.map((c, i) => <Chip key={i} size="small" icon={<GitBranch size={14} />} label={`${titleCase(c.field)} ${c.operator.replace("_", " ")} ${c.value}`} color="warning" variant="outlined" />)}
                  {w.actions.map((a, i) => <Chip key={i} size="small" icon={ACTIONS.find((x) => x.value === a.type)?.icon} label={`${ACTIONS.find((x) => x.value === a.type)?.label.split(" (")[0]} → ${a.target}${a.delayHours ? ` after ${a.delayHours}h` : ""}`} color="success" variant="outlined" />)}
                </Stack>
                <Stack direction="row" alignItems="center" gap={1} sx={{ mt: "auto" }}>
                  <Clock size={15} /><Typography fontSize={13} color="text.secondary">{w.runs} runs · last {w.lastRun ? formatDistanceToNow(new Date(w.lastRun), { addSuffix: true }) : "never"}</Typography>
                  <Box sx={{ flex: 1 }} />
                  <Tooltip title="Test run"><IconButton aria-label="Test run" onClick={() => setTest({ wf: w, payload: JSON.stringify(TRIGGERS.find((t) => t.value === w.trigger)?.sample ?? {}, null, 2) })}><FlaskConical size={17} /></IconButton></Tooltip>
                  <Tooltip title="Edit"><IconButton aria-label="Edit workflow" onClick={() => setEdit(w)}><Pencil size={17} /></IconButton></Tooltip>
                  <Tooltip title="Delete"><IconButton aria-label="Delete workflow" color="error" onClick={() => setDel(w)}><Trash2 size={17} /></IconButton></Tooltip>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
      {edit && <Builder initial={edit} onClose={() => setEdit(null)} onSaved={reload} />}
      <ConfirmDialog open={!!del} danger title="Delete workflow?" body={`“${del?.name ?? ""}” will stop running immediately.`} confirmLabel="Delete" onClose={() => setDel(null)}
        onConfirm={async () => { if (del) { await api.workflows.delete(orgId, del.id); notify.success("Workflow deleted"); reload(); } }} />
      <Dialog open={!!test} onClose={() => setTest(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Test “{test?.wf.name}”</DialogTitle>
        <DialogContent dividers>
          <Typography color="text.secondary" fontSize={14} sx={{ mb: 1.5 }}>Edit the sample event, then run. Actions really execute in this demo (notifications, tasks and logs are created).</Typography>
          <TextField multiline minRows={6} label="Event payload (JSON)" value={test?.payload ?? ""} onChange={(e) => test && setTest({ ...test, payload: e.target.value })} InputProps={{ sx: { fontFamily: "monospace", fontSize: 13 } }} />
        </DialogContent>
        <DialogActions><Button onClick={() => setTest(null)}>Cancel</Button><Button variant="contained" startIcon={<FlaskConical size={16} />} onClick={async () => {
          if (!test) return;
          let payload: Record<string, unknown>;
          try { payload = JSON.parse(test.payload) as Record<string, unknown>; } catch { notify.error("The payload isn’t valid JSON."); return; }
          try { const r = await api.workflows.run(orgId, test.wf.id, payload); notify[r.result === "Success" ? "success" : "info"](`${r.result}: ${r.detail}`); setTest(null); reload(); notify.refreshAll(); } catch (e) { notify.error(e); }
        }}>Run test</Button></DialogActions>
      </Dialog>
    </>
  );
}

export default function WorkflowsPage() {
  return (
    <>
      <PageHeader title="Workflow automation" subtitle="Triggers, conditions and actions that send reminders, create follow-ups and escalate when things stall." />
      <Tabbed tabs={[
        { label: "Automations", content: <Automations /> },
        { label: "Follow-up tasks", content: <ResourceTable entity="Follow-up" api={api.followUps} exportName="follow-ups" initialSort={{ by: "dueDate", dir: "asc" }}
            columns={[{ key: "title", label: "Task" }, { key: "assignee", label: "Assignee" }, { key: "source", label: "Created by", hideOnMobile: true }, { key: "dueDate", label: "Due", render: (r) => fmtDate(r.dueDate) }, { key: "priority", label: "Priority", render: (r) => <StatusChip value={r.priority} /> }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
            fields={[{ name: "title", label: "Task", required: true }, { name: "assignee", label: "Assignee", required: true, half: true }, { name: "dueDate", label: "Due date", type: "date", required: true, half: true }, { name: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High"], required: true }]}
            defaults={{ status: "Open", source: "Manual" }} filters={[{ name: "status", label: "Status", options: ["Open", "Done", "Escalated"] }, { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] }]}
            transitions={[{ label: "Mark done", to: "Done", from: ["Open", "Escalated"], tone: "success" }, { label: "Escalate", to: "Escalated", from: ["Open"], extraPatch: () => ({ priority: "High" }) }, { label: "Reopen", to: "Open", from: ["Done"] }]} /> },
        { label: "Execution log", content: <DataTable<WorkflowLog> fetcher={(o, q) => api.workflowLogs.getAll(o, q)} initialSort={{ by: "createdAt", dir: "desc" }} searchPlaceholder="Search workflow or detail"
            filters={[{ name: "result", label: "Result", options: ["Success", "Skipped", "Failed"] }]} emptyTitle="No runs logged yet"
            columns={[{ key: "createdAt", label: "When", render: (r) => formatDistanceToNow(new Date(r.createdAt), { addSuffix: true }) }, { key: "workflowName", label: "Workflow" }, { key: "trigger", label: "Trigger", render: (r) => trigLabel(r.trigger), hideOnMobile: true }, { key: "result", label: "Result", render: (r) => <StatusChip value={r.result} /> }, { key: "detail", label: "Detail" }]} /> },
      ]} />
    </>
  );
}
