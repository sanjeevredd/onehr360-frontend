"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Grid, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingState, ErrorState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { useNotify, useOrgData } from "@/hooks";

const schema = z.object({
  legalName: z.string().trim().min(2, "Enter the legal name"), displayName: z.string().trim().min(2, "Enter a display name"), address: z.string().trim().min(3, "Enter the registered address"),
  timezone: z.string(), currency: z.string(), weekStart: z.string(), leaveYearStart: z.string(),
  payrollCutoffDay: z.coerce.number().int().min(1, "Between 1 and 28").max(28, "Between 1 and 28"),
  probationMonths: z.coerce.number().int().min(0).max(12, "At most 12 months"), noticeDays: z.coerce.number().int().min(0).max(180, "At most 180 days"),
});
type Values = z.infer<typeof schema>;
const SELECTS: Record<string, string[]> = { timezone: ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London"], currency: ["INR", "USD", "AED", "SGD"], weekStart: ["Monday", "Sunday"], leaveYearStart: ["January", "April"] };
const LABELS: Record<keyof Values, string> = { legalName: "Legal name", displayName: "Display name", address: "Registered address", timezone: "Time zone", currency: "Currency", weekStart: "Week starts on", leaveYearStart: "Leave year starts", payrollCutoffDay: "Payroll cut-off day", probationMonths: "Probation (months)", noticeDays: "Notice period (days)" };

export default function SettingsPage() {
  const notify = useNotify();
  const { data, loading, error, reload, orgId } = useOrgData((o) => api.settings.get(o));
  const { control, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm<Values>({ resolver: zodResolver(schema) });
  useEffect(() => { if (data) reset(data); }, [data, reset]);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return <LoadingState rows={8} />;
  const field = (name: keyof Values, half = true) => (
    <Grid item xs={12} sm={half ? 6 : 12} key={name}>
      <Controller name={name} control={control} render={({ field: f }) => (
        <TextField {...f} value={f.value ?? ""} label={LABELS[name]} select={!!SELECTS[name]} type={["payrollCutoffDay", "probationMonths", "noticeDays"].includes(name) ? "number" : "text"} error={!!errors[name]} helperText={errors[name]?.message}>
          {SELECTS[name]?.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
        </TextField>
      )} />
    </Grid>
  );
  return (
    <>
      <PageHeader title="Company settings" subtitle="Legal details and HR policy defaults for this organization." />
      <form noValidate onSubmit={handleSubmit(async (v) => { try { await api.settings.update(orgId, v); notify.success("Settings saved"); reload(); } catch (e) { notify.error(e); } })}>
        <Paper sx={{ p: 3, mb: 2 }}>
          <Typography fontWeight={700} sx={{ mb: 2 }}>Company</Typography>
          <Grid container spacing={2}>{field("legalName")}{field("displayName")}{field("address", false)}{field("timezone")}{field("currency")}</Grid>
        </Paper>
        <Paper sx={{ p: 3, mb: 2 }}>
          <Typography fontWeight={700} sx={{ mb: 2 }}>HR policy defaults</Typography>
          <Grid container spacing={2}>{field("weekStart")}{field("leaveYearStart")}{field("payrollCutoffDay")}{field("probationMonths")}{field("noticeDays")}</Grid>
        </Paper>
        <Stack direction="row" gap={1} alignItems="center">
          <Button type="submit" variant="contained" disabled={isSubmitting || !isDirty}>{isSubmitting ? "Saving…" : "Save settings"}</Button>
          <Button onClick={() => data && reset(data)} disabled={!isDirty}>Discard changes</Button>
        </Stack>
        <Alert severity="info" sx={{ mt: 3 }}>Branches, departments, designations and financial years are managed under <b>Organization</b>.</Alert>
      </form>
    </>
  );
}
