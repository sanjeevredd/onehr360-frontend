"use client";
import { Alert, Button, Grid, LinearProgress, Paper, Rating, Stack, Typography, Slider } from "@mui/material";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState, EmptyState } from "@/components/common/States";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { api } from "@/services/apiClient";
import { useNotify } from "@/hooks";
import { fmtDate } from "@/utils/format";
import { useState } from "react";

export default function MyPerformancePage() {
  const notify = useNotify();
  const [rating, setRating] = useState<number | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const { data, loading, reload, orgId } = useMe(async (o, code) => {
    const [apr, goals, emps] = await Promise.all([api.appraisals.list(o), api.goals.list(o), api.employees.list(o)]);
    const me = emps.find((e) => e.code === code);
    const name = me ? `${me.firstName} ${me.lastName}` : "";
    return { appraisals: apr.filter((a) => a.employeeCode === code), goals: goals.filter((g) => g.employeeName === name) };
  });
  if (loading && !data) return <LoadingState rows={6} />;
  const me = data?.me, x = data?.extra;
  const current = x?.appraisals[0];
  return (
    <>
      <PageHeader title="My performance" subtitle="Submit your self review and keep your goals up to date." />
      <EssNav />
      {!me || !x ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <Grid container spacing={2}>
          <Grid item xs={12} md={5}>
            <Paper sx={{ p: 3 }}>
              <Typography fontWeight={700}>Appraisal {current?.cycle ?? ""}</Typography>
              {!current ? <Typography color="text.secondary" sx={{ mt: 1 }}>No appraisal open for you right now.</Typography> : (
                <>
                  <Stack direction="row" gap={1} alignItems="center" sx={{ my: 1 }}><StatusChip value={current.status} /></Stack>
                  <Typography fontSize={14} color="text.secondary">Self rating</Typography>
                  <Rating value={rating ?? current.selfRating} onChange={(_, v) => setRating(v)} readOnly={current.status !== "Self review"} size="large" />
                  <Typography fontSize={14} color="text.secondary" sx={{ mt: 1 }}>Manager rating: {current.managerRating || "pending"} · Final: {current.status === "Calibrated" || current.status === "Closed" ? current.finalRating : "pending"}</Typography>
                  {current.status === "Self review" && <Button variant="contained" sx={{ mt: 2 }} disabled={!rating} onClick={async () => { await api.appraisals.update(orgId, current.id, { selfRating: rating ?? current.selfRating, status: "Manager review" }); notify.success("Self review submitted to your manager"); setRating(null); reload(); }}>Submit self review</Button>}
                </>
              )}
            </Paper>
          </Grid>
          <Grid item xs={12} md={7}>
            <Paper sx={{ p: 3 }}>
              <Typography fontWeight={700} sx={{ mb: 2 }}>My goals</Typography>
              {x.goals.length === 0 ? <EmptyState title="No goals assigned" /> : x.goals.map((g) => {
                const val = progress[g.id] ?? g.progress;
                return (
                  <Paper key={g.id} variant="outlined" sx={{ p: 2, mb: 1.5 }}>
                    <Stack direction="row" justifyContent="space-between" gap={1}><Typography fontWeight={600}>{g.title}</Typography><StatusChip value={g.status} /></Stack>
                    <Typography fontSize={13} color="text.secondary">Weight {g.weight}% · due {fmtDate(g.dueDate)}</Typography>
                    <Stack direction="row" alignItems="center" gap={2} sx={{ mt: 1 }}>
                      <Slider value={val} onChange={(_, v) => setProgress({ ...progress, [g.id]: v as number })} aria-label={`Progress for ${g.title}`} valueLabelDisplay="auto" sx={{ flex: 1 }} disabled={g.status === "Completed"} />
                      <Button size="small" variant="outlined" disabled={val === g.progress} onClick={async () => { await api.goals.update(orgId, g.id, { progress: val, status: val >= 100 ? "Completed" : g.status }); notify.success("Progress updated"); reload(); }}>Save</Button>
                    </Stack>
                    <LinearProgress variant="determinate" value={g.progress} sx={{ height: 5, borderRadius: 3, mt: 0.5 }} />
                  </Paper>
                );
              })}
            </Paper>
          </Grid>
        </Grid>
      )}
    </>
  );
}
