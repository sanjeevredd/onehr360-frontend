import { api } from "@/services/apiClient";
import type { FormValues } from "@/components/forms/fields";

/** Option loaders for selects – all org-scoped. */
export const opt = {
  employees: async (orgId: string) => (await api.employees.list(orgId)).filter((e) => e.status !== "Exited").map((e) => `${e.code} · ${e.firstName} ${e.lastName}`),
  employeeNames: async (orgId: string) => (await api.employees.list(orgId)).map((e) => `${e.firstName} ${e.lastName}`),
  departments: async (orgId: string) => (await api.departments.list(orgId)).map((d) => d.name),
  designations: async (orgId: string) => Array.from(new Set((await api.designations.list(orgId)).map((d) => d.title))),
  branches: async (orgId: string) => (await api.branches.list(orgId)).map((b) => b.name),
  leaveTypes: async (orgId: string) => (await api.leaveTypes.list(orgId)).map((l) => l.name),
  loanPolicies: async (orgId: string) => (await api.loanPolicies.list(orgId)).filter((p) => p.status === "Active").map((p) => p.name),
  structures: async (orgId: string) => (await api.salaryStructures.list(orgId)).map((s) => s.name),
  shifts: async (orgId: string) => (await api.shifts.list(orgId)).map((s) => s.name),
  jobs: async (orgId: string) => (await api.jobOpenings.list(orgId)).map((j) => j.title),
};

/** Turn an "E1001 · Ananya Rao" option back into code + name. */
export function splitEmp(v: FormValues, key = "employee"): { employeeCode: string; employeeName: string } {
  const raw = String(v[key] ?? "");
  const [code, ...rest] = raw.split(" · ");
  return { employeeCode: code ?? "", employeeName: rest.join(" · ") };
}
export const empLabel = (r: { employeeCode: string; employeeName: string }) => `${r.employeeCode} · ${r.employeeName}`;

/** Inclusive day count between two ISO dates. */
export const daysBetween = (from: string, to: string) => Math.max(1, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 864e5) + 1);
