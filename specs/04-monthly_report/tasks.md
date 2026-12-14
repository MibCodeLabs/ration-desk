# Tasks: Monthly report

- Plan: specs/04-monthly_report/plan.md

> Each task takes 30 minutes or less. Write tests before code. Tick [x] only when the check passes.

> Use made-up sample data only. Tests start from a fresh desk and use made-up CNICs, names and phones.

> Tests come first: tasks 1–7 write the failing tests; tasks 8–13 build the implementation and screens.

> Before task 1: create the feature branch and commit the spec, plan and tasks (AGENTS.md §7).

- [x] 1 (R22-a–d): Write the failing tests for two December families, a 1 December ration, a 31 December ration and a 30 November ration | Files: tests/04-monthly_report.test.ts | Done when: the four tests fail because `getMonthlyReport` is still "Not built yet", not because of syntax or import errors.
- [x] 2 (R22-e–g, R10): Write the failing tests for a 1 January 2027 ration, an empty December and month "2026-13" | Files: tests/04-monthly_report.test.ts | Done when: the three tests fail for the expected reasons, with the invalid-month test expecting a clear refusal and no report.
- [x] 3 (R23-a–e, A1–A4): Write the failing tests for grouped counts, all five areas at 0, one Korangi family, no double count, and added area "Gulshan" at 0 | Files: tests/04-monthly_report.test.ts | Done when: the five tests fail because `getMonthlyReport` is still "Not built yet".
- [x] 4 (R24-a–e, R13): Write the failing tests for one Small plus one Large total, all-zero usage, one Small, a 30 November ration and a 1 December Small ration | Files: tests/04-monthly_report.test.ts | Done when: the five tests fail because `getMonthlyReport` is still "Not built yet".
- [x] 5 (R25-a–d, R8): Write the failing tests for an eligible family who missed, served and review exclusions, a not-eligible exclusion, zero missed and two missed in registration order | Files: tests/04-monthly_report.test.ts | Done when: the four tests fail because `getMonthlyReport` is still "Not built yet".
- [x] 6 (R25-e, R9): Write the failing display-helper test for name, masked CNIC, area and phone with no full CNIC | Files: tests/04-monthly_report-ui.test.ts | Done when: the test fails because the missed-family row helper does not exist yet, not because of syntax or import errors.
- [x] 7 (R26-a–d, R9, R10): Write the failing tests for the filename, the four CSV sections and values, a masked CNIC in the CSV and no CSV for month "2026-00" | Files: tests/04-monthly_report-ui.test.ts | Done when: the four tests fail for the expected reasons, not because of syntax or import errors.
- [x] 8 (R22, R23, R10, A1–A4): Build month validation and the first two report sections: distinct served CNICs and counts for every desk area from the saved rations; fill desk-added areas with a narrow cast at the return boundary because `Area` lists only the five pre-loaded areas; leave R24/R25 on a temporary branch | Files: lib/ration-desk.ts | Done when: R22-a–g and R23-a–e pass, including a clear thrown Error for "2026-13" and no report; R24/R25 still fail only at the temporary branch.
- [x] 9 (R24, R13): Sum the saved packages of the selected month into `stockUsed`, with all five items at 0 when unused and no recomputation from current family size | Files: lib/ration-desk.ts | Done when: R24-a–e pass and R25 still fails only at the temporary branch.
- [x] 10 (R25, R8, R9): Build the missed list from currently eligible CNICs not served in the month, in registration order, keeping full CNICs only as lookup keys; remove the temporary branch | Files: lib/ration-desk.ts | Done when: R25-a–d pass, every business test in tests/04-monthly_report.test.ts is green, and no "Not built yet" branch remains in `getMonthlyReport`.
- [x] 11 (R25-e, R26-a–d, R9, R10): Build the pure helpers for missed-family rows with `maskCnic`, summary/area/item rows, one CSV with the four sections and units, the filename, and no CSV for an invalid month | Files: app/monthly-report/report-view.ts | Done when: R25-e and R26-a–d pass and all tests in both files are green.
- [x] 12 (R22–R26, R9, R10): Build the Monthly report screen with a `YYYY-MM` field, Generate, the four on-screen sections and Download CSV; catch the invalid-month error and show one clear message with no report and no download; never render a full CNIC | Files: app/monthly-report/page.tsx | Done when: a manual check shows a valid report with masked details, a downloaded `ration-report-2026-12.csv` holding the same values, and a clear refusal with no CSV for "2026-13".
- [ ] 13 (R22–R26): Add the Monthly report link to the home page | Files: app/page.tsx | Done when: the screen opens from the home page and uses the same saved desk as the other screens.
- [ ] Last (R22–R26, R9, R10, R13, R18, A1–A4): Run `npm test` and `npm run build`, set the spec status to Done, and describe the implemented requirement IDs in the pull request | Files: specs/04-monthly_report/spec.md (status only) | Done when: both commands are green, tasks 1–13 are ticked, no existing test is skipped or weakened, and the PR lists R22–R26 with the cross-cutting rules.
