import type { DemoUser, Organization, RoleKey, RolePermission } from "@/types";

export const BRAND = {
  name: "OneHr",
  product: "OneHr360",
  tagline: "Every People. Every Process. One Platform.",
  positioning: "Complete Workforce Management Platform",
};

export const ROLE_LABELS: Record<RoleKey, string> = {
  SUPER_ADMIN: "Super Admin",
  HR_ADMIN: "HR Admin",
  HR_MANAGER: "HR Manager",
  PAYROLL_ADMIN: "Payroll Admin",
  FINANCE_ADMIN: "Finance Admin",
  DEPT_MANAGER: "Department Manager",
  TEAM_LEADER: "Team Leader",
  EMPLOYEE: "Employee",
};
export const ROLES = Object.keys(ROLE_LABELS) as RoleKey[];

export type ModuleKey =
  | "dashboard" | "organization" | "employees" | "recruitment" | "onboarding" | "attendance" | "leaves"
  | "payroll" | "compensation" | "loans" | "performance" | "promotions" | "workflows" | "announcements"
  | "expenses" | "assets" | "helpdesk" | "training" | "exit" | "reports" | "roles" | "settings"
  | "manager" | "ess" | "platform";

export interface NavItem { key: ModuleKey; label: string; href: string; icon: string; group: string }

export const NAV: NavItem[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard", group: "Overview" },
  { key: "manager", label: "Manager portal", href: "/manager", icon: "UsersRound", group: "Overview" },
  { key: "organization", label: "Organization", href: "/organization", icon: "Building2", group: "Core HR" },
  { key: "employees", label: "Employees", href: "/employees", icon: "Users", group: "Core HR" },
  { key: "recruitment", label: "Recruitment", href: "/recruitment", icon: "Briefcase", group: "Core HR" },
  { key: "onboarding", label: "Onboarding", href: "/onboarding", icon: "ClipboardCheck", group: "Core HR" },
  { key: "attendance", label: "Attendance & shifts", href: "/attendance", icon: "CalendarClock", group: "Time" },
  { key: "leaves", label: "Leave", href: "/leaves", icon: "CalendarDays", group: "Time" },
  { key: "payroll", label: "Payroll", href: "/payroll", icon: "Wallet", group: "Pay" },
  { key: "compensation", label: "CTC & compensation", href: "/compensation", icon: "IndianRupee", group: "Pay" },
  { key: "loans", label: "Loans & advances", href: "/loans", icon: "Landmark", group: "Pay" },
  { key: "expenses", label: "Expenses", href: "/expenses", icon: "Receipt", group: "Pay" },
  { key: "performance", label: "Performance", href: "/performance", icon: "Target", group: "Talent" },
  { key: "promotions", label: "Promotions", href: "/promotions", icon: "TrendingUp", group: "Talent" },
  { key: "training", label: "Training", href: "/training", icon: "GraduationCap", group: "Talent" },
  { key: "exit", label: "Exit & F&F", href: "/exit", icon: "DoorOpen", group: "Talent" },
  { key: "workflows", label: "Workflows", href: "/workflows", icon: "Workflow", group: "Operations" },
  { key: "announcements", label: "Announcements", href: "/announcements", icon: "Megaphone", group: "Operations" },
  { key: "assets", label: "Assets", href: "/assets", icon: "Laptop", group: "Operations" },
  { key: "helpdesk", label: "HR helpdesk", href: "/helpdesk", icon: "LifeBuoy", group: "Operations" },
  { key: "reports", label: "Reports", href: "/reports", icon: "BarChart3", group: "Operations" },
  { key: "roles", label: "Roles & permissions", href: "/roles", icon: "ShieldCheck", group: "Admin" },
  { key: "settings", label: "Company settings", href: "/settings", icon: "Settings", group: "Admin" },
  { key: "platform", label: "Super admin", href: "/super-admin", icon: "Globe", group: "Admin" },
  { key: "ess", label: "My profile", href: "/my-profile", icon: "UserRound", group: "Self service" },
];

/**
 * Modules every signed-in role can open regardless of the permission matrix.
 * The home page (calendar, AI search, highlights, feed) is a basic view for all roles;
 * the "dashboard" permission now only controls the admin "Organization insights" section on it.
 */
export const OPEN_MODULES: ModuleKey[] = ["dashboard"];

export const ESS_LINKS = [
  { label: "Profile", href: "/my-profile" },
  { label: "Attendance", href: "/my-attendance" },
  { label: "Leave", href: "/my-leaves" },
  { label: "Payslips", href: "/my-payslips" },
  { label: "Loans", href: "/my-loans" },
  { label: "Performance", href: "/my-performance" },
];

