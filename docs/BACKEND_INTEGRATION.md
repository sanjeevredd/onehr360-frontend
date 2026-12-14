# Backend integration guide

The UI never calls `mockApi` directly — it imports `api` from **`src/services/apiClient.ts`**. Switching to a real backend means changing that one file.

## 1. Configure

Copy `.env.example` to `.env.local`:

```
NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com
NEXT_PUBLIC_USE_MOCK_API=false
```

## 2. Implement the same contract

`apiClient.ts` already includes:

- `http<T>(method, path, body?, token?)` — typed fetch with error mapping to `ApiError` codes (404 → NOT_FOUND, 403 → FORBIDDEN, 409 → CONFLICT, 400/422 → VALIDATION).
- `restCollection<K>(resource)` — a REST implementation of the standard collection methods using these endpoints:

| Method | HTTP |
|---|---|
| `getAll(orgId, q)` | `GET /orgs/:orgId/:resource?search=&page=&pageSize=&sortBy=&sortDir=&<filters>` → `{ items, total, page, pageSize }` |
| `list(orgId)` | `GET /orgs/:orgId/:resource?all=true` → `T[]` |
| `getById(orgId, id)` | `GET /orgs/:orgId/:resource/:id` |
| `create(orgId, data)` | `POST /orgs/:orgId/:resource` |
| `update(orgId, id, patch)` | `PATCH /orgs/:orgId/:resource/:id` |
| `delete(orgId, id)` | `DELETE /orgs/:orgId/:resource/:id` |

Build a real `api` object with the same shape as `mockApi`, module by module:

```ts
const restApi = {
  ...mockApi,                                  // keep mock for modules not migrated yet
  employees: restCollection<"employees">("employees"),
  leaveRequests: restCollection<"leaveRequests">("leave-requests"),
  payroll: {
    ...restCollection<"payrollRuns">("payroll-runs"),
    process: (orgId: string, month: string) => http("POST", `/orgs/${orgId}/payroll-runs/process`, { month }),
    setStatus: (orgId: string, id: string, status: string) => http("PATCH", `/orgs/${orgId}/payroll-runs/${id}/status`, { status }),
  },
  // …
};
export const api = USE_MOCK ? mockApi : restApi;
```

Because types come from `src/types/index.ts`, TypeScript will flag any contract mismatch.

## 3. Move business rules to the server

These run client-side today for the demo and should be authoritative on the backend:

| Rule | Current location |
|---|---|
| Payroll calculation, statutory deductions, locking | `src/features/payroll/calc.ts`, `mockApi.payroll` |
| Loan EMI, eligibility, EMI-on-lock | `src/features/loans/calc.ts`, `mockApi.payroll.setStatus` |
| Leave balances | `src/features/leaves/balance.ts` |
| Workflow engine (triggers, conditions, actions, logs) | `runWorkflow` / `emit` in `mockApi.ts` |
| Role permissions | `DEFAULT_PERMISSIONS` in `src/config/app.ts` |

## 4. Authentication

Today: `api.auth.login` checks demo users; `features/auth/session.ts` stores the session in localStorage and sets a `zt_session` cookie that `src/middleware.ts` checks.

For production:

1. Return a signed token (httpOnly cookie preferred) from your login endpoint.
2. In `middleware.ts`, verify the token instead of checking cookie presence.
3. Pass the token in `http()` (or rely on the cookie) and enforce **role and organization access on every API call** — the sidebar/route guard is UX only.
4. Replace the forgot/reset password stubs with real email-token flows.

## 5. Multi-tenancy

Every call already includes `orgId`. On the server, scope every query by organization and check the user belongs to it. Organization switching (`tenantSlice.switchOrg`) bumps `dataVersion`, which makes every view refetch.

## 6. Files & PDFs

Payslip and F&F PDFs are generated in the browser (`src/utils/pdf.ts`). In production, generate signed PDFs server-side and return a download URL.
