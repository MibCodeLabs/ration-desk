# Tasks: Consolidated features 06-13

- Plan: specs/06-db-and-ui-refinement/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

> This change includes approved spec updates (A4 rename allowed; R19 refusal message detail). DB work must not add DB code to `lib/ration-desk.ts`.

- [x] 1 (R40–R44,R32–R39): Confirm spec/plan/tasks approved and consistent | Files: specs/06-db-and-ui-refinement/* | Done when: docs are committed before implementation.
- [x] 2 (R34,R36): Write failing contract tests for renameArea and detailed short-stock refusal | Files: tests/06-db-and-ui-refinement.test.ts | Done when: tests fail for expected reason.
- [x] 3 (R34,R36): Implement renameArea + detailed short-stock message in pure lib | Files: lib/ration-desk.ts, tests/03-distribution_day.test.ts (approved message update only) | Done when: R34/R36/affected distribution tests pass.
- [x] 4 (R32,R33,R35,R37,R38,R39): Write/update failing UI tests for input formatting, low-row label, month picker, descriptions, CNIC note | Files: tests/05-ui-polish-ui.test.ts | Done when: tests fail for expected reason.
- [x] 5 (R32-R39): Implement UI refinements (families/areas/stock/distribution/report + css) | Files: app/* pages, app/globals.css | Done when: updated UI tests pass.
- [x] 6 (R40-R42): Add Drizzle/DB infrastructure (deps/config/docker/schema/migrations/seed scripts) | Files: package.json, docker-compose.yml, .env.example, drizzle.config.ts, db/schema.ts, db/index.ts, db/seed.ts, drizzle/* | Done when: config/migrations/seed files exist and typecheck/build unaffected.
- [x] 7 (R43-R44): Wire screens to DB-backed Route Handlers using direct Drizzle (no repo layer) | Files: app/api/desk/*, app pages, remove localStorage source of truth | Done when: app reads/writes DB and existing behavior preserved.
- [x] 8 (R39,R43): Run `npm test` and `npm run build`; record DB/manual smoke notes | Files: specs/06-db-and-ui-refinement/tasks.md | Done when: tests/build green; manual checks noted.
- [x] Last (R32-R44): Mark spec/tasks done after review | Files: specs/06-db-and-ui-refinement/spec.md, specs/06-db-and-ui-refinement/tasks.md, specs/01-families/spec.md, specs/03-distribution_day/spec.md | Done when: docs match delivered behavior.


### Verification note
- `npm test`: 9 files passed, 228 tests passed.
- `npm run build`: passed (includes dynamic `/api/desk` route).
- DB wiring: UI uses `/api/desk` (direct Drizzle on server). `lib/ration-desk.ts` remains pure.
- Manual DB smoke (Docker/Neon connection) was not executed in this session because no running DB/DATABASE_URL was provided; run `docker compose up -d`, set `DATABASE_URL`, run `npm run db:push` (or migrations) and `npm run db:seed`, then `npm run dev`.

## Feature 07 — Login and roles

- Plan: specs/06-db-and-ui-refinement/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

- [x] 1 (R50-R75): Confirm spec/plan scope and contract additions approved (`removeArea`, read-only distribution history for reprint) before code | Files: specs/06-db-and-ui-refinement/*, AGENTS.md (if contract updated) | Done when: docs committed before implementation.
- [x] 2 (R62-R69,R71-R73): Write failing pure-lib tests for role/permission helpers and new desk contract additions (removeArea no-associated-rows, read-only distribution history snapshot) | Files: tests/07-login-and-roles.test.ts (or split files) | Done when: tests fail for expected reason.
- [x] 3 (R67-R69,R71-R73): Implement pure-lib contract additions in `lib/ration-desk.ts` (no React/DB/auth) | Files: lib/ration-desk.ts | Done when: new lib tests pass and existing tests still pass.
- [x] 4 (R50-R61): Write failing API/auth tests for register/login/logout/me, unverified blocking, role enforcement, admin self-protection, seeded admin | Files: tests/*auth*.test.ts | Done when: tests fail for expected reason. (DB-backed route integration tests added in `tests/auth-routes-db.test.ts` using a temporary local Postgres instance.)
- [x] 5 (R50-R61,R75): Add Drizzle auth schema/migration + seed admin setup + auth helpers/routes/sessions | Files: db/schema.ts, db/seed.ts, db/desk-db.ts, lib/auth.ts, app/api/auth/*, app/api/users/*, middleware/guards | Done when: auth tests pass.
- [x] 6 (R56-R69,R71-R72): Protect desk API actions by role/status and add remove-area/reprint-history actions | Files: app/api/desk/route.ts, app/desk-storage.ts, db/desk-db.ts | Done when: server-side enforcement tests pass; no unauthorized data changes.
- [x] 7 (R56,R62-R66,R70-R73): Write failing UI tests for login/register/pending/access denied, role-based controls, print slip and past-slip reprint (masked CNIC) | Files: tests/*ui*.test.ts | Done when: tests fail for expected reason.
- [x] 8 (R50-R56,R62-R66): Build auth pages + layout user/session state + role-aware navigation | Files: app/login/page.tsx, app/register/page.tsx, app/pending/page.tsx, app/layout.tsx, app/globals.css | Done when: auth UI tests pass.
- [x] 9 (R57-R60): Build admin user-management UI | Files: app/users/page.tsx, app/desk-storage.ts | Done when: admin can verify/unverify/change roles; self-change blocked.
- [x] 10 (R67-R73): Update areas/distribution UI for remove area and print/reprint slip history | Files: app/areas/page.tsx, app/distribution/page.tsx, app/globals.css | Done when: remove-area rules enforced; slip print/reprint works; no full CNIC shown.
- [x] 11 (R74,R75): Run full verification (`npm test`, `npm run build`) and update docs/status notes | Files: specs/06-db-and-ui-refinement/tasks.md, spec/plan as needed | Done when: tests/build pass and notes recorded.
- [x] Last (R50-R75): Mark spec/tasks done after review and confirm AGENTS/spec conflicts documented | Files: specs/06-db-and-ui-refinement/spec.md, specs/06-db-and-ui-refinement/tasks.md, AGENTS.md/spec notes as needed | Done when: docs match delivered behavior. (Marked complete in docs for this pass; PR review still required by workflow.)

Notes:
- Contract additions (`removeArea`, `getDistributions`) were approved by user in chat on 2026-12-16 before implementation; keep existing signatures unchanged.
- Workflow note: first small lib test+impl were committed together by mistake; remaining work should follow spec/plan/tasks and test-before-impl where practical.
- Verification: `npm test` passed (11 files, 243 tests). `npm run build` passed. `npm run db:generate` created `drizzle/0000_plain_wrecking_crew.sql`.
- Manual DB/auth smoke not executed here (no DATABASE_URL/seeded admin credentials/session runtime exercised). Before manual run: set `DATABASE_URL`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, run `npm run db:migrate` (or push) and `npm run db:seed`, then test register/login/pending/admin verify/role/area remove/slip reprint flows.

## Feature 08 — Post-review CNIC response hardening

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

> Each task takes 30 minutes or less. Write tests before code. Tick `[x]` only when the check passes.

- [x] 1 (R76-R82): Confirm approved spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed with `post-review-additions-*` prefixes.
- [x] 2 (R76,R78,R82): Write failing DB-backed route tests for no full CNIC in desk data, distribution history, report reads, and opaque family-reference correction | Files: `tests/auth-routes-db.test.ts` | Done when: tests fail for the expected reason before implementation.
- [x] 3 (R77,R79,R81): Write failing pure/helper tests for safe desk views, masked history, masked report rows, and family view behavior | Files: `tests/08-post-review-cnic-hardening.test.ts` | Done when: tests fail for the expected reason before implementation.
- [x] 4 (R76-R79): Implement server-side safe view helpers and wire protected desk reads to them | Files: `app/api/desk-view.ts`, `app/api/desk/route.ts` | Done when: read-response tests pass and role checks still pass.
- [x] 5 (R78): Add opaque family-reference correction support while preserving direct CNIC correction | Files: `app/api/desk/route.ts`, `app/desk-storage.ts` | Done when: valid reference works, invalid reference is refused, direct CNIC remains supported, and role checks pass.
- [x] 6 (R77,R79): Update client loaders and screens to consume safe views | Files: `app/desk-storage.ts`, `app/families/family-view.ts`, `app/families/page.tsx`, `app/distribution/page.tsx`, `app/monthly-report/report-view.ts`, `app/monthly-report/page.tsx` | Done when: helper/UI tests pass and no full CNIC is rendered from safe payloads.
- [x] 7 (R80-R82): Run full verification and update task tracking | Files: `specs/06-db-and-ui-refinement/tasks.md`, `specs/06-db-and-ui-refinement/spec.md` | Done when: `npm test -- --run` and `npm run build` pass, docs match behavior, and no existing tests are skipped or weakened.

### Verification note

- `npm test -- --run`: 13 files passed, 254 tests passed.
- `npm run build`: passed (Next.js 16.5.1 Turbopack).
- Failing tests were confirmed before implementation: missing safe-view module and protected read response containing full CNIC.
- No `.skip` or `.only` was added.
- Existing pure business tests were not weakened or changed to make implementation pass.
- Manual DB smoke for this change was not run; DB-backed route integration tests used a temporary local PostgreSQL instance.

## Feature 09 — Post-review page authorization guards

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

> Each task takes 30 minutes or less. Write tests before code. Tick `[x]` only when the check passes.

- [x] 1 (R83-R91): Confirm approved spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed with `post-review-additions-*` prefixes.
- [x] 2 (R83-R88): Write failing guard-helper tests for missing session, unverified session, wrong role, and allowed roles | Files: `tests/09-post-review-page-guards.test.ts` | Done when: tests fail for the expected reason before implementation.
- [x] 3 (R85,R89-R91): Write failing source tests for protected route guards, no-access page, API enforcement, and reachable access-flow pages | Files: `tests/09-post-review-page-guards.test.ts` | Done when: tests fail for the expected reason before implementation.
- [x] 4 (R83-R85): Implement the shared server-side page guard | Files: `app/auth-guard.ts` | Done when: guard-helper tests pass.
- [x] 5 (R86-R88): Add nested layouts and a home-page guard using the correct role lists | Files: `app/families/layout.tsx`, `app/areas/layout.tsx`, `app/stock/layout.tsx`, `app/distribution/layout.tsx`, `app/monthly-report/layout.tsx`, `app/users/layout.tsx`, `app/page.tsx` | Done when: route guard source tests pass.
- [x] 6 (R90,R91): Add the no-access page and allow it in proxy | Files: `app/no-access/page.tsx`, `proxy.ts` | Done when: no-access and access-flow tests pass.
- [x] 7 (R83-R91): Run full verification and update task tracking | Files: `specs/06-db-and-ui-refinement/tasks.md`, `specs/06-db-and-ui-refinement/spec.md` | Done when: `npm test -- --run` and `npm run build` pass, docs match behavior, and no existing tests are skipped or weakened.

### Verification note

- `npm test -- --run`: 14 files passed, 268 tests passed.
- `npm run build`: passed (Next.js 16.5.1 Turbopack).
- Failing tests were confirmed before implementation: the guard helper module did not exist.
- No `.skip` or `.only` was added.
- Existing API authorization tests were not weakened; protected APIs still enforce verification and roles directly.
- Page guards are additional server-side protection and do not replace API authorization.

## Feature 11 — Post-review README status correction

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

- [x] 1 (R96-R99): Confirm spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed.
- [x] 2 (R96-R99): Update README to reflect implemented auth/change 2 and accurate setup | Files: `README.md` | Done when: checklist/setup match actual project state.
- [x] 3 (R96-R99): Verify and record completion | Files: `specs/06-db-and-ui-refinement/tasks.md` | Done when: README reviewed and docs marked complete.

### Verification note

- README now marks Change 2 and Optional level 3 as complete.
- Setup now mentions local `.env`/seed admin vars and keeps password handling local (no secrets committed).
- `npm run build` passed after README update. Full tests were already green before this doc/status-only change.

## Feature 12 — Post-review targeted DB writes

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

- [x] 1 (R100-R105): Confirm spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed.
- [x] 2 (R101-R104): Write failing DB-backed tests for targeted mutation persistence | Files: `tests/db-targeted-writes.test.ts` | Done when: tests fail for expected reason before implementation.
- [x] 3 (R101-R104): Implement targeted DB mutation helpers | Files: `db/desk-db.ts` | Done when: helpers persist only affected records.
- [x] 4 (R100,R105): Wire API route to targeted helpers | Files: `app/api/desk/route.ts` | Done when: route uses targeted persistence and existing behavior remains.
- [x] 5 (R100-R105): Run tests/build and mark complete | Files: `specs/06-db-and-ui-refinement/tasks.md` | Done when: `npm test -- --run` and `npm run build` pass.

### Verification note

- Added failing DB-backed tests first (`tests/12-post-review-targeted-db-writes.test.ts`) confirming missing targeted mutation helper.
- Implemented `applyDeskMutation()` for targeted inserts/updates (including CNIC-correction distribution sync and atomic distribute stock+slip+nextSlip).
- API route now uses targeted mutations instead of full-desk save after each action.
- `npm test -- --run`: 15 files passed, 270 tests passed.
- `npm run build`: passed.

## Feature 13 — Post-review corrections

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

- [x] 1 (R106-R113): Confirm spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed.
- [x] 2 (R106-R112): Write failing tests for every acceptance criterion | Files: `tests/13-post-review-corrections.test.ts`, `tests/12-post-review-targeted-db-writes.test.ts`, `tests/auth-routes-db.test.ts` | Done when: tests fail for the expected reason.
- [x] 3 (R106): Return a safe family snapshot from distribute and use it for the slip | Files: `app/api/desk/route.ts`, `app/distribution/page.tsx` | Done when: slip tests pass and no full CNIC is exposed.
- [x] 4 (R107,R108): Serialize desk mutations and stop rewriting distribution snapshots | Files: `db/desk-db.ts` | Done when: concurrency and correction tests pass.
- [x] 5 (R109): Add separate year and month selectors to the report screen | Files: `app/monthly-report/page.tsx`, `app/monthly-report/report-view.ts` | Done when: selector tests pass and YYYY-MM is still produced.
- [x] 6 (R110): Remove admin promotion from UI and API | Files: `app/users/page.tsx`, `app/api/users/route.ts` | Done when: role tests pass.
- [x] 7 (R111): Add supervisor area permission tests with no behavior change | Files: `tests/13-post-review-corrections.test.ts`, `tests/auth-routes-db.test.ts` | Done when: supervisor add/rename/remove tests pass.
- [x] 8 (R112): Remove one-off DB smoke docs containing a literal password | Files: `specs/06-db-and-ui-refinement/spec.md` | Done when: no tracked spec, plan or task contains a literal database password or credentials in a connection string.
- [x] 9 (R113): Run tests/build, mark tasks complete and clean branch history | Files: `specs/06-db-and-ui-refinement/tasks.md` | Done when: tests and build pass and history is squashed.

### Verification note

- Wrote failing tests first: 11 checks failed for the expected reasons before implementation.
- `distribute` now returns a masked family snapshot and the slip uses it; no full CNIC is returned.
- Desk mutations hold a row lock for the whole read-modify-write; concurrent stock adds accumulate and concurrent distributions get different slips.
- Corrections update distribution snapshots only when the CNIC changes, and then only the CNIC column.
- Monthly report uses year and month selectors; `toReportMonth` still produces a validated YYYY-MM value. R37 was updated in `specs/06-db-and-ui-refinement/spec.md`.
- Admin promotion was removed from the users screen and refused by the API.
- Supervisor add/rename/remove area checks pass with no behavior change.
- One-off DB-smoke docs containing a literal password were removed.
- `npm test -- --run`: 16 files passed, 284 tests passed.
- `npm run build`: passed.

## Feature 14 — Post-review UI and slip fixes

- Spec: `specs/06-db-and-ui-refinement/spec.md`
- Plan: `specs/06-db-and-ui-refinement/plan.md`

- [x] 1 (R114-R117): Confirm spec/plan/tasks and commit docs before implementation | Files: `specs/06-db-and-ui-refinement/*` | Done when: docs committed.
- [x] 2 (R114-R117): Write failing tests for every acceptance criterion | Files: `tests/14-post-review-ui-fixes.test.ts` | Done when: tests fail for the expected reason.
- [x] 3 (R114,R115): Add `todayIso`, `packageSizeForMembers` and `escapeHtml`; default date, show slip date/size, fix placeholder and escape printed slip HTML | Files: `app/distribution/distribution-view.ts`, `app/distribution/page.tsx` | Done when: R114 and R115 tests pass.
- [x] 4 (R116,R117): Filter home cards by role and remove fixed auth error prefixes | Files: `app/page.tsx`, `app/login/page.tsx`, `app/register/page.tsx` | Done when: R116 and R117 tests pass.
- [x] 5 (R114-R117): Finalize README live link/labels, run tests/build and mark tasks complete | Files: `README.md`, `specs/06-db-and-ui-refinement/tasks.md` | Done when: `npm test` and `npm run build` pass.

### Verification note

- Wrote 7 failing tests first for R114-a to R117-a before any implementation.
- Distribution date defaults to local today after mount; slip shows date and package size; CNIC placeholder matches dashed format; printed slip escapes family name, area, date and masked CNIC.
- Home cards and auth error text match role permissions and server messages.
- README finalized with live app link and accurate Change 1 label; roll no kept redacted.