const ALL = NAV.map((n) => n.key);
export const DEFAULT_PERMISSIONS: RolePermission[] = [
  { role: "SUPER_ADMIN", modules: ALL },
  { role: "HR_ADMIN", modules: ALL.filter((k) => k !== "platform") },
  { role: "HR_MANAGER", modules: ["dashboard", "manager", "employees", "recruitment", "onboarding", "attendance", "leaves", "performance", "promotions", "training", "exit", "workflows", "announcements", "helpdesk", "reports", "ess"] },
  { role: "PAYROLL_ADMIN", modules: ["dashboard", "employees", "attendance", "payroll", "compensation", "loans", "reports", "ess", "announcements"] },
  { role: "FINANCE_ADMIN", modules: ["dashboard", "payroll", "compensation", "loans", "expenses", "assets", "reports", "ess", "announcements"] },
  { role: "DEPT_MANAGER", modules: ["dashboard", "manager", "employees", "attendance", "leaves", "performance", "promotions", "expenses", "announcements", "ess"] },
  { role: "TEAM_LEADER", modules: ["dashboard", "manager", "attendance", "leaves", "performance", "announcements", "helpdesk", "ess"] },
  { role: "EMPLOYEE", modules: ["ess", "announcements", "helpdesk", "training"] },
];

/** Route prefix → module key, used by the route guard. */
export const ROUTE_MODULE: { prefix: string; key: ModuleKey }[] = [
  ...NAV.filter((n) => n.key !== "ess").map((n) => ({ prefix: n.href, key: n.key })),
  { prefix: "/organizations", key: "platform" },
  { prefix: "/my-", key: "ess" },
];

export const SEED_ORGS: Organization[] = [
  { id: "org_digi", name: "Digi Loans", code: "DGL", industry: "Lending", city: "Hyderabad", gstin: "36AABCD1234E1Z5", email: "hr@digiloans.demo", phone: "+91 40 4000 1000", plan: "Enterprise", status: "Active", createdAt: "2024-04-01T00:00:00.000Z" },
  { id: "org_efundzz", name: "EFundzz", code: "EFZ", industry: "Fintech", city: "Hyderabad", gstin: "36AAECE5678F1Z2", email: "hr@efundzz.demo", phone: "+91 40 4000 2000", plan: "Growth", status: "Active", createdAt: "2024-07-15T00:00:00.000Z" },
  { id: "org_demo", name: "Demo Technologies", code: "DMT", industry: "IT services", city: "Bengaluru", gstin: "29AAGCD9012H1Z8", email: "hr@demotech.demo", phone: "+91 80 4000 3000", plan: "Starter", status: "Active", createdAt: "2025-01-10T00:00:00.000Z" },
  { id: "org_techwave", name: "TechWave Solutions", code: "TWS", industry: "Software Development", city: "Pune", gstin: "27AACTW3456J1Z3", email: "hr@techwave.demo", phone: "+91 20 4000 4000", plan: "Growth", status: "Active", createdAt: "2024-10-01T00:00:00.000Z"}
];

const ORG_IDS = SEED_ORGS.map((o) => o.id);
export const DEMO_PASSWORD = "Demo@123";
export const DEMO_USERS: DemoUser[] = [
  { id: "u1", name: "Arjun Mehta", email: "superadmin@OneHr.demo", password: DEMO_PASSWORD, role: "SUPER_ADMIN", orgIds: ORG_IDS, employeeCode: "E1008" },
  { id: "u2", name: "Kavya Iyer", email: "hradmin@OneHr.demo", password: DEMO_PASSWORD, role: "HR_ADMIN", orgIds: ORG_IDS, employeeCode: "E1007" },
  { id: "u3", name: "Kiran Shah", email: "hrmanager@OneHr.demo", password: DEMO_PASSWORD, role: "HR_MANAGER", orgIds: ORG_IDS, employeeCode: "E1006" },
  { id: "u4", name: "Sneha Kulkarni", email: "payroll@OneHr.demo", password: DEMO_PASSWORD, role: "PAYROLL_ADMIN", orgIds: ORG_IDS, employeeCode: "E1005" },
  { id: "u5", name: "Vikram Singh", email: "finance@OneHr.demo", password: DEMO_PASSWORD, role: "FINANCE_ADMIN", orgIds: ORG_IDS, employeeCode: "E1004" },
  { id: "u6", name: "Priya Nair", email: "deptmanager@OneHr.demo", password: DEMO_PASSWORD, role: "DEPT_MANAGER", orgIds: ORG_IDS, employeeCode: "E1003" },
  { id: "u7", name: "Rahul Verma", email: "teamlead@OneHr.demo", password: DEMO_PASSWORD, role: "TEAM_LEADER", orgIds: ORG_IDS, employeeCode: "E1002" },
  { id: "u8", name: "Ananya Rao", email: "employee@OneHr.demo", password: DEMO_PASSWORD, role: "EMPLOYEE", orgIds: ORG_IDS, employeeCode: "E1001" },
];

export const DEPARTMENTS = ["Engineering", "Sales", "Operations", "Finance", "Human Resources", "Credit & Risk", "Customer Success", "Marketing"];
export const BRANCHES = ["Hyderabad HQ", "Bengaluru", "Mumbai", "Pune", "Delhi NCR"];
