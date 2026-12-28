# Plan: Consolidated features 06-13

- Spec: specs/06-db-and-ui-refinement/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Add PostgreSQL persistence with Drizzle while keeping `lib/ration-desk.ts` as pure business logic. Define one shared normalized Drizzle schema for desk state (desk, areas, families, stock, distributions, next slip), configure Drizzle Kit migrations, add local Docker Postgres + `.env.example`, and add a TypeScript seed script (baseline + clearly marked made-up sample data). Expose DB-backed Next.js Route Handlers that call Drizzle directly (no repository/abstraction layer) and use `createRationDesk` for rule enforcement/state transitions; UI pages call these endpoints instead of localStorage. Then apply the approved UI refinements (digits-only/auto-format inputs, area rename, short-stock details, low-stock row styling, month picker, screen descriptions) with tests first for contract/UI changes.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| package.json | changed | Add Drizzle/pg/dotenv scripts and dependencies (approved install) |
| docker-compose.yml | new | Local PostgreSQL service for development |
| .env.example | new | `DATABASE_URL` examples for local Docker and Neon |
| drizzle.config.ts | new | Drizzle Kit config using `DATABASE_URL` and shared schema |
| db/schema.ts | new | Single shared Drizzle schema (desks/areas/families/stock/distributions/desk_state) |
| db/index.ts | new | Drizzle PostgreSQL client/connection from `DATABASE_URL` |
| db/seed.ts | new | TypeScript seed script: baseline + clearly marked sample/demo data |
| drizzle/ (generated) | new | Drizzle Kit migration files |
| app/api/desk/route.ts | new | DB-backed desk read endpoint (direct Drizzle) |
| app/api/desk/families/route.ts | new | Register/list/correct family actions via API |
| app/api/desk/areas/route.ts | new | Add/rename/list area actions via API |
| app/api/desk/stock/route.ts | new | Add stock / read stock actions via API |
| app/api/desk/distribution/route.ts | new | Distribute action via API |
| app/api/desk/report/route.ts | new | Monthly report read endpoint via API |
| app/desk-storage.ts | changed/removed from UI flow | Replaced by API calls; no localStorage source of truth |
| app/families/page.tsx | changed | DB-backed data flow; CNIC auto-format; digits-only inputs; description |
| app/areas/page.tsx | changed | DB-backed data flow; rename area UI; description |
| app/stock/page.tsx | changed | DB-backed data flow; digits-only qty; low-row styling; description |
| app/distribution/page.tsx | changed | DB-backed data flow; low-row styling; keep CNIC note/date picker; show detailed shortage error |
| app/monthly-report/page.tsx | changed | DB-backed data flow; month picker; description |
| app/globals.css | changed | Low-stock row/label styles and small inline action styles |
| lib/ration-desk.ts | changed | Add `renameArea`; return detailed R19 short-stock message; keep pure/no DB |
| tests/06-db-and-ui-refinement.test.ts | new | Contract tests for R34 rename and R36 detailed short-stock message |
| tests/05-ui-polish-ui.test.ts | changed | UI source assertions for R32/R33/R35/R37/R38/R39 |
| tests/03-distribution_day.test.ts | changed | Update R19/R18 short-stock message expectations to approved R36 text (spec-documented change) |
| specs/01-families/spec.md | changed | Change-log note for approved A4 rename update |
| specs/03-distribution_day/spec.md | changed | Change-log note for approved R19 message-detail update |

## 3. Data
Single shared normalized schema (Drizzle), keyed by desk id for independent desk data.

```ts
desks: { id: text pk, next_slip: integer not null default 1 }

areas: { id serial pk, desk_id fk, name text not null, position integer not null }
  unique(desk_id, name)

families: {
  id serial pk, desk_id fk, name text, cnic text, phone text,
  area_name text, members integer, income integer, status text
}
  unique(desk_id, cnic)
  unique(desk_id, phone)

stock: { desk_id fk, item text, quantity integer not null, pk(desk_id, item) }

distributions: {
  id serial pk, desk_id fk, slip text, cnic text, name text, area_name text,
  members integer, date text, package jsonb
}
  unique(desk_id, slip)
```

