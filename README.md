<<<<<<< HEAD
# onehr360-frontend
**Every People. Every Process. One Platform.** A complete workforce management (HRMS)
=======
# OneHr 360

**Every People. Every Process. One Platform.**
A complete workforce management (HRMS) frontend built with Next.js, Material UI and Redux Toolkit. It runs entirely in the browser on a local mock API — no backend required.

> Frontend simulation. Authentication, permissions and payroll figures are for demonstration only. Verify payroll calculations against your payroll policy and applicable law before real use.

---

## Quick start

Requirements: **Node.js 18.17+ (20 LTS recommended)** and npm.

```bash
# 1. Extract the ZIP, then
cd OneHr-360

# 2. Install dependencies
npm install

# 3. Run the development server
npm run dev
```

Open **http://localhost:3000** and sign in with any demo account below.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (next/core-web-vitals) |
| `npm run typecheck` | TypeScript strict check |

## Demo accounts

All passwords: **`Demo@123`**. You can also click a role chip on the login page to fill it in.

| Role | Email | Lands on | Linked employee |
|---|---|---|---|
| Super Admin | superadmin@OneHr.demo | Dashboard | E1008 Arjun Mehta |
| HR Admin | hradmin@OneHr.demo | Dashboard | E1007 Kavya Iyer |
| HR Manager | hrmanager@OneHr.demo | Dashboard | E1006 Kiran Shah |
| Payroll Admin | payroll@OneHr.demo | Dashboard | E1005 Sneha Kulkarni |
| Finance Admin | finance@OneHr.demo | Dashboard | E1004 Vikram Singh |
| Department Manager | deptmanager@OneHr.demo | Dashboard | E1003 Priya Nair |
| Team Leader | teamlead@OneHr.demo | Dashboard | E1002 Rahul Verma |
| Employee | employee@OneHr.demo | My profile | E1001 Ananya Rao |

Every demo user can switch between **Digi Loans**, **EFundzz** and **Demo Technologies** (top-left switcher). Each organization has its own isolated data. The Super Admin can also open organizations created under *Super admin → Organizations*.

Team structure for the manager portal: E1001 reports to E1002 (Team Leader), E1002 reports to E1003 (Department Manager).

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript (strict) · Material UI 5 · Redux Toolkit · React Hook Form · Zod · Recharts · Lucide React · date-fns · jsPDF.

## Project structure

```
src/
├── app/
│   ├── (auth)/          login, forgot-password, reset-password
│   ├── (platform)/      super-admin, organizations
│   ├── (dashboard)/     dashboard, manager, organization, employees (+ [id]), recruitment, onboarding,
│   │                    attendance, leaves, payroll, compensation, loans, performance, promotions,
│   │                    workflows, announcements, expenses, assets, helpdesk, training, exit,
│   │                    reports, roles, settings
│   ├── (employee)/      my-profile, my-attendance, my-leaves, my-payslips, my-loans, my-performance
│   ├── layout.tsx, providers.tsx, globals.css
├── components/
│   ├── common/          ResourcePage (config-driven CRUD), PageHeader, StatCard, StatusChip, States, Tabbed, Person, Icon
│   ├── layout/          AppShell (sidebar, top bar, org switcher, notifications, route guard)
│   ├── tables/          DataTable (search, filters, sort, pagination, CSV export)
│   ├── forms/           FormDialog + Zod schema builder
│   ├── dialogs/         ConfirmDialog
│   └── charts/          Recharts wrappers
├── features/            auth, employees, payroll (calc), attendance, leaves, loans (calc + UI), ess, common
├── services/            mockApi.ts (all mock backend logic), apiClient.ts (backend switch), storage.ts
├── mock-data/seed.ts    deterministic seed data per organization
├── store/               authSlice, tenantSlice, uiSlice, store
├── hooks/  theme/  types/  utils/  config/
└── middleware.ts        redirects signed-out visitors to /login
```

## How data works

- On first visit, each organization is seeded once from `src/mock-data/seed.ts` and saved to **localStorage** (keys prefixed `OneHr360:`).
- Your changes are never overwritten on refresh.
- To start over: account menu → **Reset demo data** (current organization), or clear site data in the browser.

## Documentation

- [docs/MODULES.md](docs/MODULES.md) — every module and what it does
- [docs/MOCK_API.md](docs/MOCK_API.md) — mock API reference and contracts
- [docs/BACKEND_INTEGRATION.md](docs/BACKEND_INTEGRATION.md) — moving to a real backend
- [docs/TESTING.md](docs/TESTING.md) — what was tested and how

## Brand note

"OneHr" and "OneHr 360" are working names. Check domain availability, company-name availability and trademark conflicts before launching under them. Brand values live in `src/config/app.ts` (`BRAND`) and colors in `src/theme/theme.ts`.
>>>>>>> e263a73 (Initial frontend deployment)
