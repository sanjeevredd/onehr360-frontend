/* ============================================================
   Shared domain types for OneHr 360
   ============================================================ */
export type ID = string;
export type ISODate = string;

export type RoleKey =
  | "SUPER_ADMIN" | "HR_ADMIN" | "HR_MANAGER" | "PAYROLL_ADMIN"
  | "FINANCE_ADMIN" | "DEPT_MANAGER" | "TEAM_LEADER" | "EMPLOYEE";

export interface BaseRecord { id: ID; orgId: ID; createdAt: ISODate; updatedAt: ISODate }

export interface Organization {
  id: ID; name: string; code: string; industry: string; city: string;
  gstin: string; email: string; phone: string; plan: "Starter" | "Growth" | "Enterprise";
  status: "Active" | "Suspended"; createdAt: ISODate;
}

export interface DemoUser {
  id: ID; name: string; email: string; password: string; role: RoleKey;
  orgIds: ID[]; employeeCode: string;
}

export interface Session { userId: ID; name: string; email: string; role: RoleKey; orgIds: ID[]; employeeCode: string }

export interface Branch extends BaseRecord { name: string; city: string; state: string; address: string; headCount: number; status: "Active" | "Inactive" }
export interface Department extends BaseRecord { name: string; head: string; costCenter: string; headCount: number; status: "Active" | "Inactive" }
export interface Designation extends BaseRecord { title: string; grade: string; department: string; minCtc: number; maxCtc: number }
export interface FinancialYear extends BaseRecord { label: string; startDate: ISODate; endDate: ISODate; status: "Open" | "Closed" | "Upcoming" }

export interface Employee extends BaseRecord {
  code: string; firstName: string; lastName: string; email: string; phone: string;
  gender: "Male" | "Female" | "Other"; dob: ISODate; joiningDate: ISODate;
  department: string; designation: string; branch: string; managerCode: string;
  employmentType: "Full-time" | "Contract" | "Intern"; status: "Active" | "Probation" | "Notice" | "Exited";
  ctc: number; pan: string; bankAccount: string; city: string;
}

export interface JobOpening extends BaseRecord { title: string; department: string; location: string; openings: number; experience: string; status: "Open" | "On hold" | "Closed"; postedOn: ISODate }
export interface Candidate extends BaseRecord { name: string; email: string; phone: string; position: string; source: string; experience: number; expectedCtc: number; stage: "Applied" | "Screening" | "Interview" | "Offer" | "Hired" | "Rejected"; appliedOn: ISODate }
export interface OnboardingTask extends BaseRecord { employeeName: string; task: string; owner: string; dueDate: ISODate; status: "Pending" | "In progress" | "Done" }
export interface Shift extends BaseRecord { name: string; startTime: string; endTime: string; graceMinutes: number; weeklyOff: string }
export interface AttendanceRecord extends BaseRecord { employeeCode: string; employeeName: string; date: ISODate; checkIn: string; checkOut: string; hours: number; shift: string; status: "Present" | "Late" | "Absent" | "Half day" | "WFH" }
export interface LeaveType extends BaseRecord { name: string; code: string; annualQuota: number; carryForward: "Yes" | "No"; paid: "Paid" | "Unpaid" }
export interface LeaveRequest extends BaseRecord { employeeCode: string; employeeName: string; leaveType: string; fromDate: ISODate; toDate: ISODate; days: number; reason: string; status: "Pending" | "Approved" | "Rejected" | "Cancelled" }
export interface SalaryStructure extends BaseRecord { name: string; basicPct: number; hraPct: number; specialPct: number; pfPct: number; ptMonthly: number; status: "Active" | "Draft" }
export interface CtcRecord extends BaseRecord { employeeCode: string; employeeName: string; structure: string; annualCtc: number; effectiveFrom: ISODate; revisionReason: string }

export interface PayslipLine { label: string; amount: number }
export interface Payslip {
  id: ID; employeeCode: string; employeeName: string; designation: string; department: string;
  monthlyCtc: number; workingDays: number; paidDays: number;
  earnings: PayslipLine[]; deductions: PayslipLine[]; gross: number; totalDeductions: number; netPay: number;
}
export interface PayrollRun extends BaseRecord {
  month: string; period: string; employees: number; gross: number; deductions: number; netPay: number;
  status: "Draft" | "Processed" | "Approved" | "Locked"; payslips: Payslip[];
}

export interface LoanPolicy extends BaseRecord { name: string; maxMultipleOfSalary: number; maxTenureMonths: number; interestRate: number; minServiceMonths: number; maxEmiPctOfNet: number; status: "Active" | "Inactive" }
export interface EmiRow { month: number; dueDate: ISODate; emi: number; principal: number; interest: number; balance: number }
export interface LoanApplication extends BaseRecord {
  employeeCode: string; employeeName: string; policy: string; amount: number; tenureMonths: number; interestRate: number;
  emi: number; purpose: string; appliedOn: ISODate; status: "Pending" | "Approved" | "Rejected" | "Active" | "Closed"; paidInstallments: number;
}

