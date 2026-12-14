# Tasks: Stock

- Plan: specs/02-stock/plan.md

> Use made-up sample data only. Every test starts from a fresh desk; this feature needs only numbers, so no family CNIC or phone appears in these tests.

> Deferred to Feature 3: R13-a–f, R14-g and R15-c–f need distribution. Do not tick them here. Carry them into the Feature 3 plan, tests and pull request so none is lost.

> Delivery note (task tracking): tasks 1, 3, 5, 7 and 9 wrote the tests before their matching implementation tasks. R12-g passed on the plain addition path after task 4 and remains a guard for the no-upper-limit rule; it does not need the item-name rule. Tasks 1–11 are complete and the spec is `Checked`; the last task waits for the pull request, because `Done` means merged.

- [x] 1 (R11-a, R11-c, R11-d): Write the failing tests for a fresh desk with five zero quantities, two desks keeping separate stock, and a saved desk reopening with the same quantities | Files: tests/02-stock.test.ts | Done when: the tests fail because the stock state and read method are not built, not because of syntax or import errors.
- [x] 2 (R11): Build the per-desk stock record, load it from saved data with missing or invalid values as 0, include it in `getData`, and return a copy from `getStock` in R11 order | Files: lib/ration-desk.ts | Done when: task 1 tests pass, tests/01-families.test.ts and tests/setup.test.ts stay green, and a Feature 1 save with no stock key opens with all five at 0.
- [x] 3 (R11-b, R12-a–f, R12-k, R15-a): Write the failing tests for 1, 0 and 2 flour; 10 plus 5 flour; 2.5 and -1 refused; another item unchanged; adding flour leaving the rest at 0; and a refused addition leaving the quantity unchanged | Files: tests/02-stock.test.ts | Done when: the nine tests fail because `addStock` is not built.
- [x] 4 (R12, R15): Build the `addStock` quantity rule: a whole number above 0, added to the chosen item only, with every value unchanged on refusal | Files: lib/ration-desk.ts | Done when: task 3 tests pass and the other four items still hold their values.
- [x] 5 (R12-g–j, R15-b): Write the failing tests for 1000000 rice, ghee, "Flour", 0 ghee reporting the item first, and five refused additions keeping every item at 0 | Files: tests/02-stock.test.ts | Done when: the four item-name tests fail because the rule is missing and R12-g passes as the no-upper-limit guard.
- [x] 6 (R12, R15): Build the exact item-name check against the five names, keep no upper limit, check the item before the quantity, and leave every value at 0 when an addition is refused | Files: lib/ration-desk.ts | Done when: task 5 tests pass and the task 3 tests stay green.
- [x] 7 (R14-a–f): Write the failing tests for all five items at the threshold, one above, one below, a mixed desk in R11 order, a fresh desk, and adding at the threshold | Files: tests/02-stock.test.ts | Done when: the six tests fail because the low-stock list and thresholds are not built.
- [x] 8 (R14, R13): Add the internal package table, derive the low-stock thresholds from its Large row, and build `getLowStockItems` in R11 order | Files: lib/ration-desk.ts | Done when: task 7 tests pass and the thresholds are not typed a second time.
- [x] 9 (R11-e, R11-f, R14): Build the pure stock display rows: item, label, unit, quantity and low flag in R11 order | Files: app/stock/stock-view.ts, tests/02-stock.test.ts | Done when: a test checks five rows in R11 order, the kg and litres labels, and the low flag at 20 flour and its absence at 21.
- [x] 10 (R11, R12, R14): Build the Stock screen with the five-item table, the low warning, and the add form with an item dropdown and quantity field | Files: app/stock/page.tsx | Done when: manual check: the table lists the five items in order, a fresh desk shows five low marks without an error, 10 flour is accepted, and 0 and 2.5 show one clear message and change nothing.
- [x] 11 (R11–R15): Add the home link to the Stock screen | Files: app/page.tsx | Done when: the Stock screen opens from the home page and loads the same saved desk as Families and Areas.
- [ ] Last (R11–R15): Run `npm test` and `npm run build`, set the spec status to Done | Files: specs/02-stock/spec.md (status only) | Done when: both are green, tasks 1–11 are ticked, and the PR description records R13-a–f, R14-g and R15-c–f as deferred to Feature 3.
