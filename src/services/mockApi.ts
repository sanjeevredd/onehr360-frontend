/* ============================================================
   OneHr 360 – centralised mock backend.
   Everything the UI needs goes through this file. It persists to
   localStorage (via storage.ts), seeds each organisation once on first
   launch, and never overwrites user changes on refresh.
   Swap to a real backend via src/services/apiClient.ts.
   ============================================================ */
import { format } from "date-fns";
import { DEFAULT_PERMISSIONS, DEMO_USERS, SEED_ORGS } from "@/config/app";
import { buildSeed } from "@/mock-data/seed";
import { calcPayslip } from "@/features/payroll/calc";
import { storage } from "./storage";
import type {
  AppNotification, BaseRecord, CollectionMap, CollectionName, CompanySettings, Employee, ID, ListQuery, ListResult,
  LoanApplication, Organization, PayrollRun, RolePermission, Session, Workflow, WorkflowTrigger,
} from "@/types";

/* ---------------- errors & helpers ---------------- */
export class ApiError extends Error {
  constructor(public code: "NOT_FOUND" | "VALIDATION" | "FORBIDDEN" | "CONFLICT" | "UNKNOWN", message: string) { super(message); this.name = "ApiError"; }
}
export type NewRecord<T> = Omit<T, keyof BaseRecord>;

const SEED_VERSION = 1;
const LATENCY = 160;
const delay = <T,>(value: T, ms = LATENCY): Promise<T> => new Promise((res) => setTimeout(() => res(value), ms));
const nowIso = () => new Date().toISOString();
const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const colKey = (orgId: ID, name: CollectionName) => `data:${orgId}:${name}`;

/* ---------------- seeding (first launch only) ---------------- */
function ensureOrgs(): Organization[] {
  const orgs = storage.get<Organization[] | null>("orgs", null);
  if (orgs) return orgs;
  storage.set("orgs", SEED_ORGS);
  return SEED_ORGS;
}

function ensureSeeded(orgId: ID): void {
  if (storage.get<number>(`seeded:${orgId}`, 0) >= SEED_VERSION) return;
  const org = ensureOrgs().find((o) => o.id === orgId);
  if (!org) throw new ApiError("NOT_FOUND", "Organization not found");
  const seed = buildSeed(org);
  (Object.keys(seed) as CollectionName[]).forEach((name) => storage.set(colKey(orgId, name), seed[name]));
  storage.set(`seeded:${orgId}`, SEED_VERSION);
}

function read<K extends CollectionName>(orgId: ID, name: K): CollectionMap[K][] {
  ensureSeeded(orgId);
  return storage.get<CollectionMap[K][]>(colKey(orgId, name), []);
}
function write<K extends CollectionName>(orgId: ID, name: K, rows: CollectionMap[K][]): void {
  storage.set(colKey(orgId, name), rows);
}

