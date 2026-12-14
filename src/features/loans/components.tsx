"use client";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { differenceInMonths } from "date-fns";
import { buildSchedule, checkEligibility } from "./calc";
import { fmtDate, inr, todayISO } from "@/utils/format";
import { api } from "@/services/apiClient";
import { useNotify, useOrgData } from "@/hooks";
import type { Employee, LoanApplication, LoanPolicy } from "@/types";

export function ScheduleTable({ amount, rate, months, paid = 0, start }: { amount: number; rate: number; months: number; paid?: number; start?: string }) {
  const rows = useMemo(() => buildSchedule(amount, rate, months, start ? new Date(start) : new Date()), [amount, rate, months, start]);
  return (
    <Box sx={{ overflowX: "auto", maxHeight: 360 }}>
      <Table size="small" stickyHeader>
        <TableHead><TableRow><TableCell>#</TableCell><TableCell>Due</TableCell><TableCell align="right">EMI</TableCell><TableCell align="right">Principal</TableCell><TableCell align="right">Interest</TableCell><TableCell align="right">Balance</TableCell><TableCell>Payroll</TableCell></TableRow></TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.month} sx={{ opacity: r.month <= paid ? 0.6 : 1 }}>
              <TableCell>{r.month}</TableCell><TableCell>{fmtDate(r.dueDate)}</TableCell><TableCell align="right">{inr(r.emi)}</TableCell><TableCell align="right">{inr(r.principal)}</TableCell><TableCell align="right">{inr(r.interest)}</TableCell><TableCell align="right">{inr(r.balance)}</TableCell>
              <TableCell>{r.month <= paid ? "Deducted" : "Upcoming"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

export function ScheduleDialog({ loan, onClose }: { loan: LoanApplication | null; onClose: () => void }) {
  if (!loan) return null;
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Repayment schedule · {loan.employeeName}</DialogTitle>
      <DialogContent dividers>
        <Typography color="text.secondary" sx={{ mb: 2 }}>{loan.policy} · {inr(loan.amount)} at {loan.interestRate}% for {loan.tenureMonths} months · EMI {inr(loan.emi)} · {loan.paidInstallments} of {loan.tenureMonths} deducted through payroll</Typography>
        <ScheduleTable amount={loan.amount} rate={loan.interestRate} months={loan.tenureMonths} paid={loan.paidInstallments} start={loan.appliedOn} />
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

/** Eligibility + EMI calculator. With `applyAs`, it submits an application for that employee. */
export function LoanCalculator({ applyAs, onApplied }: { applyAs?: Employee | null; onApplied?: () => void }) {
  const notify = useNotify();
  const { data, orgId } = useOrgData(async (o) => ({ policies: (await api.loanPolicies.list(o)).filter((p) => p.status === "Active"), employees: await api.employees.list(o), loans: await api.loanApplications.list(o) }));
  const [policyId, setPolicyId] = useState("");
  const [empCode, setEmpCode] = useState(applyAs?.code ?? "");
  const [amount, setAmount] = useState(100000);
  const [tenure, setTenure] = useState(12);
  const [purpose, setPurpose] = useState("Medical");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data && !policyId && data.policies[0]) setPolicyId(data.policies[0].id); }, [data, policyId]);
  useEffect(() => { if (applyAs) setEmpCode(applyAs.code); }, [applyAs]);
  useEffect(() => { if (!applyAs && data && !empCode) { const first = data.employees.find((e) => e.status !== "Exited"); if (first) setEmpCode(first.code); } }, [applyAs, data, empCode]);

  const policy: LoanPolicy | undefined = data?.policies.find((p) => p.id === policyId);
  const emp = applyAs ?? data?.employees.find((e) => e.code === empCode);
  const existingEmi = data?.loans.filter((l) => l.employeeCode === emp?.code && l.status === "Active").reduce((s, l) => s + l.emi, 0) ?? 0;
  const result = policy && emp ? checkEligibility(policy, { annualCtc: emp.ctc, serviceMonths: differenceInMonths(new Date(), new Date(emp.joiningDate)), requestedAmount: amount, tenureMonths: tenure, existingEmi }) : null;

  const apply = async () => {
    if (!policy || !emp || !result) return;
    setBusy(true);
    try {
      await api.loanApplications.create(orgId, { employeeCode: emp.code, employeeName: `${emp.firstName} ${emp.lastName}`, policy: policy.name, amount, tenureMonths: tenure, interestRate: policy.interestRate, emi: result.emi, purpose, appliedOn: todayISO(), status: "Pending", paidInstallments: 0 });
      notify.success("Loan application submitted for approval");
      onApplied?.();
    } catch (e) { notify.error(e); } finally { setBusy(false); }
  };

  return (
    <Grid container spacing={2.5}>
      <Grid item xs={12} md={5}>
        <Paper sx={{ p: 2.5 }}>
          <Stack gap={2}>
            <TextField select label="Loan policy" value={policyId} onChange={(e) => { setPolicyId(e.target.value); const p = data?.policies.find((x) => x.id === e.target.value); if (p) setTenure(Math.min(tenure, p.maxTenureMonths)); }}>
              {data?.policies.map((p) => <MenuItem key={p.id} value={p.id}>{p.name} · {p.interestRate}%</MenuItem>)}
            </TextField>
            {!applyAs && <TextField select label="Employee" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
              {data?.employees.filter((e) => e.status !== "Exited").map((e) => <MenuItem key={e.code} value={e.code}>{e.code} · {e.firstName} {e.lastName}</MenuItem>)}
            </TextField>}
            <TextField type="number" label="Amount (₹)" value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} inputProps={{ min: 1000, step: 1000 }} />
            <TextField type="number" label="Tenure (months)" value={tenure} onChange={(e) => setTenure(Math.max(1, Number(e.target.value)))} inputProps={{ min: 1, max: policy?.maxTenureMonths ?? 60 }} helperText={policy ? `Up to ${policy.maxTenureMonths} months` : undefined} />
            {applyAs && <TextField select label="Purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)}>{["Medical", "Home repair", "Education", "Wedding", "Relocation", "Other"].map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}</TextField>}
          </Stack>
        </Paper>
      </Grid>
      <Grid item xs={12} md={7}>
        <Paper sx={{ p: 2.5 }}>
          {!result ? <Typography color="text.secondary">Choose a policy{applyAs ? "" : " and an employee"} to check eligibility.</Typography> : (
            <>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                {[["Monthly EMI", inr(result.emi)], ["Max eligible", inr(result.maxAmount)], ["Net monthly pay*", inr(result.netMonthly)], ["EMI share of net", `${result.emiPctOfNet.toFixed(0)}%`]].map(([k, v]) => (
                  <Grid item xs={6} key={k}><Typography fontSize={12.5} color="text.secondary" fontWeight={600}>{k}</Typography><Typography fontSize={22} fontWeight={800}>{v}</Typography></Grid>
                ))}
              </Grid>
              {result.eligible ? <Alert severity="success" sx={{ mb: 2 }}>Eligible under {policy?.name}. {existingEmi > 0 ? `Includes existing EMI of ${inr(existingEmi)}.` : ""}</Alert>
                : <Alert severity="warning" sx={{ mb: 2 }}><b>Not eligible yet</b><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul></Alert>}
              <ScheduleTable amount={amount} rate={policy?.interestRate ?? 0} months={tenure} />
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>*Net pay estimated at 78% of monthly CTC for this demo.</Typography>
              {applyAs && <Button variant="contained" sx={{ mt: 2 }} disabled={!result.eligible || busy} onClick={apply}>{busy ? "Submitting…" : "Apply for this loan"}</Button>}
            </>
          )}
        </Paper>
      </Grid>
    </Grid>
  );
}
