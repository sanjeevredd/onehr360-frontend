/* Loan maths shared by the loans module, payroll deductions and ESS. */
import { addMonths, format } from "date-fns";
import type { EmiRow, LoanPolicy } from "@/types";

export function calcEmi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 1200;
  if (r === 0) return principal / months;
  return (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1);
}

export function buildSchedule(principal: number, annualRatePct: number, months: number, start = new Date()): EmiRow[] {
  const emi = calcEmi(principal, annualRatePct, months);
  const r = annualRatePct / 1200;
  let balance = principal;
  const rows: EmiRow[] = [];
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    const princ = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - princ);
    rows.push({ month: m, dueDate: format(addMonths(start, m), "yyyy-MM-dd"), emi: Math.round(emi), principal: Math.round(princ), interest: Math.round(interest), balance: Math.round(balance) });
  }
  return rows;
}

export interface EligibilityInput { annualCtc: number; serviceMonths: number; requestedAmount: number; tenureMonths: number; existingEmi: number }
export interface EligibilityResult { eligible: boolean; maxAmount: number; emi: number; netMonthly: number; emiPctOfNet: number; reasons: string[] }

/** Salary-based affordability check (illustrative). Net monthly approximated as 78% of monthly CTC. */
export function checkEligibility(policy: LoanPolicy, input: EligibilityInput): EligibilityResult {
  const monthly = input.annualCtc / 12;
  const netMonthly = Math.round(monthly * 0.78);
  const maxAmount = Math.round(monthly * policy.maxMultipleOfSalary);
  const emi = Math.round(calcEmi(input.requestedAmount, policy.interestRate, input.tenureMonths));
  const emiPctOfNet = netMonthly > 0 ? ((emi + input.existingEmi) / netMonthly) * 100 : 100;
  const reasons: string[] = [];
  if (input.serviceMonths < policy.minServiceMonths) reasons.push(`Needs ${policy.minServiceMonths} months of service (has ${input.serviceMonths}).`);
  if (input.requestedAmount > maxAmount) reasons.push(`Amount exceeds the limit of ${policy.maxMultipleOfSalary}× monthly salary.`);
  if (input.tenureMonths > policy.maxTenureMonths) reasons.push(`Tenure exceeds ${policy.maxTenureMonths} months.`);
  if (emiPctOfNet > policy.maxEmiPctOfNet) reasons.push(`Total EMI would be ${emiPctOfNet.toFixed(0)}% of net pay (limit ${policy.maxEmiPctOfNet}%).`);
  return { eligible: reasons.length === 0, maxAmount, emi, netMonthly, emiPctOfNet, reasons };
}