/* ---------------- generic list querying ---------------- */
function applyQuery<T extends object>(rows: T[], q: ListQuery = {}, searchFields: (keyof T)[] = []): ListResult<T> {
  let out = rows;
  const s = q.search?.trim().toLowerCase();
  if (s) out = out.filter((r) => searchFields.some((f) => String(r[f] ?? "").toLowerCase().includes(s)));
  if (q.filters) {
    Object.entries(q.filters).forEach(([k, v]) => {
      if (v !== "" && v !== undefined) out = out.filter((r) => String((r as Record<string, unknown>)[k] ?? "") === v);
    });
  }
  if (q.sortBy) {
    const key = q.sortBy, dir = q.sortDir === "desc" ? -1 : 1;
    out = [...out].sort((a, b) => {
      const av = (a as Record<string, unknown>)[key], bv = (b as Record<string, unknown>)[key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
      return String(av ?? "").localeCompare(String(bv ?? ""), undefined, { numeric: true }) * dir;
    });
  }
  const pageSize = q.pageSize ?? 10, page = q.page ?? 0;
  return { items: out.slice(page * pageSize, page * pageSize + pageSize), total: out.length, page, pageSize };
}

/* ---------------- notifications ---------------- */
function pushNotification(orgId: ID, title: string, body: string, link?: string): void {
  const list = storage.get<AppNotification[]>(`notifications:${orgId}`, []);
  list.unshift({ id: newId("ntf"), orgId, title, body, link, createdAt: nowIso(), read: false });
  storage.set(`notifications:${orgId}`, list.slice(0, 60));
}

/* ---------------- workflow engine ---------------- */
function conditionMet(record: Record<string, unknown>, c: Workflow["conditions"][number]): boolean {
  const v = record[c.field];
  switch (c.operator) {
    case "equals": return String(v ?? "") === c.value;
    case "contains": return String(v ?? "").toLowerCase().includes(c.value.toLowerCase());
    case "greater_than": return Number(v) > Number(c.value);
    case "less_than": return Number(v) < Number(c.value);
    default: return false;
  }
}

function runWorkflow(orgId: ID, wf: Workflow, payload: Record<string, unknown>, manual = false): { result: "Success" | "Skipped"; detail: string } {
  const ok = wf.conditions.every((c) => conditionMet(payload, c));
  const ts = nowIso();
  let detail = "Conditions not met";
  if (ok) {
    const follow = read(orgId, "followUps");
    wf.actions.forEach((a) => {
      const due = format(new Date(Date.now() + (a.delayHours || 24) * 3600e3), "yyyy-MM-dd");
      if (a.type === "notify" || a.type === "send_email") pushNotification(orgId, `${wf.name}`, `${a.type === "send_email" ? "Email to" : "Notified"} ${a.target}: ${a.message}`);
      if (a.type === "create_task" || a.type === "escalate") {
        follow.unshift({ id: newId("fu"), orgId, createdAt: ts, updatedAt: ts, title: a.message, assignee: a.target, dueDate: due, source: wf.name, priority: a.type === "escalate" ? "High" : "Medium", status: a.type === "escalate" ? "Escalated" : "Open" });
      }
    });
    write(orgId, "followUps", follow);
    detail = `${wf.actions.length} action(s) executed${manual ? " (test run)" : ""}`;
  }
  const logs = read(orgId, "workflowLogs");
  logs.unshift({ id: newId("wfl"), orgId, createdAt: ts, updatedAt: ts, workflowId: wf.id, workflowName: wf.name, trigger: wf.trigger, result: ok ? "Success" : "Skipped", detail });
  write(orgId, "workflowLogs", logs.slice(0, 200));
  const wfs = read(orgId, "workflows").map((w) => (w.id === wf.id ? { ...w, runs: w.runs + 1, lastRun: ts } : w));
  write(orgId, "workflows", wfs);
  return { result: ok ? "Success" : "Skipped", detail };
}

function emit(orgId: ID, trigger: WorkflowTrigger, payload: Record<string, unknown>): void {
  read(orgId, "workflows").filter((w) => w.enabled && w.trigger === trigger).forEach((w) => runWorkflow(orgId, w, payload));
}

const TRIGGERS: Partial<Record<CollectionName, WorkflowTrigger>> = {
  leaveRequests: "leave.created", expenses: "expense.created", employees: "employee.joined", loanApplications: "loan.created", tickets: "ticket.created",
};

/* ---------------- generic collection API factory ---------------- */
function collection<K extends CollectionName>(name: K, prefix: string, searchFields: (keyof CollectionMap[K])[]) {
  type T = CollectionMap[K];
  return {
    async getAll(orgId: ID, query?: ListQuery): Promise<ListResult<T>> { return delay(applyQuery(read(orgId, name), query, searchFields)); },
    async list(orgId: ID): Promise<T[]> { return delay(clone(read(orgId, name)), 60); },
    async getById(orgId: ID, id: ID): Promise<T> {
      const row = read(orgId, name).find((r) => r.id === id);
      if (!row) throw new ApiError("NOT_FOUND", "Record not found");
      return delay(clone(row), 80);
    },
    async create(orgId: ID, data: NewRecord<T>): Promise<T> {
      const ts = nowIso();
      const row = { ...data, id: newId(prefix), orgId, createdAt: ts, updatedAt: ts } as T;
      write(orgId, name, [row, ...read(orgId, name)]);
      const trig = TRIGGERS[name];
      if (trig) emit(orgId, trig, row as unknown as Record<string, unknown>);
      return delay(clone(row));
    },
    async update(orgId: ID, id: ID, patch: Partial<NewRecord<T>>): Promise<T> {
      const rows = read(orgId, name);
      const i = rows.findIndex((r) => r.id === id);
      if (i < 0) throw new ApiError("NOT_FOUND", "Record not found");
      rows[i] = { ...rows[i], ...patch, updatedAt: nowIso() };
      write(orgId, name, rows);
      return delay(clone(rows[i]));
    },
    async delete(orgId: ID, id: ID): Promise<{ id: ID }> {
      const rows = read(orgId, name);
      if (!rows.some((r) => r.id === id)) throw new ApiError("NOT_FOUND", "Record not found");
      write(orgId, name, rows.filter((r) => r.id !== id));
      return delay({ id });
    },
  };
}

/* ---------------- public API ---------------- */
export const mockApi = {
  auth: {
    async login(email: string, password: string): Promise<Session> {
      const u = DEMO_USERS.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
      if (!u || u.password !== password) { await delay(null, 400); throw new ApiError("VALIDATION", "Email or password is incorrect."); }
      ensureOrgs();
      return delay({ userId: u.id, name: u.name, email: u.email, role: u.role, orgIds: u.orgIds, employeeCode: u.employeeCode }, 400);
    },
    async forgotPassword(email: string): Promise<{ sent: boolean }> {
      if (!DEMO_USERS.some((u) => u.email === email.trim().toLowerCase())) throw new ApiError("NOT_FOUND", "No account uses this email.");
      return delay({ sent: true }, 500);
    },
    async resetPassword(token: string, password: string): Promise<{ ok: boolean }> {
      if (!token) throw new ApiError("VALIDATION", "Reset link is invalid or expired.");
      if (password.length < 8) throw new ApiError("VALIDATION", "Password must be at least 8 characters.");
      return delay({ ok: true }, 500);
    },
  },

  organizations: {
    async getAll(): Promise<Organization[]> { return delay(clone(ensureOrgs()), 80); },
    async create(data: Omit<Organization, "id" | "createdAt">): Promise<Organization> {
      const orgs = ensureOrgs();
      if (orgs.some((o) => o.code.toLowerCase() === data.code.toLowerCase())) throw new ApiError("CONFLICT", "An organization with this code already exists.");
      const org: Organization = { ...data, id: newId("org"), createdAt: nowIso() };
      storage.set("orgs", [...orgs, org]);
      return delay(org);
    },
    async update(id: ID, patch: Partial<Organization>): Promise<Organization> {
      const orgs = ensureOrgs().map((o) => (o.id === id ? { ...o, ...patch, id } : o));
      storage.set("orgs", orgs);
      const o = orgs.find((x) => x.id === id);
      if (!o) throw new ApiError("NOT_FOUND", "Organization not found");
      return delay(o);
    },
    async delete(id: ID): Promise<{ id: ID }> {
      if (SEED_ORGS.some((o) => o.id === id)) throw new ApiError("FORBIDDEN", "Demo organizations can be suspended but not deleted.");
      storage.set("orgs", ensureOrgs().filter((o) => o.id !== id));
      return delay({ id });
    },
  },

  permissions: {
    async get(): Promise<RolePermission[]> { return delay(storage.get("permissions", DEFAULT_PERMISSIONS), 60); },
    async set(perms: RolePermission[]): Promise<RolePermission[]> { storage.set("permissions", perms); return delay(perms); },
    getSync(): RolePermission[] { return storage.get("permissions", DEFAULT_PERMISSIONS); },
  },

  notifications: {
    async list(orgId: ID): Promise<AppNotification[]> { return delay(storage.get<AppNotification[]>(`notifications:${orgId}`, []), 60); },
    async markRead(orgId: ID, id?: ID): Promise<void> {
      const list = storage.get<AppNotification[]>(`notifications:${orgId}`, []).map((n) => (!id || n.id === id ? { ...n, read: true } : n));
      storage.set(`notifications:${orgId}`, list);
      return delay(undefined, 40);
    },
    push: pushNotification,
  },

  branches: collection("branches", "br", ["name", "city", "state"]),
  departments: collection("departments", "dp", ["name", "head", "costCenter"]),
  designations: collection("designations", "dg", ["title", "grade", "department"]),
  financialYears: collection("financialYears", "fy", ["label"]),
  employees: collection("employees", "emp", ["code", "firstName", "lastName", "email", "department", "designation"]),
  jobOpenings: collection("jobOpenings", "job", ["title", "department", "location"]),
  candidates: collection("candidates", "cand", ["name", "email", "position", "source"]),
  onboardingTasks: collection("onboardingTasks", "onb", ["employeeName", "task", "owner"]),
  shifts: collection("shifts", "sh", ["name"]),
  attendance: collection("attendance", "att", ["employeeName", "employeeCode", "date"]),
  leaveTypes: collection("leaveTypes", "lt", ["name", "code"]),
  leaveRequests: collection("leaveRequests", "lv", ["employeeName", "employeeCode", "leaveType", "reason"]),
  salaryStructures: collection("salaryStructures", "ss", ["name"]),
  ctcRecords: collection("ctcRecords", "ctc", ["employeeName", "employeeCode", "structure"]),
  loanPolicies: collection("loanPolicies", "lp", ["name"]),
  loanApplications: collection("loanApplications", "loan", ["employeeName", "employeeCode", "policy", "purpose"]),
  appraisals: collection("appraisals", "apr", ["employeeName", "cycle"]),
  goals: collection("goals", "goal", ["employeeName", "title"]),
  promotions: collection("promotions", "pro", ["employeeName", "toDesignation"]),
  followUps: collection("followUps", "fu", ["title", "assignee", "source"]),
  workflowLogs: collection("workflowLogs", "wfl", ["workflowName", "detail"]),
  announcements: collection("announcements", "ann", ["title", "body", "category"]),
  expenses: collection("expenses", "exp", ["employeeName", "category", "description"]),
  assets: collection("assets", "ast", ["tag", "name", "assignedTo", "serialNo"]),
  tickets: collection("tickets", "tkt", ["ticketNo", "employeeName", "subject", "category"]),
  trainings: collection("trainings", "trn", ["title", "trainer"]),
  exits: collection("exits", "exit", ["employeeName", "employeeCode", "reason"]),

  workflows: {
    ...collection("workflows", "wf", ["name", "description", "trigger"]),
    async run(orgId: ID, id: ID, payload: Record<string, unknown>) {
      const wf = read(orgId, "workflows").find((w) => w.id === id);
      if (!wf) throw new ApiError("NOT_FOUND", "Workflow not found");
      return delay(runWorkflow(orgId, wf, payload, true));
    },
  },

  settings: {
    async get(orgId: ID): Promise<CompanySettings> { return delay(clone(read(orgId, "settings")[0]), 60); },
    async update(orgId: ID, patch: Partial<CompanySettings>): Promise<CompanySettings> {
      const cur = read(orgId, "settings")[0];
      const next = { ...cur, ...patch, id: cur.id, orgId, updatedAt: nowIso() };
      write(orgId, "settings", [next]);
      return delay(next);
    },
  },

  payroll: {
    ...collection("payrollRuns", "pr", ["period", "status"]),
    /** Build or rebuild a run for `month` (yyyy-MM). Attendance absences reduce paid days; active loans add EMI deductions. DEMO ONLY. */
    async process(orgId: ID, month: string): Promise<PayrollRun> {
      const runs = read(orgId, "payrollRuns");
      const existing = runs.find((r) => r.month === month);
      if (existing && (existing.status === "Locked" || existing.status === "Approved")) throw new ApiError("CONFLICT", `Payroll for ${existing.period} is ${existing.status.toLowerCase()} and can’t be reprocessed.`);
      const emps = read(orgId, "employees").filter((e) => e.status !== "Exited");
      const att = read(orgId, "attendance").filter((a) => a.date.startsWith(month));
      const loans = read(orgId, "loanApplications").filter((l) => l.status === "Active");
      const workingDays = 22;
      const payslips = emps.map((e) => {
        const absent = att.filter((a) => a.employeeCode === e.code && a.status === "Absent").length;
        const half = att.filter((a) => a.employeeCode === e.code && a.status === "Half day").length * 0.5;
        const emi = loans.filter((l) => l.employeeCode === e.code).reduce((s, l) => s + l.emi, 0);
        return calcPayslip(e, workingDays - absent - half, workingDays, undefined, emi);
      });
      const [y, m] = month.split("-").map(Number);
      const ts = nowIso();
      const run: PayrollRun = {
        id: existing?.id ?? newId("pr"), orgId, createdAt: existing?.createdAt ?? ts, updatedAt: ts,
        month, period: format(new Date(y, m - 1, 1), "MMMM yyyy"), employees: payslips.length,
        gross: payslips.reduce((s, p) => s + p.gross, 0), deductions: payslips.reduce((s, p) => s + p.totalDeductions, 0), netPay: payslips.reduce((s, p) => s + p.netPay, 0),
        status: "Processed", payslips,
      };
      write(orgId, "payrollRuns", [run, ...runs.filter((r) => r.id !== run.id)].sort((a, b) => b.month.localeCompare(a.month)));
      pushNotification(orgId, "Payroll processed", `${run.period}: ${run.employees} payslips ready for approval.`, "/payroll");
      return delay(run, 500);
    },
    async setStatus(orgId: ID, id: ID, status: PayrollRun["status"]): Promise<PayrollRun> {
      const runs = read(orgId, "payrollRuns");
      const run = runs.find((r) => r.id === id);
      if (!run) throw new ApiError("NOT_FOUND", "Payroll run not found");
      const order: PayrollRun["status"][] = ["Draft", "Processed", "Approved", "Locked"];
      if (run.status === "Locked") throw new ApiError("CONFLICT", "This payroll is locked.");
      if (order.indexOf(status) < order.indexOf(run.status)) throw new ApiError("CONFLICT", "Payroll can only move forward.");
      run.status = status; run.updatedAt = nowIso();
      write(orgId, "payrollRuns", runs);
      if (status === "Locked") {
        // Count one EMI paid for each active loan when payroll is locked.
        const loans = read(orgId, "loanApplications").map((l) => {
          if (l.status !== "Active") return l;
          const paid = l.paidInstallments + 1;
          return { ...l, paidInstallments: paid, status: (paid >= l.tenureMonths ? "Closed" : "Active") as LoanApplication["status"] };
        });
        write(orgId, "loanApplications", loans);
      }
      pushNotification(orgId, `Payroll ${status.toLowerCase()}`, `${run.period} payroll is now ${status.toLowerCase()}.`, "/payroll");
      return delay(clone(run));
    },
  },

  dashboard: {
    async summary(orgId: ID) {
      const emps = read(orgId, "employees");
      const att = read(orgId, "attendance");
      const lastDate = att.reduce((m, a) => (a.date > m ? a.date : m), "");
      const today = att.filter((a) => a.date === lastDate);
      const leaves = read(orgId, "leaveRequests");
      const runs = read(orgId, "payrollRuns");
      const byDept = Object.entries(emps.reduce<Record<string, number>>((acc, e) => { acc[e.department] = (acc[e.department] ?? 0) + 1; return acc; }, {})).map(([name, value]) => ({ name, value }));
      const trendDates = Array.from(new Set(att.map((a) => a.date))).sort().slice(-8);
      const attendanceTrend = trendDates.map((dte) => {
        const rows = att.filter((a) => a.date === dte);
        return { date: dte.slice(5), present: rows.filter((r) => r.status !== "Absent").length, absent: rows.filter((r) => r.status === "Absent").length };
      });
      return delay({
        headcount: emps.filter((e) => e.status !== "Exited").length,
        newJoiners: emps.filter((e) => Date.now() - new Date(e.joiningDate).getTime() < 90 * 864e5).length,
        presentToday: today.filter((a) => a.status !== "Absent").length,
        attendanceBase: today.length,
        pendingLeaves: leaves.filter((l) => l.status === "Pending").length,
        openJobs: read(orgId, "jobOpenings").filter((j) => j.status === "Open").length,
        openTickets: read(orgId, "tickets").filter((t) => t.status === "Open" || t.status === "In progress").length,
        pendingExpenses: read(orgId, "expenses").filter((x) => x.status === "Submitted").length,
        lastPayroll: runs[0] ?? null,
        payrollTrend: [...runs].reverse().map((r) => ({ period: r.period.slice(0, 3), net: r.netPay, gross: r.gross })),
        byDept, attendanceTrend,
        recentLeaves: leaves.slice(0, 5),
        upcoming: emps.filter((e) => e.status === "Probation").slice(0, 5),
      });
    },
  },

  /** Employee lookups used by ESS / manager portal. */
  people: {
    async byCode(orgId: ID, code: string): Promise<Employee | null> { return delay(read(orgId, "employees").find((e) => e.code === code) ?? null, 60); },
    async team(orgId: ID, managerCode: string): Promise<Employee[]> { return delay(read(orgId, "employees").filter((e) => e.managerCode === managerCode), 80); },
  },

  admin: {
    /** Wipe local data for one org (or all) and re-seed on next access. */
    async resetDemo(orgId?: ID): Promise<void> {
      if (orgId) { (Object.keys(buildSeed(ensureOrgs()[0])) as CollectionName[]).forEach((n) => storage.remove(colKey(orgId, n))); storage.remove(`seeded:${orgId}`); storage.remove(`notifications:${orgId}`); }
      else { const session = storage.get("session", null); storage.clearAll(); if (session) storage.set("session", session); }
      return delay(undefined, 300);
    },
  },
};

export type MockApi = typeof mockApi;
export type CollectionApi<K extends CollectionName> = ReturnType<typeof collection<K>>;
