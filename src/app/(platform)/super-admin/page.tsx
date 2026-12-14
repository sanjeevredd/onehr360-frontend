"use client";
import { Button, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography, Box } from "@mui/material";
import { Building2, Globe, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { useAppDispatch, useNotify, useOrgData } from "@/hooks";
import { switchOrg } from "@/store/tenantSlice";
import { storage } from "@/services/storage";
import { inr } from "@/utils/format";
import { useRouter } from "next/navigation";

export default function SuperAdminPage() {
  const dispatch = useAppDispatch();
  const notify = useNotify();
  const router = useRouter();
  const { data, loading } = useOrgData(async () => {
    const orgs = await api.organizations.getAll();
    return Promise.all(orgs.map(async (o) => {
      if (o.status !== "Active") return { org: o, headcount: 0, net: 0 };
      const [emps, runs] = await Promise.all([api.employees.list(o.id), api.payroll.list(o.id)]);
      return { org: o, headcount: emps.filter((e) => e.status !== "Exited").length, net: runs.sort((a, b) => b.month.localeCompare(a.month))[0]?.netPay ?? 0 };
    }));
  });
  if (loading && !data) return <LoadingState rows={6} />;
  const rows = data ?? [];
  return (
    <>
      <PageHeader title="Super admin" subtitle="Platform view across every tenant organization." actions={<Button component={Link} href="/organizations" variant="contained" startIcon={<Building2 size={16} />}>Manage organizations</Button>} />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}><StatCard label="Organizations" value={rows.length} hint={`${rows.filter((r) => r.org.status === "Active").length} active`} icon={<Globe />} /></Grid>
        <Grid item xs={12} sm={4}><StatCard label="Total employees" value={rows.reduce((s, r) => s + r.headcount, 0)} icon={<Users />} tone="secondary" /></Grid>
        <Grid item xs={12} sm={4}><StatCard label="Last monthly net payroll" value={inr(rows.reduce((s, r) => s + r.net, 0), { compact: true })} hint="All tenants combined" icon={<Wallet />} tone="success" /></Grid>
      </Grid>
      <Paper sx={{ overflowX: "auto" }}>
        <Table size="small" sx={{ minWidth: 760 }}>
          <TableHead><TableRow><TableCell>Organization</TableCell><TableCell>Industry</TableCell><TableCell>Plan</TableCell><TableCell align="right">Employees</TableCell><TableCell align="right">Last net payroll</TableCell><TableCell>Status</TableCell><TableCell align="right" /></TableRow></TableHead>
          <TableBody>
            {rows.map(({ org, headcount, net }) => (
              <TableRow key={org.id} hover>
                <TableCell><Typography fontWeight={700} fontSize={14}>{org.name}</Typography><Typography fontSize={12} color="text.secondary">{org.code} · {org.city}</Typography></TableCell>
                <TableCell>{org.industry}</TableCell><TableCell>{org.plan}</TableCell><TableCell align="right">{headcount}</TableCell><TableCell align="right">{inr(net)}</TableCell><TableCell><StatusChip value={org.status} /></TableCell>
                <TableCell align="right"><Button size="small" disabled={org.status !== "Active"} onClick={() => { dispatch(switchOrg(org.id)); storage.set("currentOrgId", org.id); notify.info(`Switched to ${org.name}`); router.push("/dashboard"); }}>Open</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Box sx={{ mt: 2 }}><Stack><Typography fontSize={13} color="text.secondary">Each organization’s data is isolated in its own storage namespace.</Typography></Stack></Box>
    </>
  );
}