Baseline seed (always): desk `default`, 5 preloaded areas in order, stock 0 for flour/rice/sugar/oil/daal.
Sample/demo seed (clearly marked made-up data): a few sample families, stock, and/or distributions using fake CNIC/phone values only.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| renameArea(oldName, newName) | old/new area names | `Result` | R34/A1 |
| distribute(cnic, date) | cnic, date | `Result<{ slip; package }>` | R16-R21; R36 detailed short-stock message |
| loadDeskState(deskId) (server, direct Drizzle) | desk id | DeskData/state | R40/R43/R44 |
| saveDeskState(deskId, data) (server, direct Drizzle) | desk id, DeskData | void/Result | R40/R43/R44 |
| formatCnicInput(value) (UI helper) | typed string | formatted CNIC | R32 |
| digitsOnly(value, maxLen?) (UI helper) | typed string | digits string | R33 |

No repository/abstraction layer; route handlers call Drizzle directly and use `lib/ration-desk.ts`.

## 5. Screens
- **Families:** description + DB-backed list/form; CNIC auto-format/digit limit; phone/members/income digits-only.
- **Areas:** description + add/rename forms; clear success/error.
- **Stock:** description + DB-backed table/form; quantity digits-only; low row red + visible "Running low" label + tooltip; no Warning column.
- **Distribution:** description + DB-backed flow; keeps CNIC privacy note and date picker; low-row stock table; detailed short-stock refusal.
- **Monthly report:** description + month picker (`type="month"`) + DB-backed report/download.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R34-a/b/c/d renameArea behavior and reference updates | R34 | tests/06-db-and-ui-refinement.test.ts |
| R36-a/b/c detailed short-stock refusal with no state change | R36 | tests/06-db-and-ui-refinement.test.ts |
| R32/R33/R35/R37/R38/R39 UI source checks | R32-R39 | tests/05-ui-polish-ui.test.ts |
| R19/R18-o updated short-stock message text (approved spec change) | R36/R19 | tests/03-distribution_day.test.ts |
| Existing Feature 1-4 rules still pass | R1-R26 | existing tests |

## 7. Risks
- DB wiring can break existing client flow: mitigate by keeping `lib/ration-desk.ts` contract and running full tests/build.
- R19 message-text change touches existing tests: only update as required by approved spec (documented in specs/change log).
- Rename may miss references: update both family and distribution records (A1) and test.
- Drizzle install requires approval: request before installing packages.
- Local Docker/Neon not available in CI: keep automated tests independent of live DB; verify DB scripts manually.

## Feature 07 — Login and roles

- Spec: specs/06-db-and-ui-refinement/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

### 1. Approach
Add simple built-in authentication (email + password, hashed with Node `crypto.scrypt`) and role/status access control on top of the existing DB-backed Next.js app. Extend the shared Drizzle schema with `users` and `sessions` tables (per desk) and keep desk business data independent. Add a seeded first admin from environment/config (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, optional name) during DB seed/setup. Add server-side auth helpers that resolve the current session user, enforce verified+role checks for every protected API/action and page, and return clear messages with no action on refusal. 

Keep `lib/ration-desk.ts` pure (no DB/auth/React). For new business-data capabilities, add contract methods only after documenting and getting approval in spec/plan (this change proposes: `removeArea(name)` and a read-only distribution-history method for slip reprint, e.g. `getDistributions()` / equivalent typed read model). Implement area remove in lib with the "no associated rows" rule; slip reprint uses saved distribution snapshots and adds no mutation methods.

UI: add register/sign-in pages, pending/no-access state, signed-in user banner, admin user-management page, and role-aware navigation/actions. Distribution page gets print-after-success and a past-slips history panel with print action. Print uses a print-friendly slip view and browser print CSS.

