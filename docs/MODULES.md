# Modules

Every list page supports **search, filters, sorting, pagination, CSV export, add/edit with validation, delete with confirmation**, plus the status actions listed below. Data is per organization.

| # | Module | Route | What you can do |
|---|---|---|---|
| A | Dashboard | `/dashboard` | Head count, attendance %, pending approvals, last payroll; attendance trend, department mix, payroll trend; recent leave; quick links |
| B | Organization | `/organization` | Branches, departments, designations (CTC bands), financial years (open / close) |
| C | Employees | `/employees`, `/employees/[id]` | Employee master with PAN / mobile validation; confirm, notice, exit; full profile with compensation, attendance, leave and assets tabs; top-bar search |
| D | Recruitment | `/recruitment` | Job openings (open, hold, close); candidate pipeline Applied → Screening → Interview → Offer → Hired / Rejected, with stage counts |
| E | Onboarding | `/onboarding` | Joiner checklist by owner (HR, IT, Admin…); start / done. New employees also trigger the onboarding workflow |
| F | Attendance & shifts | `/attendance` | Daily register with summary cards, mark/regularise attendance (hours auto-calculated), shifts with grace and weekly off |
| G | Leave | `/leaves` | Requests (approve, reject, cancel; days auto-calculated), leave types and quotas |
| H | Payroll | `/payroll` | Process any month (attendance-based paid days + loan EMIs), approve, lock (locking records one EMI per active loan), payslip register, payslip PDF, CSV |
| I | CTC & compensation | `/compensation` | Employee CTC records with monthly breakdown preview; salary structures (components must total 100%) |
| J | Loans & advances | `/loans` | Applications (approve, reject, disburse, close), repayment schedules, eligibility & EMI calculator with salary-based affordability, loan policies |
| K | Performance | `/performance` | Appraisals (self → manager → calibrated → closed, final rating auto-calculated), goals with progress |
| L | Promotions & increments | `/promotions` | Propose (new CTC auto-calculated), approve/reject, **apply** → updates employee designation & CTC and adds a CTC record |
| M | Workflows | `/workflows` | Visual builder (trigger → conditions → actions), enable/disable, test runs with editable payloads, follow-up tasks (done, escalate), execution log |
| N | Announcements | `/announcements` | Feed with reactions; manage/publish/unpublish (admins) |
| O | Expenses | `/expenses` | Claims: approve, reject, mark reimbursed. Claims over ₹10,000 create a Finance task via workflow |
| P | Assets | `/assets` | Inventory, assign to employee, return, repair, retire |
| Q | HR helpdesk | `/helpdesk` | Tickets with priority; start, resolve, close, reopen |
| R | Training | `/training` | Programs, seat tracking, enrol, start, complete |
| S | Exit & F&F | `/exit` | Exit cases, clearance stages, F&F amount auto-calculated, F&F statement PDF |
| T | Reports | `/reports` | CTC by department, status mix, attendance mix, leave by type, hiring funnel, expenses by category; 7 CSV exports |
| U | Roles & permissions | `/roles` | Role × module matrix; saving updates the sidebar and route guard immediately |
| V | Company settings | `/settings` | Legal details, time zone, currency, payroll cut-off, probation, notice period |
| W | Employee self-service | `/my-*` | Profile (edit contact), check-in/out, leave balances & apply/cancel, payslips + PDF, loan eligibility/apply/schedule, self review & goal progress |
| X | Manager portal | `/manager` | Team list with today’s status, approve/reject team leave and expenses, rate pending appraisals |
| — | Super admin | `/super-admin`, `/organizations` | Cross-tenant stats; create, edit, suspend, delete organizations (new ones are auto-seeded) |

## Default role access

| Role | Modules |
|---|---|
| Super Admin | Everything, including Super admin |
| HR Admin | Everything except Super admin |
| HR Manager | Dashboard, manager portal, employees, recruitment, onboarding, attendance, leave, performance, promotions, training, exit, workflows, announcements, helpdesk, reports, self-service |
| Payroll Admin | Dashboard, employees, attendance, payroll, compensation, loans, reports, announcements, self-service |
| Finance Admin | Dashboard, payroll, compensation, loans, expenses, assets, reports, announcements, self-service |
| Department Manager | Dashboard, manager portal, employees, attendance, leave, performance, promotions, expenses, announcements, self-service |
| Team Leader | Dashboard, manager portal, attendance, leave, performance, announcements, helpdesk, self-service |
| Employee | Self-service, announcements, helpdesk, training |

Change these at `/roles` (stored in the browser) or edit `DEFAULT_PERMISSIONS` in `src/config/app.ts`.

## Seeded sample workflows

1. **Leave approval reminder** — on new leave: notify manager; escalate to HR Manager after 48 h.
2. **High-value expense review** — on new expense > ₹10,000: create a Finance task.
3. **New joiner onboarding** — on new employee: IT task + welcome email.
4. **Daily attendance follow-up** (paused) — scheduled; notify absent employees.

## Demo calculation rules

- **Payroll:** Basic / HRA / Special as % of monthly CTC (from structure), pro-rated by paid days (22 working days; absences and half days reduce paid days). PF 12% of basic capped at ₹15,000, PT ₹200, TDS 5% of gross above ₹50,000 — all **placeholders**.
- **Loans:** standard reducing-balance EMI; eligibility checks service months, amount ≤ policy multiple of monthly CTC, tenure limit, and total EMI ≤ cap % of estimated net pay (78% of monthly CTC).
- **F&F:** pending salary + leave encashment − recoveries.
