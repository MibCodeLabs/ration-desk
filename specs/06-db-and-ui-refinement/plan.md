# Plan: DB addition and UI refinement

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
