"use client";
import { Alert, Box, IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from "@mui/material";
import { CalendarRange } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusChip } from "@/components/common/StatusChip";
import { LoadingState, EmptyState } from "@/components/common/States";
import { EssNav } from "@/features/ess/EssNav";
import { useMe } from "@/features/ess/useMe";
import { LoanCalculator, ScheduleDialog } from "@/features/loans/components";
import { api } from "@/services/apiClient";
import { fmtDate, inr } from "@/utils/format";
import type { LoanApplication } from "@/types";

export default function MyLoansPage() {
  const [sched, setSched] = useState<LoanApplication | null>(null);
  const { data, loading, reload } = useMe(async (o, code) => (await api.loanApplications.list(o)).filter((l) => l.employeeCode === code));
  if (loading && !data) return <LoadingState rows={6} />;
  const me = data?.me, loans = data?.extra ?? [];
  return (
    <>
      <PageHeader title="My loans & advances" subtitle="Check eligibility, apply, and follow your repayment schedule. EMIs are deducted from salary." />
      <EssNav />
      {!me ? <Alert severity="warning">Your login isn’t linked to an employee record in this organization.</Alert> : (
        <>
          <Paper sx={{ overflowX: "auto", mb: 3 }}>
            <Typography fontWeight={700} sx={{ p: 2, pb: 1 }}>My applications</Typography>
            {loans.length === 0 ? <EmptyState title="No loans yet" body="Use the calculator below to check eligibility and apply." /> : (
              <Table size="small"><TableHead><TableRow><TableCell>Policy</TableCell><TableCell align="right">Amount</TableCell><TableCell align="right">EMI</TableCell><TableCell align="right">Repaid</TableCell><TableCell>Applied</TableCell><TableCell>Status</TableCell><TableCell align="right" /></TableRow></TableHead>
                <TableBody>{loans.map((l) => <TableRow key={l.id}><TableCell>{l.policy}</TableCell><TableCell align="right">{inr(l.amount)}</TableCell><TableCell align="right">{inr(l.emi)}</TableCell><TableCell align="right">{l.paidInstallments}/{l.tenureMonths}</TableCell><TableCell>{fmtDate(l.appliedOn)}</TableCell><TableCell><StatusChip value={l.status} /></TableCell>
                  <TableCell align="right"><Tooltip title="Repayment schedule"><IconButton size="small" aria-label="View schedule" onClick={() => setSched(l)}><CalendarRange size={17} /></IconButton></Tooltip></TableCell></TableRow>)}</TableBody>
              </Table>
            )}
          </Paper>
          <Typography variant="h6" sx={{ mb: 2 }}>Check eligibility and apply</Typography>
          <Box><LoanCalculator applyAs={me} onApplied={reload} /></Box>
        </>
      )}
      <ScheduleDialog loan={sched} onClose={() => setSched(null)} />
    </>
  );
}
