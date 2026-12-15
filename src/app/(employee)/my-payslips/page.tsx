"use client";
import { Alert, Button, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { FileDown } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState, EmptyState } from "@/components/common/States";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { api } from "@/services/apiClient";
import { useAppSelector } from "@/hooks";
import { downloadPayslipPdf } from "@/utils/pdf";
import { inr } from "@/utils/format";

export default function MyPayslipsPage() {
  const company = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === s.tenant.currentOrgId)?.name ?? "Company");
  const orgId = useAppSelector((s) => s.tenant.currentOrgId) ?? "";
  const { data, loading } = useMe(async (o, code) => (await api.payroll.list(o)).filter((r) => r.status === "Approved" || r.status === "Locked").sort((a, b) => b.month.localeCompare(a.month)).map((r) => ({ run: r, slip: r.payslips.find((p) => p.employeeCode === code) })).filter((x) => x.slip));
  if (loading && !data) return <LoadingState rows={6} />;
  const rows = data?.extra ?? [];
  return (
    <>
      <PageHeader title="My payslips" subtitle="Payslips appear here once payroll is approved." />
      <EssNav />
      {!data?.me ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <Paper sx={{ overflowX: "auto" }}>
          {rows.length === 0 ? <EmptyState title="No payslips yet" body="Your first payslip appears after payroll is approved." /> : (
            <Table size="small"><TableHead><TableRow><TableCell>Month</TableCell><TableCell align="right">Paid days</TableCell><TableCell align="right">Gross</TableCell><TableCell align="right">Deductions</TableCell><TableCell align="right">Net pay</TableCell><TableCell>Payroll</TableCell><TableCell align="right" /></TableRow></TableHead>
              <TableBody>{rows.map(({ run, slip }) => slip && (
                <TableRow key={run.id} hover><TableCell><Typography fontWeight={700} fontSize={14}>{run.period}</Typography></TableCell><TableCell align="right">{slip.paidDays}/{slip.workingDays}</TableCell><TableCell align="right">{inr(slip.gross)}</TableCell><TableCell align="right">{inr(slip.totalDeductions)}</TableCell><TableCell align="right"><b>{inr(slip.netPay)}</b></TableCell><TableCell><StatusChip value={run.status} /></TableCell>
                  <TableCell align="right"><Button size="small" startIcon={<FileDown size={16} />} onClick={() => void downloadPayslipPdf(company, run.period, slip, { orgId, month: run.month, status: run.status })}>PDF</Button></TableCell></TableRow>
              ))}</TableBody>
            </Table>
          )}
        </Paper>
      )}
      <Typography fontSize={12.5} color="text.secondary" sx={{ mt: 1.5 }}>Demo payslips — statutory deductions are illustrative.</Typography>
    </>
  );
}
