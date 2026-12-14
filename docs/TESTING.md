# Testing report

Tested on the production build (`next build` + `next start`) with Chromium via Playwright, at 1440×900 and 390×844.

## Static checks

| Check | Result |
|---|---|
| `npm install` | ✅ installs cleanly |
| `npm run typecheck` (TypeScript strict) | ✅ 0 errors |
| `npm run lint` (next/core-web-vitals) | ✅ 0 warnings, 0 errors |
| `npm run build` | ✅ 38 routes generated |

## Route sweep — 31/31 ✅

Signed in as Super Admin, every module route rendered its page heading with **no uncaught errors or console errors**: dashboard, manager, organization, employees, recruitment, onboarding, attendance, leaves, payroll, compensation, loans, expenses, performance, promotions, training, exit, workflows, announcements, assets, helpdesk, reports, roles, settings, super-admin, organizations, my-profile, my-attendance, my-leaves, my-payslips, my-loans, my-performance. Unauthenticated access redirects to `/login` (middleware).

## Functional tests — 41/41 ✅

| Area | Test |
|---|---|
| Auth | HR Admin login lands on dashboard; Employee login lands on My profile; logout |
| Validation | Empty employee form shows field errors |
| CRUD | Create employee → searchable; edit (toast); delete (confirm) |
| Persistence | Created employee still present after page reload |
| Workflows | New employee creates onboarding follow-up task; new leave pushes notification; manual test run executes |
| Approvals | Leave approved via quick action |
| Org isolation | Announcement created in Digi Loans is not visible in EFundzz |
| Payroll | Process current month → approve → lock; payslip PDF downloads; CSV export downloads |
| Theming | Dark mode applies |
| Role navigation | Payroll Admin, Finance Admin, Dept Manager, Team Leader, HR Manager each see their modules and not others |
| Route guard | Employee opening `/payroll` sees “You don’t have access”; employee sidebar hides Payroll |
| Manager portal | Team Leader sees direct report Ananya Rao |
| Recruitment | Candidate stage actions (move, reject) available |
| Exit | F&F statement PDF downloads |
| Promotions | Applying an approved promotion updates the employee |
| Roles | Permission change saves |
| Platform | New organization created, switchable, auto-seeded with demo data |
| Loans | Admin calculator shows EMI; employee submits loan application through ESS |
| ESS | Payslips listed with PDF; check-in records time |
| Mobile | No horizontal overflow on dashboard and employees; slide-out menu opens |
| Stability | No uncaught page errors across the run |

## Known limitations

- Frontend simulation: auth, permissions and data live in the browser and can be changed by the user. Enforce everything server-side in production.
- Payroll statutory amounts (PF, PT, TDS) and F&F rules are illustrative placeholders.
- Scheduled workflows (`schedule.daily`) run via **Test run**; there is no background scheduler in the browser.
- Emails are simulated as notifications.
