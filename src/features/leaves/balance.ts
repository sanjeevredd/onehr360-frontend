import type { LeaveRequest, LeaveType } from "@/types";

export interface LeaveBalance { type: string; code: string; quota: number; used: number; pending: number; available: number }

/** Leave balance = annual quota − approved days − pending days (pending is held). */
export function leaveBalances(types: LeaveType[], requests: LeaveRequest[], employeeCode: string): LeaveBalance[] {
  return types.filter((t) => t.annualQuota > 0).map((t) => {
    const mine = requests.filter((r) => r.employeeCode === employeeCode && r.leaveType === t.name);
    const used = mine.filter((r) => r.status === "Approved").reduce((s, r) => s + r.days, 0);
    const pending = mine.filter((r) => r.status === "Pending").reduce((s, r) => s + r.days, 0);
    return { type: t.name, code: t.code, quota: t.annualQuota, used, pending, available: Math.max(0, t.annualQuota - used - pending) };
  });
}
