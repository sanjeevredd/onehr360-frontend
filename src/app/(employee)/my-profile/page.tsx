"use client";
import { Alert, Avatar, Box, Button, Grid, Paper, Stack, Typography } from "@mui/material";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState } from "@/components/common/States";
import { FormDialog } from "@/components/forms/FormDialog";
import { PATTERNS } from "@/components/forms/fields";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { api } from "@/services/apiClient";
import { useNotify } from "@/hooks";
import { fmtDate, inr, initials } from "@/utils/format";

export default function MyProfilePage() {
  const notify = useNotify();
  const [edit, setEdit] = useState(false);
  const { data, loading, reload, orgId } = useMe(async (o, code) => ({ assets: (await api.assets.list(o)).filter((a) => a.status === "Assigned"), code }));
  if (loading && !data) return <LoadingState rows={8} />;
  const me = data?.me;
  return (
    <>
      <PageHeader title="My profile" subtitle="Your details as HR sees them. You can update your contact details." />
      <EssNav />
      {!me ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, textAlign: "center" }}>
              <Avatar sx={{ width: 84, height: 84, mx: "auto", mb: 1.5, fontSize: 30, fontWeight: 800, bgcolor: "primary.main" }}>{initials(`${me.firstName} ${me.lastName}`)}</Avatar>
              <Typography variant="h6">{me.firstName} {me.lastName}</Typography>
              <Typography color="text.secondary">{me.designation}</Typography>
              <Box sx={{ my: 1.5 }}><StatusChip value={me.status} /></Box>
              <Button variant="outlined" startIcon={<Pencil size={16} />} onClick={() => setEdit(true)}>Update contact details</Button>
            </Paper>
          </Grid>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, mb: 2 }}>
              <Grid container spacing={2}>
                {[["Employee code", me.code], ["Department", me.department], ["Branch", me.branch], ["Manager", me.managerCode], ["Joined", fmtDate(me.joiningDate)], ["Employment type", me.employmentType], ["Work email", me.email], ["Mobile", me.phone], ["City", me.city], ["PAN", me.pan], ["Bank account", me.bankAccount], ["Annual CTC", inr(me.ctc)]].map(([k, v]) => (
                  <Grid item xs={12} sm={6} key={k}><Typography fontSize={12.5} color="text.secondary" fontWeight={600}>{k}</Typography><Typography fontWeight={600}>{v || "—"}</Typography></Grid>
                ))}
              </Grid>
            </Paper>
            <Paper sx={{ p: 3 }}>
              <Typography fontWeight={700} sx={{ mb: 1 }}>Assets with you</Typography>
              <Stack gap={0.5}>{data?.extra?.assets.filter((a) => a.assignedTo === `${me.firstName} ${me.lastName}`).map((a) => <Typography key={a.id} fontSize={14}>{a.tag} · {a.name}</Typography>)}</Stack>
              {!data?.extra?.assets.some((a) => a.assignedTo === `${me.firstName} ${me.lastName}`) && <Typography color="text.secondary" fontSize={14}>No assets assigned.</Typography>}
            </Paper>
          </Grid>
        </Grid>
      )}
      {me && <FormDialog open={edit} isEdit title="Update contact details" initial={{ phone: me.phone, city: me.city }} fields={[{ name: "phone", label: "Mobile", required: true, pattern: PATTERNS.phone }, { name: "city", label: "City", required: true }]}
        onClose={() => setEdit(false)} onSubmit={async (v) => { try { await api.employees.update(orgId, me.id, { phone: String(v.phone), city: String(v.city) }); notify.success("Contact details updated"); setEdit(false); reload(); } catch (e) { notify.error(e); } }} />}
    </>
  );
}