### 2. Files
| File | New or changed | What it does |
|---|---|---|
| specs/06-db-and-ui-refinement/spec.md | new | Change 2 requirements (this feature) |
| specs/06-db-and-ui-refinement/plan.md | new | How to build Change 2 |
| specs/06-db-and-ui-refinement/tasks.md | new | Task breakdown/checks |
| lib/ration-desk.ts | changed (approved contract addition) | Add `removeArea`; add read-only access to saved distributions for reprint; keep pure |
| lib/auth.ts | new | Pure helpers: password hash/verify, role checks (`canManageUsers`, `canCorrectFamily`, etc.), session expiry helpers |
| db/schema.ts | changed | Add `users`, `sessions` tables; keep desk tables |
| db/index.ts | changed if needed | DB connection reuse (no auth logic) |
| db/desk-db.ts | changed | Seed/ensure desk; load/save desk data including distributions needed for reprint; no role logic |
| db/seed.ts | changed | Seed baseline desk + seeded admin account (env-configured) |
| app/api/auth/register/route.ts | new | Self-register (volunteer+unverified) |
| app/api/auth/login/route.ts | new | Sign in, create session cookie |
| app/api/auth/logout/route.ts | new | Sign out, clear session |
| app/api/auth/me/route.ts | new | Current user/session status |
| app/api/users/route.ts | new | Admin list users / verify / unverify / role change |
| app/api/desk/route.ts | changed | Require auth+role per action; add removeArea/reprint-read actions; server-side enforcement |
| app/desk-storage.ts | changed | Include auth/session fetch helpers; preserve desk actions |
| app/register/page.tsx | new | Self-registration page |
| app/login/page.tsx | new | Sign-in page |
| app/pending/page.tsx | new | Clear pending verification / no access message |
| app/users/page.tsx | new | Admin user management |
| app/distribution/page.tsx | changed | Print slip after success; past slips list + reprint; masked CNIC only |
| app/areas/page.tsx | changed | Remove area action (Supervisor/Admin only in UI; server enforces) |
| app/families/page.tsx | changed | Hide/disable correction for volunteers; server enforces |
| app/monthly-report/page.tsx | changed | Access denied message for unauthorized users |
| app/layout.tsx | changed | Show signed-in user/role/status; nav by role; sign out |
| app/globals.css | changed | Auth/user/print-slip styles; print media rules |
| middleware.ts (or server guards in pages/layout/routes) | new/changed | Protect pages; redirect/show clear sign-in message |
| tests/*.test.ts | changed/new | TDD coverage for auth/roles/area remove/slip reprint |

### 3. Data
Add auth tables (desk-scoped for instance independence):

```ts
users: {
  id serial pk,
  desk_id fk desks.id,
  email text not null,           // normalized/trimmed unique per desk
  password_hash text not null,   // scrypt hash, not plain text
  role text not null,            // 'volunteer' | 'supervisor' | 'admin'
  status text not null,          // 'unverified' | 'verified'
  created_at timestamp/text
}
unique(desk_id, email)

sessions: {
  id text pk,                    // random token
  desk_id fk,
  user_id fk users.id,
  expires_at timestamp/text not null
}
```

Existing desk tables remain source of truth for families/areas/stock/distributions/next slip.
Distribution snapshots already store slip/date/name/cnic/area/members/package; reprint reads these saved rows.

### 4. Contracts / functions (proposed; document before changing signatures)
Existing function signatures remain unchanged. Proposed additions (approved by spec, need explicit contract confirmation before implementation):

| Function | Input | Output | Rules |
|---|---|---|---|
| `removeArea(name)` | area name | `Result` | R68-R69; only if no family/distribution references |
| `getDistributions()` (or `getDistributionHistory()`) | none | saved distribution records (read-only copies) | R71-R73; snapshot for reprint; no mutation |
| `can*` helpers in `lib/auth.ts` | role/status | boolean | R61-R66 permissions |

If implementation uses a differently named read method, update spec/plan/tasks and contract section in AGENTS.md before coding.

### 5. Security / behavior notes
- Passwords hashed with Node crypto `scrypt` + per-user salt; never log/return hashes in UI.
- Session token in HttpOnly cookie; server validates on every protected API/page.
- Default deny: missing/invalid session => no protected action/data.
- Unverified session => clear pending/no-access message; no desk mutation/read except allowed auth state.
- Admin cannot change own role or unverify self (checked by user id).
- Area removal checks both family rows and saved distribution rows in desk state.
- Slip reprint renders masked CNIC and uses saved snapshot only.

### 6. Migration / setup
- Drizzle migration adds `users` and `sessions` tables.
- `.env.example` gains seed admin/session config keys (no real secrets).
- `db:seed` creates baseline desk data and seeded admin when configured.
- Existing desk data remains valid.

### 7. Risks / checks
- Contract change risk: adding `removeArea`/distribution-read method requires explicit approval note before code.
- Avoid exposing full CNIC in any new user/slip/history view.
- Ensure server-side checks cover direct API calls, not only UI.
- Keep `lib/ration-desk.ts` pure.

## Feature 08 — Post-review CNIC response hardening

- Spec: `specs/06-db-and-ui-refinement/spec.md`

### 1. Approach

Keep full CNICs inside the pure business desk and database, but convert protected read responses into browser-safe view models before returning JSON. The browser receives masked CNICs and opaque family references; the server resolves opaque references back to stored CNICs before calling the unchanged business function.

### 2. Work order

1. Confirm the approved spec and record tasks.
2. Add failing tests for:
   - no full CNIC in desk data, distribution history, or report reads;
   - safe family/list views;
   - opaque family reference correction;
   - masked report missed-family rows;
   - preserved pure contract behavior.
3. Add server-side safe view helpers for desk data, distribution history, and monthly reports.
4. Update protected desk read handlers to return safe views.
5. Update the desk API correction action to accept an opaque family reference while preserving direct CNIC correction.
6. Update client loaders and screens to use safe views and opaque family references.
7. Run full tests and build.
8. Mark task tracking complete after verification.

### 3. Files expected to change

- `app/api/desk/route.ts`: use safe read views and resolve family references on correction.
- `app/api/desk-view.ts` (new): safe response mapping and family-reference resolution helpers.
- `app/desk-storage.ts`: client loaders for safe desk data, safe distributions, and safe reports; correction action support.
- `app/families/family-view.ts`: tolerate safe family records and expose family references when present.
- `app/families/page.tsx`: start corrections with a family reference when available.
- `app/monthly-report/report-view.ts`: build missed-family rows from safe or full desk data.
- `app/monthly-report/page.tsx`: use the safe report type.
- `app/distribution/page.tsx`: use safe history records with masked CNICs.
- `tests/08-post-review-cnic-hardening.test.ts` (new): pure safe-view and UI helper tests.
- `tests/auth-routes-db.test.ts`: add DB-backed protected read-response checks.
- `specs/06-db-and-ui-refinement/tasks.md`: task tracking.

### 4. Data and contracts

- No change to `lib/ration-desk.ts` function names, inputs, or outputs.
- Safe family record shape:
  - existing non-CNIC family fields;
  - `maskedCnic`;
  - `familyRef` as an opaque server-generated reference.
- Safe distribution record shape:
  - existing distribution fields except full CNIC;
  - `maskedCnic`.
- Safe report shape:
  - counts, area totals, and stock usage unchanged;
  - `notServed` contains masked CNIC identifiers.
- Opaque family references are resolved only by the protected API against the current desk state.

### 5. Test strategy

- DB-backed route tests verify actual JSON response bodies do not contain full CNICs for desk data, distribution history, and report reads.
- Pure helper tests verify safe view construction and masked report rows.
- Existing pure business tests must remain unchanged and continue passing.
- Source-level UI tests may verify that screens keep masked CNIC display paths and do not render full CNIC fields from safe payloads.

### 6. Risks

- Family references must remain stable across corrections. Use registration order from the desk state.
- Existing direct-CNIC correction callers must keep working.
- Client-side desk creation must still produce stock, area, and status data for all screens.
- Report missed-family lookup must support both full CNIC reports from pure tests and masked reports from the API.

### 7. Verification

- `npm test -- --run`
- `npm run build`
- Confirm no `.skip` or `.only` was added.
- Confirm pure contract tests were not weakened.
- Confirm no complete CNIC appears in protected read-response assertions.

## Feature 09 — Post-review page authorization guards

- Spec: `specs/06-db-and-ui-refinement/spec.md`

### 1. Approach

Add one server-side page guard helper that reads the current session through the existing auth server code and redirects according to authentication, verification status, and allowed role. Apply the guard through nested route-segment layouts so existing page components remain unchanged and current UI source tests continue to pass. Keep API authorization intact as the real enforcement boundary for reads and actions.

### 2. Work order

1. Confirm the approved spec and record tasks.
2. Write failing guard-helper tests for missing session, unverified session, wrong role, and allowed role.
3. Write failing source tests confirming each protected route applies the right guard and that a clear no-access page exists.
4. Implement the shared server guard.
5. Add nested layouts for protected desk pages and the home page guard.
6. Add the no-access page and make it reachable for access-flow recovery.
7. Run full tests and build.
8. Mark task tracking complete after verification.

### 3. Files expected to change

- `app/auth-guard.ts` (new): shared server-side page guard.
- `app/families/layout.tsx` (new): verified desk roles.
- `app/areas/layout.tsx` (new): verified desk roles.
- `app/stock/layout.tsx` (new): verified desk roles.
- `app/distribution/layout.tsx` (new): verified desk roles.
- `app/monthly-report/layout.tsx` (new): verified supervisor/admin.
- `app/users/layout.tsx` (new): verified admin.
- `app/page.tsx`: home page guard using verified desk roles.
- `app/no-access/page.tsx` (new): clear no-access message.
- `proxy.ts`: allow the no-access recovery page.
- `tests/09-post-review-page-guards.test.ts` (new): guard and source tests.
- `specs/06-db-and-ui-refinement/tasks.md`: task tracking.

### 4. Guard behavior

- No current user: redirect to `/login`.
- Current user is unverified: redirect to `/pending`.
- Current user role is not in the allowed list: redirect to `/no-access`.
- Otherwise, return the current user and allow rendering.

Allowed role sets:

| Route | Roles |
|---|---|
| Home, families, areas, stock, distribution | volunteer, supervisor, admin |
| Monthly report | supervisor, admin |
| Users | admin |

### 5. Test strategy

- Unit-test the guard helper by mocking `getCurrentUser` and `redirect`.
- Assert redirect targets and allowed return behavior.
- Source-test that each route layout/page applies the expected role list.
- Source-test that the no-access page has a clear message and that proxy allows it.
- Existing DB-backed API tests remain unchanged and still verify API enforcement.

### 6. Risks

- Nested layouts can be cached during client navigation; direct page requests still run the guard. API guards continue to protect data on every request.
- Guard code must not import client-only APIs.
- `redirect` throws, so mocks must throw a sentinel error to stop guard execution.
- Existing UI source tests depend on page files remaining mostly unchanged; use layouts rather than rewriting page components.

### 7. Verification

- `npm test -- --run`
- `npm run build`
- Confirm no `.skip` or `.only` was added.
- Confirm API authorization tests still pass unchanged.
- Confirm no protected page data is guarded only by client-side hiding.

## Feature 11 — Post-review README status correction

- Spec: `specs/06-db-and-ui-refinement/spec.md`

1. Add spec/plan/tasks.
2. Update README checklist and setup notes.
3. Verify README content and keep tests/build unaffected.
4. Commit docs and fix.

## Feature 12 — Post-review targeted DB writes

- Spec: `specs/06-db-and-ui-refinement/spec.md`

1. Add spec/plan/tasks.
2. Add failing DB-backed tests for targeted persistence behaviors (CNIC correction updates distributions; distribute persists slip/stock atomically; no full rewrite helper used by route).
3. Implement action-specific DB helpers in `db/desk-db.ts`.
4. Update API route to call targeted helpers after successful in-memory rule evaluation.
5. Run tests/build and record verification.

## Feature 13 — Post-review corrections

- Spec: `specs/06-db-and-ui-refinement/spec.md`

1. Add spec/plan/tasks and commit docs before any implementation.
2. Write failing tests first:
   - DB-backed distribute response and slip snapshot checks (R106).
   - Concurrent mutation and correction-snapshot checks (R107, R108).
   - Report selector helper and source checks (R109).
   - User-role API and source checks (R110).
   - Supervisor area permission checks (R111).
   - Tracked-docs secret scan (R112).
3. Implement the distribution snapshot in the desk API route and consume it on the distribution screen (R106).
4. Serialize desk mutations per desk inside the DB transaction and restrict correction writes to the CNIC only (R107, R108).
5. Replace the single month input with year and month selectors while keeping the YYYY-MM contract (R109).
6. Remove admin promotion from the users screen and refuse it in the API (R110).
7. Remove the one-off local DB smoke documentation that contains a literal password (R112); leave supervisor area behavior unchanged and prove it with tests (R111).
8. Run tests and build, record verification, then clean up branch history by squashing status-only commits and dropping the removed smoke docs.

## Feature 14 — Post-review UI and slip fixes

- Spec: `specs/06-db-and-ui-refinement/spec.md`

| File | Change | Purpose |
|---|---|---|
| `app/distribution/distribution-view.ts` | add | `todayIso`, `packageSizeForMembers`, `escapeHtml` pure helpers |
| `app/distribution/page.tsx` | change | Default date after mount, show slip date/size, fix CNIC placeholder, escape printed slip text |
| `app/page.tsx` | change | Filter home cards by role |
| `app/login/page.tsx`, `app/register/page.tsx` | change | Show server error without fixed prefix |
| `README.md` | change | Add live link, remove placeholder comment, fix Change 1 label |
| `tests/14-post-review-ui-fixes.test.ts` | new | One test per criterion R114-a to R117-a |

### Verification

- `npm test` and `npm run build`.

