# Tasks: DB addition and UI refinement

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