export interface Appraisal extends BaseRecord { employeeCode: string; employeeName: string; cycle: string; selfRating: number; managerRating: number; finalRating: number; status: "Self review" | "Manager review" | "Calibrated" | "Closed" }
export interface Goal extends BaseRecord { employeeName: string; title: string; weight: number; progress: number; dueDate: ISODate; status: "On track" | "At risk" | "Completed" }
export interface Promotion extends BaseRecord { employeeCode: string; employeeName: string; fromDesignation: string; toDesignation: string; currentCtc: number; incrementPct: number; newCtc: number; effectiveFrom: ISODate; status: "Proposed" | "Approved" | "Rejected" | "Applied" }

export type WorkflowTrigger = "leave.created" | "expense.created" | "employee.joined" | "loan.created" | "ticket.created" | "schedule.daily";
export interface WorkflowCondition { field: string; operator: "equals" | "greater_than" | "less_than" | "contains"; value: string }
export interface WorkflowAction { type: "notify" | "create_task" | "escalate" | "send_email" | "auto_approve"; target: string; message: string; delayHours: number }
export interface Workflow extends BaseRecord { name: string; description: string; trigger: WorkflowTrigger; conditions: WorkflowCondition[]; actions: WorkflowAction[]; enabled: boolean; runs: number; lastRun: ISODate | null }
export interface WorkflowLog extends BaseRecord { workflowId: ID; workflowName: string; trigger: WorkflowTrigger; result: "Success" | "Skipped" | "Failed"; detail: string }
export interface FollowUpTask extends BaseRecord { title: string; assignee: string; dueDate: ISODate; source: string; priority: "Low" | "Medium" | "High"; status: "Open" | "Done" | "Escalated" }

export interface Announcement extends BaseRecord { title: string; body: string; category: "General" | "Policy" | "Event" | "Celebration"; audience: string; publishedOn: ISODate; status: "Published" | "Draft"; likes: number }
export interface ExpenseClaim extends BaseRecord { employeeCode: string; employeeName: string; category: string; amount: number; date: ISODate; description: string; status: "Submitted" | "Approved" | "Rejected" | "Reimbursed" }
export interface Asset extends BaseRecord { tag: string; name: string; category: string; serialNo: string; assignedTo: string; purchaseDate: ISODate; value: number; status: "Available" | "Assigned" | "In repair" | "Retired" }
export interface Ticket extends BaseRecord { ticketNo: string; employeeName: string; category: string; subject: string; priority: "Low" | "Medium" | "High"; assignee: string; status: "Open" | "In progress" | "Resolved" | "Closed" }
export interface Training extends BaseRecord { title: string; trainer: string; mode: "Online" | "Classroom"; startDate: ISODate; durationHours: number; seats: number; enrolled: number; status: "Scheduled" | "Ongoing" | "Completed" }
export interface ExitCase extends BaseRecord { employeeCode: string; employeeName: string; resignationDate: ISODate; lastWorkingDay: ISODate; reason: string; noticeDays: number; pendingSalary: number; leaveEncashment: number; recoveries: number; fnfAmount: number; status: "Initiated" | "Clearance" | "F&F pending" | "Settled" }

export interface CompanySettings { id: ID; orgId: ID; legalName: string; displayName: string; address: string; timezone: string; currency: string; weekStart: string; payrollCutoffDay: number; probationMonths: number; noticeDays: number; leaveYearStart: string; createdAt: ISODate; updatedAt: ISODate }
export interface RolePermission { role: RoleKey; modules: string[] }

export interface AppNotification { id: ID; orgId: ID; title: string; body: string; createdAt: ISODate; read: boolean; link?: string }

export interface ListQuery { search?: string; filters?: Record<string, string>; sortBy?: string; sortDir?: "asc" | "desc"; page?: number; pageSize?: number }
export interface ListResult<T> { items: T[]; total: number; page: number; pageSize: number }

/** Map of every org-scoped collection name to its record type. */
export interface CollectionMap {
  branches: Branch; departments: Department; designations: Designation; financialYears: FinancialYear;
  employees: Employee; jobOpenings: JobOpening; candidates: Candidate; onboardingTasks: OnboardingTask;
  shifts: Shift; attendance: AttendanceRecord; leaveTypes: LeaveType; leaveRequests: LeaveRequest;
  salaryStructures: SalaryStructure; ctcRecords: CtcRecord; payrollRuns: PayrollRun;
  loanPolicies: LoanPolicy; loanApplications: LoanApplication;
  appraisals: Appraisal; goals: Goal; promotions: Promotion;
  workflows: Workflow; workflowLogs: WorkflowLog; followUps: FollowUpTask;
  announcements: Announcement; expenses: ExpenseClaim; assets: Asset; tickets: Ticket;
  trainings: Training; exits: ExitCase; settings: CompanySettings;
}
export type CollectionName = keyof CollectionMap;
