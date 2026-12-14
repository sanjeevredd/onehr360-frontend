import { addDays, format, subDays, subMonths } from "date-fns";
import { BRANCHES, DEPARTMENTS, DEMO_USERS } from "@/config/app";
import { calcPayslip } from "@/features/payroll/calc";
import { calcEmi } from "@/features/loans/calc";
import type { CollectionMap, CollectionName, Employee, Organization, PayrollRun } from "@/types";

export type SeedData = { [K in CollectionName]: CollectionMap[K][] };

function rng(seedStr: string) {
  let h = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
  };
}

const FIRST = ["Aarav", "Diya", "Rohan", "Isha", "Aditya", "Meera", "Sai", "Pooja", "Nikhil", "Tanvi", "Harsh", "Neha", "Varun", "Riya", "Karthik", "Sanjana", "Manish", "Divya", "Akash", "Lakshmi", "Yash", "Shreya", "Gaurav", "Anjali", "Suresh", "Nandini", "Rajesh", "Swati", "Abhishek", "Bhavna", "Deepak", "Farah", "Imran", "Jyoti"];
const LAST = ["Sharma", "Reddy", "Patel", "Gupta", "Iyer", "Menon", "Das", "Joshi", "Khan", "Bose", "Naidu", "Pillai", "Chopra", "Rao", "Saxena", "Kapoor", "Mishra", "Agarwal"];
const DESIGNATIONS: Record<string, string[]> = {
  Engineering: ["Software Engineer", "Senior Software Engineer", "Engineering Manager"],
  Sales: ["Sales Executive", "Area Sales Manager"],
  Operations: ["Operations Executive", "Operations Lead"],
  Finance: ["Accountant", "Finance Manager"],
  "Human Resources": ["HR Executive", "HR Business Partner"],
  "Credit & Risk": ["Credit Analyst", "Risk Manager"],
  "Customer Success": ["Support Associate", "Customer Success Lead"],
  Marketing: ["Marketing Executive", "Growth Manager"],
};
const DEMO_DEPTS: Record<string, [string, string]> = {
  E1001: ["Engineering", "Software Engineer"], E1002: ["Engineering", "Senior Software Engineer"],
  E1003: ["Engineering", "Engineering Manager"], E1004: ["Finance", "Finance Manager"],
  E1005: ["Finance", "Accountant"], E1006: ["Human Resources", "HR Business Partner"],
  E1007: ["Human Resources", "HR Business Partner"], E1008: ["Operations", "Operations Lead"],
};

const d = (x: Date) => format(x, "yyyy-MM-dd");

