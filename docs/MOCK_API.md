# Mock API reference

All mock backend logic is in **`src/services/mockApi.ts`**. The UI imports it through **`src/services/apiClient.ts`** as `api`. Every method is `async` and simulates latency.

## Conventions

- Every organization-scoped method takes `orgId` first.
- Records extend `BaseRecord`: `{ id, orgId, createdAt, updatedAt }`.
- `NewRecord<T>` = `T` without the base fields (used for `create`).
- Errors are thrown as `ApiError(code, message)` with `code` ∈ `NOT_FOUND | VALIDATION | FORBIDDEN | CONFLICT | UNKNOWN`. Use `errorMessage(e)` from `apiClient.ts` to show them.

## List queries

```ts
interface ListQuery { search?: string; filters?: Record<string, string>; sortBy?: string; sortDir?: "asc" | "desc"; page?: number; pageSize?: number }
interface ListResult<T> { items: T[]; total: number; page: number; pageSize: number }
```

## Standard collection methods

Available on every collection below:

```ts
api.<collection>.getAll(orgId, query?)        // → ListResult<T>  (search + filters + sort + paging)
api.<collection>.list(orgId)                  // → T[]            (everything, for dropdowns/reports)
api.<collection>.getById(orgId, id)           // → T              (NOT_FOUND if missing)
api.<collection>.create(orgId, data)          // → T              (fires workflow triggers where applicable)
api.<collection>.update(orgId, id, patch)     // → T
api.<collection>.delete(orgId, id)            // → { id }
```

| Collection | Type | Searchable fields | Workflow trigger on create |
|---|---|---|---|
| `branches` | Branch | name, city, state | — |
| `departments` | Department | name, head, costCenter | — |
| `designations` | Designation | title, grade, department | — |
| `financialYears` | FinancialYear | label | — |
| `employees` | Employee | code, names, email, department, designation | `employee.joined` |
| `jobOpenings` | JobOpening | title, department, location | — |
| `candidates` | Candidate | name, email, position, source | — |
| `onboardingTasks` | OnboardingTask | employeeName, task, owner | — |
| `shifts` | Shift | name | — |
| `attendance` | AttendanceRecord | employeeName, employeeCode, date | — |
| `leaveTypes` | LeaveType | name, code | — |
| `leaveRequests` | LeaveRequest | employeeName, code, type, reason | `leave.created` |
| `salaryStructures` | SalaryStructure | name | — |
| `ctcRecords` | CtcRecord | employeeName, code, structure | — |
| `loanPolicies` | LoanPolicy | name | — |
| `loanApplications` | LoanApplication | employeeName, code, policy, purpose | `loan.created` |
| `appraisals` | Appraisal | employeeName, cycle | — |
| `goals` | Goal | employeeName, title | — |
| `promotions` | Promotion | employeeName, toDesignation | — |
| `followUps` | FollowUpTask | title, assignee, source | — |
| `workflowLogs` | WorkflowLog | workflowName, detail | — |
| `announcements` | Announcement | title, body, category | — |
| `expenses` | ExpenseClaim | employeeName, category, description | `expense.created` |
| `assets` | Asset | tag, name, assignedTo, serialNo | — |
| `tickets` | Ticket | ticketNo, employeeName, subject, category | `ticket.created` |
| `trainings` | Training | title, trainer | — |
| `exits` | ExitCase | employeeName, code, reason | — |

## Module-specific methods

```ts
// Auth (demo)
api.auth.login(email, password)              // → Session  | VALIDATION
api.auth.forgotPassword(email)               // → { sent } | NOT_FOUND
api.auth.resetPassword(token, password)      // → { ok }   | VALIDATION

// Platform
api.organizations.getAll() / create(data) / update(id, patch) / delete(id)   // seed orgs can't be deleted (FORBIDDEN)
api.permissions.get() / set(perms) / getSync()

// Payroll (api.payroll also has the standard methods for payroll runs)
api.payroll.process(orgId, "yyyy-MM")        // → PayrollRun (Processed). CONFLICT if Approved/Locked
api.payroll.setStatus(orgId, id, "Approved" | "Locked")  // forward-only; Locked records one EMI per active loan

// Workflows (also standard methods)
api.workflows.run(orgId, id, payload)        // → { result: "Success" | "Skipped", detail }

// Other
api.settings.get(orgId) / update(orgId, patch)
api.notifications.list(orgId) / markRead(orgId, id?)
api.dashboard.summary(orgId)                 // aggregated KPIs and chart series
api.people.byCode(orgId, code) / team(orgId, managerCode)
api.admin.resetDemo(orgId?)                  // wipe and re-seed on next access
```

## Storage

`src/services/storage.ts` wraps localStorage with an in-memory fallback (SSR, private mode, quota errors).

| Key | Contents |
|---|---|
| `OneHr360:orgs` | Organizations |
| `OneHr360:seeded:<orgId>` | Seed version marker (prevents re-seeding) |
| `OneHr360:data:<orgId>:<collection>` | Records |
| `OneHr360:notifications:<orgId>` | Notifications |
| `OneHr360:permissions` | Role permissions |
| `OneHr360:session`, `currentOrgId`, `themeMode` | UI session state |

Seed data comes from `buildSeed(org)` in `src/mock-data/seed.ts` (deterministic per organization).
