# Tasks: Distribution day

- Plan: specs/03-distribution_day/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

> Use made-up sample data only. Tests start from a fresh desk and use made-up CNICs, names and phones.

> Tests come first: tasks 1–11 write the failing tests; tasks 12–19 build the implementation and screens.

- [x] 1 (R16-a–g): Write the failing tests for eligible, review and not-eligible families, including the 8000/8001 and 12000/12001 income limits | Files: tests/03-distribution_day.test.ts | Done when: the seven tests fail because `distribute` is still "Not built yet", not because of syntax or import errors.
- [x] 2 (R17-a–e): Write the failing tests for an unregistered CNIC, a family on another desk, a malformed CNIC and a message with no CNIC | Files: tests/03-distribution_day.test.ts | Done when: the five tests fail because `distribute` is still "Not built yet".
- [x] 3 (R18-a–h): Write the failing tests for first and second ration, December/January, 1/31 December, two families, 2026/2027 December, and a correction that does not reset the month | Files: tests/03-distribution_day.test.ts | Done when: the eight tests fail because `distribute` is still "Not built yet".
- [x] 4 (R18-i–o): Write the failing tests for a review refusal then correction, per-desk limit, invalid/empty/leap-day dates, date before CNIC, and a short-stock refusal then retry | Files: tests/03-distribution_day.test.ts | Done when: the seven tests fail because `distribute` is still "Not built yet".
- [x] 5 (R19-a–f): Write the failing tests for the Small package at the limit and one below/above for flour and rice | Files: tests/03-distribution_day.test.ts | Done when: the six tests fail because `distribute` is still "Not built yet".
- [x] 6 (R19-g–k): Write the failing tests for one below/above for sugar, oil and daal in the Small package | Files: tests/03-distribution_day.test.ts | Done when: the five tests fail because `distribute` is still "Not built yet".
- [x] 7 (R19-l–p): Write the failing tests for the Large package at the limit and one below/above, a Small family checked against Small, and all stock at 0 | Files: tests/03-distribution_day.test.ts | Done when: the five tests fail because `distribute` is still "Not built yet".
- [x] 8 (R20-a–e): Write the failing tests for Small and Large subtraction, two rations, a refused ration, and exact one-package subtraction | Files: tests/03-distribution_day.test.ts | Done when: the five tests fail because `distribute` is still "Not built yet".
- [x] 9 (R21-a–f): Write the failing tests for slip 1, slip 2, a refusal that uses no slip, two desks, January, and reopening | Files: tests/03-distribution_day.test.ts | Done when: the six tests fail because `distribute` is still "Not built yet".
- [x] 10 (R13-a–f, R14-g): Write the failing tests for the package at 1, 4, 5, 20 and 6 members, a Small and Large family on the same day, and a low warning that does not refuse | Files: tests/03-distribution_day.test.ts | Done when: the seven tests fail because `distribute` is still "Not built yet".
- [x] 11 (R15-c–f, E3-a): Write the failing tests for exact Large stock, flour 19, every item at 0, flour 21, and a correction after collection | Files: tests/03-distribution_day.test.ts | Done when: the five tests fail because `distribute` is still "Not built yet".
- [x] 12 (R17, R18 date): Build the real-date check and the family lookup; a registered family still returns the temporary "Not built yet" failure | Files: lib/ration-desk.ts | Done when: R17-a–e and R18-k–n pass; R16 and R18-a–j still fail at the temporary branch, not because of syntax.
- [x] 13 (R16): Build the status check in the approved order, with the two exact messages and no changes on refusal | Files: lib/ration-desk.ts | Done when: R16-a–g pass and R17 tests stay green; R18-a–j still fail at the temporary branch.
- [x] 14 (R18): Build the calendar-month check using saved successful rations, before the stock check | Files: lib/ration-desk.ts | Done when: R18-a–n pass; R18-o still fails because the stock check and success path are not built yet.
- [x] 15 (R13, R19): Build the package choice by family size and the first-short-item check; a ration with enough stock still returns the temporary "Not built yet" failure | Files: lib/ration-desk.ts | Done when: the refusal criteria R19-b, R19-d, R19-f, R19-h, R19-j, R19-m and R19-p pass; accepted R19 cases still fail at the temporary branch.
- [x] 16 (R19, R20, R21, R13, R14-g, R15-c–f): Remove the temporary branch; subtract the package, assign the next slip, save the ration snapshot, and return the package and slip | Files: lib/ration-desk.ts | Done when: all R19, R20, R21-a–e, R13, R14-g and R15-c–f tests pass; R21-f and E3-a still fail because saved data is not wired yet.
- [x] 17 (R21-f, E3-a): Add `distributions` and `nextSlip` to `getData`, load them on reopen, keep old Feature 1/2 saves working, and keep the snapshot unchanged after a correction | Files: lib/ration-desk.ts | Done when: R21-f and E3-a pass and every earlier test stays green.
- [x] 18 (R9, R16–R21): Build the pure display helper and the Distribution screen with CNIC, date, slip, package and one clear refusal message; never render the full CNIC | Files: app/distribution/distribution-view.ts, app/distribution/page.tsx | Done when: manual check shows a successful slip and package with a masked CNIC, each refusal shows one message and no package, stock updates, and the full CNIC never appears in the result.
- [x] 19 (R16–R21): Add the Distribution link to the home page | Files: app/page.tsx | Done when: the Distribution screen opens from the home page and uses the same saved desk as Families, Areas and Stock.
- [x] 20 (R18, R21): Write failing tests for a stale saved slip counter and an unusable saved ration record | Files: tests/03-distribution_day.test.ts | Done when: both tests fail for the expected reasons, not because of syntax or import errors.
- [x] 21 (R18, R21, R9): Harden saved-data loading, add the real home link, and align the documented test filename | Files: lib/ration-desk.ts, app/page.tsx, specs/03-distribution_day/plan.md, specs/03-distribution_day/tasks.md | Done when: all tests pass, `npm run build` succeeds, and the manual UI check is recorded.
- [x] 22 (R22-a, R23-a–c, R24-a): Write failing tests for package reference rows, CNIC input formatting and the native date picker | Files: tests/03-distribution-ui.test.ts | Done when: the tests fail for the expected reasons, not because of syntax or import errors.
- [x] 23 (R22–R24): Export the read-only package table, add display/format helpers, show both package sizes, auto-format CNIC input and use a date picker | Files: lib/ration-desk.ts, app/distribution/distribution-view.ts, app/distribution/page.tsx | Done when: all tests pass, `npm run build` succeeds, and the manual UI check records the new controls.
- [x] Last (R16–R24): Run `npm test` and `npm run build`, set the spec status to Done | Files: specs/03-distribution_day/spec.md (status only) | Done when: both are green, tasks 1–23 are ticked, and no temporary "Not built yet" branch remains in `distribute`.

### Verification note
- `npm test`: 174 tests passed across 5 files.
- `npm run build`: succeeded; the `/distribution` route is generated.
- Manual browser check: the home link opens `/distribution`; a successful ration shows the slip, package and masked CNIC while stock reaches 0; an unregistered CNIC shows one refusal message with no slip or package; reopening the page continues slip numbering; the full CNIC is not shown in the result.
- Manual browser check for input changes: both package tables are visible; `4210112345671` is shown as `42101-1234567-1`; the date control is a native date picker; a successful ration still saves with the chosen date.
