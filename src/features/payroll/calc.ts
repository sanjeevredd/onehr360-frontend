/* DEMO payroll calculation. Illustrative only – verify against your payroll policy, PF/ESI/PT/TDS rules before real use. */
import type { Employee, Payslip, SalaryStructure } from "@/types";

export const DEFAULT_STRUCTURE: Pick<SalaryStructure, "basicPct" | "hraPct" | "specialPct" | "pfPct" | "ptMonthly"> = {
  basicPct: 40, hraPct: 20, specialPct: 40, pfPct: 12, ptMonthly: 200,
};

/** Very simplified illustrative monthly TDS: 5% of taxable monthly gross above ₹50,000. */
export const demoMonthlyTds = (gross: number): number => Math.max(0, Math.round((gross - 50000) * 0.05));

export function calcPayslip(
  emp: Pick<Employee, "code" | "firstName" | "lastName" | "designation" | "department" | "ctc">,
  paidDays: number,
  workingDays: number,
  structure = DEFAULT_STRUCTURE,
  loanEmi = 0,
): Payslip {
  const monthlyCtc = Math.round(emp.ctc / 12);
  const ratio = workingDays > 0 ? Math.min(1, paidDays / workingDays) : 0;
  const basic = Math.round(monthlyCtc * (structure.basicPct / 100) * ratio);
  const hra = Math.round(monthlyCtc * (structure.hraPct / 100) * ratio);
  const special = Math.round(monthlyCtc * (structure.specialPct / 100) * ratio);
  const earnings = [
    { label: "Basic", amount: basic },
    { label: "HRA", amount: hra },
    { label: "Special allowance", amount: special },
  ];
  const gross = earnings.reduce((s, e) => s + e.amount, 0);
  const pf = Math.round(Math.min(basic, 15000) * (structure.pfPct / 100));
  const deductions = [
    { label: "Provident fund (demo)", amount: pf },
    { label: "Professional tax (demo)", amount: gross > 0 ? structure.ptMonthly : 0 },
    { label: "TDS (demo)", amount: demoMonthlyTds(gross) },
    ...(loanEmi > 0 ? [{ label: "Loan EMI", amount: Math.round(loanEmi) }] : []),
  ];
  const totalDeductions = deductions.reduce((s, d) => s + d.amount, 0);
  return {
    id: `ps_${emp.code}`,
    employeeCode: emp.code,
    employeeName: `${emp.firstName} ${emp.lastName}`,
    designation: emp.designation,
    department: emp.department,
    monthlyCtc, workingDays, paidDays,
    earnings, deductions, gross, totalDeductions,
    netPay: Math.max(0, gross - totalDeductions),
  };
}