export function buildSeed(org: Organization): SeedData {
  const r = rng(org.id);
  const now = new Date();
  const ts = now.toISOString();
  const base = { orgId: org.id, createdAt: ts, updatedAt: ts };
  let n = 0;
  const id = (p: string) => `${p}_${org.code.toLowerCase()}_${++n}`;
  const headcount = org.id === "org_digi" ? 42 : org.id === "org_efundzz" ? 34 : 26;

  /* ---------- organisation structure ---------- */
  const branches = BRANCHES.map((b, i) => ({ ...base, id: id("br"), name: b, city: b.split(" ")[0], state: ["Telangana", "Karnataka", "Maharashtra", "Maharashtra", "Delhi"][i], address: `${r.int(10, 99)}, Business Park, ${b.split(" ")[0]}`, headCount: 0, status: "Active" as const }));
  const departments = DEPARTMENTS.map((dp) => ({ ...base, id: id("dp"), name: dp, head: "", costCenter: `CC-${r.int(100, 999)}`, headCount: 0, status: "Active" as const }));
  const designations = Object.entries(DESIGNATIONS).flatMap(([dept, titles]) => titles.map((t, i) => ({ ...base, id: id("dg"), title: t, grade: `G${i + 2}`, department: dept, minCtc: 300000 + i * 450000, maxCtc: 900000 + i * 900000 })));
  const financialYears = [
    { ...base, id: id("fy"), label: "FY 2025-26", startDate: "2025-04-01", endDate: "2026-03-31", status: "Closed" as const },
    { ...base, id: id("fy"), label: "FY 2026-27", startDate: "2026-04-01", endDate: "2027-03-31", status: "Open" as const },
    { ...base, id: id("fy"), label: "FY 2027-28", startDate: "2027-04-01", endDate: "2028-03-31", status: "Upcoming" as const },
  ];

  /* ---------- employees ---------- */
  const employees: Employee[] = [];
  for (let i = 0; i < headcount; i++) {
    const code = `E${1001 + i}`;
    const demo = DEMO_USERS.find((u) => u.employeeCode === code);
    const [fn, ln] = demo ? demo.name.split(" ") : [r.pick(FIRST), r.pick(LAST)];
    const dept = DEMO_DEPTS[code]?.[0] ?? r.pick(DEPARTMENTS);
    const desig = DEMO_DEPTS[code]?.[1] ?? r.pick(DESIGNATIONS[dept]);
    const joined = subDays(now, r.int(40, 2200));
    const status = i < 8 ? "Active" : r.next() < 0.08 ? "Notice" : r.next() < 0.12 ? "Probation" : "Active";
    employees.push({
      ...base, id: id("emp"), code, firstName: fn, lastName: ln,
      email: `${fn}.${ln}`.toLowerCase() + `@${org.code.toLowerCase()}.demo`,
      phone: `9${r.int(100000000, 999999999)}`, gender: r.pick(["Male", "Female"] as const),
      dob: d(subDays(now, r.int(8500, 15000))), joiningDate: d(joined),
      department: dept, designation: desig, branch: r.pick(BRANCHES),
      managerCode: code === "E1001" ? "E1002" : code === "E1002" ? "E1003" : i < 8 ? "E1008" : r.pick(["E1002", "E1003", "E1006"]),
      employmentType: i > headcount - 3 ? "Intern" : r.next() < 0.1 ? "Contract" : "Full-time",
      status, ctc: Math.round((desig.includes("Manager") || desig.includes("Lead") ? r.int(1800000, 3200000) : r.int(450000, 1500000)) / 1000) * 1000,
      pan: `${["A", "B", "C"][i % 3]}BCPK${r.int(1000, 9999)}${["F", "G", "H"][i % 3]}`, bankAccount: `XXXX${r.int(1000, 9999)}`,
      city: r.pick(["Hyderabad", "Bengaluru", "Mumbai", "Pune", "Delhi"]),
    });
  }
  departments.forEach((dp) => { dp.headCount = employees.filter((e) => e.department === dp.name).length; dp.head = employees.find((e) => e.department === dp.name)?.firstName ?? "—"; });
  branches.forEach((b) => { b.headCount = employees.filter((e) => e.branch === b.name).length; });
  const nameOf = (e: Employee) => `${e.firstName} ${e.lastName}`;

  /* ---------- recruitment & onboarding ---------- */
  const jobOpenings = ["Senior Software Engineer", "Credit Analyst", "Sales Executive", "HR Executive", "Product Designer", "Collections Manager", "Data Analyst", "Customer Success Lead"].map((t, i) => ({
    ...base, id: id("job"), title: t, department: r.pick(DEPARTMENTS), location: r.pick(BRANCHES), openings: r.int(1, 4), experience: `${r.int(1, 3)}-${r.int(4, 8)} yrs`,
    status: (i % 5 === 4 ? "On hold" : i % 7 === 6 ? "Closed" : "Open") as "Open" | "On hold" | "Closed", postedOn: d(subDays(now, r.int(3, 60))),
  }));
  const stages = ["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected"] as const;
  const candidates = Array.from({ length: 24 }, () => {
    const fn = r.pick(FIRST), ln = r.pick(LAST);
    return { ...base, id: id("cand"), name: `${fn} ${ln}`, email: `${fn}.${ln}${r.int(1, 99)}@mail.demo`.toLowerCase(), phone: `9${r.int(100000000, 999999999)}`, position: r.pick(jobOpenings).title, source: r.pick(["LinkedIn", "Referral", "Naukri", "Careers page", "Agency"]), experience: r.int(1, 12), expectedCtc: r.int(5, 30) * 100000, stage: r.pick(stages), appliedOn: d(subDays(now, r.int(1, 45))) };
  });
  const onboardingTasks = ["Send offer letter", "Collect KYC documents", "Create email account", "Assign laptop", "Add to payroll", "Day-1 induction", "Assign buddy", "Policy acknowledgement", "Bank details verification", "Access card", "Team introduction", "30-day check-in"].map((t, i) => ({
    ...base, id: id("onb"), employeeName: nameOf(employees[headcount - 1 - (i % 3)]), task: t, owner: r.pick(["HR", "IT", "Admin", "Manager", "Payroll"]),
    dueDate: d(addDays(now, r.int(-5, 20))), status: (i < 4 ? "Done" : i < 7 ? "In progress" : "Pending") as "Pending" | "In progress" | "Done",
  }));

  /* ---------- attendance & leave ---------- */
  const shifts = [
    { ...base, id: id("sh"), name: "General", startTime: "09:30", endTime: "18:30", graceMinutes: 15, weeklyOff: "Sat, Sun" },
    { ...base, id: id("sh"), name: "Early", startTime: "07:00", endTime: "16:00", graceMinutes: 10, weeklyOff: "Sun" },
    { ...base, id: id("sh"), name: "Support night", startTime: "21:00", endTime: "06:00", graceMinutes: 10, weeklyOff: "Sat" },
  ];
  const attendance: SeedData["attendance"] = [];
  for (let back = 1; back <= 12; back++) {
    const day = subDays(now, back);
    if ([0, 6].includes(day.getDay())) continue;
    employees.slice(0, Math.min(employees.length, 30)).forEach((e) => {
      const roll = r.next();
      const status = roll < 0.06 ? "Absent" : roll < 0.16 ? "Late" : roll < 0.22 ? "WFH" : roll < 0.25 ? "Half day" : "Present";
      const inH = status === "Late" ? r.int(10, 11) : 9;
      const inM = r.int(0, 59);
      const hours = status === "Absent" ? 0 : status === "Half day" ? 4.5 : +(8 + r.next() * 1.5).toFixed(1);
      attendance.push({ ...base, id: id("att"), employeeCode: e.code, employeeName: nameOf(e), date: d(day), checkIn: status === "Absent" ? "—" : `${String(inH).padStart(2, "0")}:${String(inM).padStart(2, "0")}`, checkOut: status === "Absent" ? "—" : `${String(Math.min(23, inH + Math.floor(hours))).padStart(2, "0")}:${String(inM).padStart(2, "0")}`, hours, shift: "General", status });
    });
  }
  const leaveTypes = [
    { name: "Casual leave", code: "CL", annualQuota: 12, carryForward: "No", paid: "Paid" }, { name: "Sick leave", code: "SL", annualQuota: 10, carryForward: "No", paid: "Paid" },
    { name: "Earned leave", code: "EL", annualQuota: 18, carryForward: "Yes", paid: "Paid" }, { name: "Comp off", code: "CO", annualQuota: 6, carryForward: "No", paid: "Paid" },
    { name: "Loss of pay", code: "LOP", annualQuota: 0, carryForward: "No", paid: "Unpaid" },
  ].map((l) => ({ ...base, id: id("lt"), ...l })) as SeedData["leaveTypes"];
  const leaveRequests = Array.from({ length: 20 }, (_, i) => {
    const e = i < 3 ? employees[i] : r.pick(employees);
    const from = addDays(now, r.int(-25, 20)); const days = r.int(1, 4);
    return { ...base, id: id("lv"), employeeCode: e.code, employeeName: nameOf(e), leaveType: r.pick(["Casual leave", "Sick leave", "Earned leave"]), fromDate: d(from), toDate: d(addDays(from, days - 1)), days, reason: r.pick(["Family function", "Not feeling well", "Personal work", "Travel", "Medical appointment"]), status: (i < 7 ? "Pending" : i < 15 ? "Approved" : i < 18 ? "Rejected" : "Cancelled") as "Pending" | "Approved" | "Rejected" | "Cancelled" };
  });

  /* ---------- compensation & payroll ---------- */
  const salaryStructures = [
    { ...base, id: id("ss"), name: "Standard", basicPct: 40, hraPct: 20, specialPct: 40, pfPct: 12, ptMonthly: 200, status: "Active" as const },
    { ...base, id: id("ss"), name: "Leadership", basicPct: 50, hraPct: 20, specialPct: 30, pfPct: 12, ptMonthly: 200, status: "Active" as const },
    { ...base, id: id("ss"), name: "Interns", basicPct: 60, hraPct: 0, specialPct: 40, pfPct: 0, ptMonthly: 0, status: "Draft" as const },
  ];
  const ctcRecords = employees.map((e) => ({ ...base, id: id("ctc"), employeeCode: e.code, employeeName: nameOf(e), structure: e.employmentType === "Intern" ? "Interns" : e.ctc > 1800000 ? "Leadership" : "Standard", annualCtc: e.ctc, effectiveFrom: d(subMonths(now, r.int(1, 14))), revisionReason: r.pick(["Annual revision", "Joining CTC", "Promotion", "Market correction"]) }));
  const payrollRuns: PayrollRun[] = [2, 1].map((back) => {
    const m = subMonths(now, back);
    const payslips = employees.filter((e) => e.status !== "Exited").map((e) => calcPayslip(e, 22 - (r.next() < 0.1 ? 1 : 0), 22));
    return {
      ...base, id: id("pr"), month: format(m, "yyyy-MM"), period: format(m, "MMMM yyyy"), employees: payslips.length,
      gross: payslips.reduce((s, p) => s + p.gross, 0), deductions: payslips.reduce((s, p) => s + p.totalDeductions, 0), netPay: payslips.reduce((s, p) => s + p.netPay, 0),
      status: back === 2 ? "Locked" : "Approved", payslips,
    };
  });

  /* ---------- loans ---------- */
  const loanPolicies = [
    { ...base, id: id("lp"), name: "Salary advance", maxMultipleOfSalary: 1, maxTenureMonths: 3, interestRate: 0, minServiceMonths: 3, maxEmiPctOfNet: 40, status: "Active" as const },
    { ...base, id: id("lp"), name: "Personal loan", maxMultipleOfSalary: 4, maxTenureMonths: 24, interestRate: 8, minServiceMonths: 12, maxEmiPctOfNet: 35, status: "Active" as const },
    { ...base, id: id("lp"), name: "Emergency medical", maxMultipleOfSalary: 3, maxTenureMonths: 18, interestRate: 0, minServiceMonths: 6, maxEmiPctOfNet: 40, status: "Active" as const },
  ];
  const loanApplications = Array.from({ length: 10 }, (_, i) => {
    const e = i === 0 ? employees[0] : r.pick(employees); const pol = r.pick(loanPolicies);
    const amount = Math.round(Math.min(e.ctc / 12 * pol.maxMultipleOfSalary, r.int(25000, 300000)) / 1000) * 1000;
    const tenure = Math.min(pol.maxTenureMonths, r.pick([3, 6, 12, 18]));
    const status = (["Pending", "Pending", "Approved", "Active", "Active", "Rejected", "Closed"] as const)[i % 7];
    return { ...base, id: id("loan"), employeeCode: e.code, employeeName: nameOf(e), policy: pol.name, amount, tenureMonths: tenure, interestRate: pol.interestRate, emi: Math.round(calcEmi(amount, pol.interestRate, tenure)), purpose: r.pick(["Medical", "Home repair", "Education", "Wedding", "Relocation"]), appliedOn: d(subDays(now, r.int(2, 120))), status, paidInstallments: status === "Active" ? r.int(1, Math.max(1, tenure - 1)) : status === "Closed" ? tenure : 0 };
  });

  /* ---------- performance & promotions ---------- */
  const appraisals = employees.slice(0, 20).map((e, i) => {
    const self = r.int(3, 5), mgr = r.int(2, 5);
    return { ...base, id: id("apr"), employeeCode: e.code, employeeName: nameOf(e), cycle: "H1 2026", selfRating: self, managerRating: mgr, finalRating: +((self + mgr * 2) / 3).toFixed(1), status: (["Self review", "Manager review", "Calibrated", "Closed"] as const)[i % 4] };
  });
  const goals = Array.from({ length: 15 }, (_, i) => ({ ...base, id: id("goal"), employeeName: nameOf(i < 3 ? employees[0] : r.pick(employees)), title: r.pick(["Reduce TAT by 20%", "Ship credit-score v2", "Close 40 accounts", "Improve CSAT to 4.6", "Automate payroll reconciliation", "Hire 5 engineers"]), weight: r.pick([10, 20, 25, 30]), progress: r.int(10, 100), dueDate: d(addDays(now, r.int(10, 120))), status: (["On track", "At risk", "Completed"] as const)[i % 3] }));
  const promotions = Array.from({ length: 8 }, (_, i) => {
    const e = r.pick(employees); const pct = r.pick([8, 10, 12, 15, 20]);
    return { ...base, id: id("pro"), employeeCode: e.code, employeeName: nameOf(e), fromDesignation: e.designation, toDesignation: `Senior ${e.designation.replace("Senior ", "")}`, currentCtc: e.ctc, incrementPct: pct, newCtc: Math.round(e.ctc * (1 + pct / 100)), effectiveFrom: d(addDays(now, r.int(5, 60))), status: (["Proposed", "Proposed", "Approved", "Applied", "Rejected"] as const)[i % 5] };
  });

  /* ---------- workflows ---------- */
  const workflows = [
    { name: "Leave approval reminder", description: "Remind the manager if a leave request is pending.", trigger: "leave.created", conditions: [{ field: "days", operator: "greater_than", value: "0" }], actions: [{ type: "notify", target: "Reporting manager", message: "A leave request needs your approval.", delayHours: 0 }, { type: "escalate", target: "HR Manager", message: "Leave pending for 48 hours.", delayHours: 48 }] },
    { name: "High-value expense review", description: "Send claims above ₹10,000 to Finance.", trigger: "expense.created", conditions: [{ field: "amount", operator: "greater_than", value: "10000" }], actions: [{ type: "create_task", target: "Finance Admin", message: "Review high-value expense claim.", delayHours: 0 }] },
    { name: "New joiner onboarding", description: "Create onboarding tasks for every new employee.", trigger: "employee.joined", conditions: [], actions: [{ type: "create_task", target: "IT", message: "Set up laptop and email.", delayHours: 0 }, { type: "send_email", target: "New employee", message: "Welcome to the team!", delayHours: 0 }] },
    { name: "Daily attendance follow-up", description: "Follow up with employees who missed check-in.", trigger: "schedule.daily", conditions: [{ field: "status", operator: "equals", value: "Absent" }], actions: [{ type: "notify", target: "Employee", message: "You haven't checked in today.", delayHours: 0 }] },
  ].map((w, i) => ({ ...base, id: id("wf"), ...w, enabled: i !== 3, runs: r.int(5, 60), lastRun: subDays(now, r.int(0, 4)).toISOString() })) as SeedData["workflows"];
  const workflowLogs = Array.from({ length: 12 }, (_, i) => { const w = workflows[i % workflows.length]; return { ...base, id: id("wfl"), createdAt: subDays(now, i).toISOString(), workflowId: w.id, workflowName: w.name, trigger: w.trigger, result: (i % 6 === 5 ? "Skipped" : "Success") as "Success" | "Skipped", detail: i % 6 === 5 ? "Conditions not met" : `${w.actions.length} action(s) executed` }; });
  const followUps = Array.from({ length: 10 }, (_, i) => ({ ...base, id: id("fu"), title: r.pick(["Approve pending leave", "Collect missing PAN", "Review expense claim", "Complete probation review", "Return laptop"]), assignee: r.pick(["Kiran Shah", "Priya Nair", "Rahul Verma", "Vikram Singh"]), dueDate: d(addDays(now, r.int(-3, 10))), source: r.pick(["Leave approval reminder", "High-value expense review", "Manual"]), priority: (["Low", "Medium", "High"] as const)[i % 3], status: (i < 6 ? "Open" : i < 8 ? "Done" : "Escalated") as "Open" | "Done" | "Escalated" }));

  /* ---------- engagement, expenses, assets, helpdesk, training, exit ---------- */
  const announcements = [
    ["Diwali celebrations on Friday", "Join us at 4 pm in the cafeteria for sweets and games.", "Event"], ["Updated leave policy", "Earned leave can now be carried forward up to 30 days.", "Policy"],
    ["Welcome our new joiners", "Please welcome 4 new colleagues joining Engineering and Sales this week.", "Celebration"], ["Payroll cut-off reminder", "Submit reimbursements by the 25th to include them in this month’s payroll.", "General"],
    ["Health check-up camp", "Free annual health check-up for all employees on the 18th.", "Event"], ["Work anniversary shout-outs", "Congratulations to everyone celebrating 1, 3 and 5 years with us!", "Celebration"],
  ].map(([t, b, c], i) => ({ ...base, id: id("ann"), title: t, body: b, category: c as "General" | "Policy" | "Event" | "Celebration", audience: "All employees", publishedOn: d(subDays(now, i * 3)), status: (i === 5 ? "Draft" : "Published") as "Published" | "Draft", likes: r.int(3, 48) }));
  const expenses = Array.from({ length: 18 }, (_, i) => { const e = i < 2 ? employees[0] : r.pick(employees); return { ...base, id: id("exp"), employeeCode: e.code, employeeName: nameOf(e), category: r.pick(["Travel", "Food", "Internet", "Client meeting", "Training"]), amount: r.int(4, 160) * 100, date: d(subDays(now, r.int(1, 40))), description: r.pick(["Cab to client office", "Team lunch", "Broadband bill", "Conference ticket", "Hotel stay"]), status: (["Submitted", "Submitted", "Approved", "Reimbursed", "Rejected"] as const)[i % 5] }; });
  const assets = Array.from({ length: 20 }, (_, i) => { const assigned = i % 4 !== 0; return { ...base, id: id("ast"), tag: `${org.code}-AST-${String(i + 1).padStart(3, "0")}`, name: r.pick(["MacBook Air M2", "Dell Latitude 5440", "iPhone 14", "Dell 24\" monitor", "Logitech headset"]), category: r.pick(["Laptop", "Mobile", "Monitor", "Accessory"]), serialNo: `SN${r.int(100000, 999999)}`, assignedTo: assigned ? nameOf(employees[i % employees.length]) : "", purchaseDate: d(subDays(now, r.int(60, 900))), value: r.int(5, 140) * 1000, status: (assigned ? "Assigned" : i % 8 === 0 ? "In repair" : "Available") as "Available" | "Assigned" | "In repair" }; });
  const tickets = Array.from({ length: 14 }, (_, i) => ({ ...base, id: id("tkt"), ticketNo: `HR-${2400 + i}`, employeeName: nameOf(i < 2 ? employees[0] : r.pick(employees)), category: r.pick(["Payroll", "Leave", "IT access", "Policy", "Documents"]), subject: r.pick(["Payslip mismatch", "Leave balance not updated", "Need salary certificate", "Email access issue", "PF transfer query"]), priority: (["Low", "Medium", "High"] as const)[i % 3], assignee: r.pick(["Kiran Shah", "Kavya Iyer", "Sneha Kulkarni"]), status: (["Open", "In progress", "Resolved", "Closed"] as const)[i % 4] }));
  const trainings = [["POSH awareness", "Online"], ["Advanced Excel", "Classroom"], ["Credit risk fundamentals", "Online"], ["Leadership essentials", "Classroom"], ["Information security", "Online"], ["Customer empathy", "Online"], ["React & Next.js", "Online"], ["Negotiation skills", "Classroom"]].map(([t, mode], i) => { const seats = r.int(15, 40); return { ...base, id: id("trn"), title: t, trainer: r.pick(["Internal L&D", "Kiran Shah", "External partner"]), mode: mode as "Online" | "Classroom", startDate: d(addDays(now, r.int(-30, 40))), durationHours: r.pick([2, 4, 8, 16]), seats, enrolled: r.int(5, seats), status: (["Scheduled", "Ongoing", "Completed"] as const)[i % 3] }; });
  const exits = employees.filter((e) => e.status === "Notice").slice(0, 4).concat(employees.slice(-2)).slice(0, 5).map((e, i) => {
    const pending = Math.round(e.ctc / 12 * 0.6), enc = r.int(5, 15) * 2000, rec = r.int(0, 3) * 5000;
    return { ...base, id: id("exit"), employeeCode: e.code, employeeName: nameOf(e), resignationDate: d(subDays(now, r.int(5, 50))), lastWorkingDay: d(addDays(now, r.int(5, 60))), reason: r.pick(["Higher studies", "Better opportunity", "Relocation", "Personal reasons"]), noticeDays: 60, pendingSalary: pending, leaveEncashment: enc, recoveries: rec, fnfAmount: pending + enc - rec, status: (["Initiated", "Clearance", "F&F pending", "Settled"] as const)[i % 4] };
  });
  const settings = [{ ...base, id: id("set"), legalName: `${org.name} Private Limited`, displayName: org.name, address: `${org.city}, India`, timezone: "Asia/Kolkata", currency: "INR", weekStart: "Monday", payrollCutoffDay: 25, probationMonths: 6, noticeDays: 60, leaveYearStart: "January" }];

  return {
    branches, departments, designations, financialYears, employees, jobOpenings, candidates, onboardingTasks,
    shifts, attendance, leaveTypes, leaveRequests, salaryStructures, ctcRecords, payrollRuns, loanPolicies, loanApplications,
    appraisals, goals, promotions, workflows, workflowLogs, followUps, announcements, expenses, assets, tickets, trainings, exits, settings,
  };
}
