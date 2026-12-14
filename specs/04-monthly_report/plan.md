# Plan: Monthly report

- Spec: specs/04-monthly_report/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Replace the `getMonthlyReport` stub in `lib/ration-desk.ts` with a report computed from the data Feature 3 already saves; add no new stored keys. Check the `YYYY-MM` month first and throw a clear Error for an impossible month, because the signature returns `MonthlyReport` rather than `Result`, so a throw is the only way to refuse without producing a report; the screen catches it and shows one message. Filter saved rations to the selected month, count distinct CNICs for R22, group those counts by the area saved on each ration for R23 (with every desk area present at 0), sum the saved packages for R24, and list currently registered `eligible` families who were not served in that month for R25, in registration order. Keep the public contract unchanged: `byArea` is filled from `state.areas` with a narrow cast at the return boundary because desk-added areas are not in the `Area` type, and `notServed` holds CNIC lookup keys only while the screen and CSV use `getFamily` plus `maskCnic` for the displayed details. Write the failing Vitest tests first, then the pure display/CSV helpers and the screen.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | Replace the `getMonthlyReport` stub with month validation and the four report sections; no new public method and no new stored key |
| tests/04-monthly_report.test.ts | new | One business test per criterion: R22-a–g, R23-a–e, R24-a–e, R25-a–d |
| tests/04-monthly_report-ui.test.ts | new | One display/CSV test per criterion: R25-e, R26-a–d |
| app/monthly-report/report-view.ts | new | Pure helpers for report rows, masked missed-family rows, CSV text and filename; no React |
| app/monthly-report/page.tsx | new | Month field, Generate, four on-screen report sections, Download CSV and one clear refusal message |
| app/page.tsx | changed | Link to the Monthly report screen |
| app/desk-storage.ts | unchanged | Already saves whatever `getData` returns; the report only reads existing data |

## 3. Data
No new saved keys. The report is derived from the areas, families and ration snapshots Feature 3 already saves.

```ts
// saved desk data (existing shape)
{
  areas: ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir", "Gulshan"],
  families: [ /* Family records: full CNIC, current status, current area */ ],
  distributions: [
    {
      slip: "1",
      cnic: "42101-1234567-1",
      name: "Ayesha Khan",
      area: "Naya Nazimabad", // area as it was on the day (E3)
      members: 4,
      date: "2026-12-05",
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }
    }
  ],
  stock: { /* unchanged */ },
  nextSlip: 2
}

// value returned by getMonthlyReport("2026-12")
{
  familiesServed: 1,
  byArea: {
    "Naya Nazimabad": 1, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0, Gulshan: 0
  },
  stockUsed: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
  notServed: ["42101-2345678-2"]
}
```

`familiesServed` counts distinct CNICs whose saved ration date falls inside the month. `byArea` starts from every desk area (the five pre-loaded areas plus any added via A2), uses the area saved on the ration, and is always zero-filled; the extra desk-added key is written at runtime and the declared `Record<Area, number>` type is kept by a narrow cast at the return boundary, so no type or signature changes. `stockUsed` sums the saved packages of that month's rations with all five items present at 0. `notServed` holds full CNICs only as lookup keys in registration order, matching how `Family` and `DistributionRecord` already keep CNICs; the screen and CSV resolve each key through `getFamily` and write `maskCnic(...)` so a full CNIC is never shown or written out. R25 uses current status and current family details, per the approved assumption that no registration date is stored.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| getMonthlyReport(month) | month text | `MonthlyReport`; throws a clear Error for an invalid month | R22, R23, R24, R25, R10 |
| isValidMonth(month) (internal) | month text | boolean for `YYYY-MM` with month 01–12 | R10, R22-g, R26-d |
| rationsInMonth(state, month) (internal) | desk state, month | saved rations whose date is in the month | R22, R23, R24, R18 |
| servedCnics(rations) (internal) | month's rations | unique served CNICs | R22, R18 |
| countByArea(state, rations) (internal) | desk areas, month's rations | a count for every desk area, including 0 | R23, A1–A4 |
| totalUsed(rations) (internal) | month's rations | zero-filled quantities for all five items | R24, R13 |
| missedEligible(state, served) (internal) | desk state, served CNICs | current eligible CNICs not served, in registration order | R25, R8 |
| toReportRows(report) (UI helper) | report | summary, area and item rows | R22, R23, R24, R26-b |
| toMissedFamilyRows(report, desk) (UI helper) | report, desk | name, masked CNIC, area and phone rows | R25-e, R9 |
| toCsv(report, rows, month) (UI helper) | report and rows | one CSV text with the four sections | R26-a–c, R9 |
| reportFilename(month) (UI helper) | month | `ration-report-YYYY-MM.csv` | R26-a |
| getAreas(), getFamily(), getFamilies() | none / CNIC / none | existing desk data | R23-e, R25, A2 |

`getMonthlyReport` already exists with this exact signature, so no new exported function or signature change is needed; the internal rule helpers are not exported, and the UI helpers are pure so they can be tested in Node. No year range, date range or extra export is added: a valid future month simply yields zeros and the current eligible list, as the spec requires.

## 5. Screens
- **Monthly report:** a `YYYY-MM` month field and a Generate button. The result shows four sections: summary (month and families served), families per area (every desk area, including 0), items used (all five items with kg for flour/rice/sugar/daal and litres for oil), and missed eligible families (name, masked CNIC, area, phone). A Download button saves one CSV named `ration-report-YYYY-MM.csv` with the same four sections. An invalid month shows one clear message, no report and no Download. No full CNIC is ever rendered or written to the CSV: every CNIC goes through `maskCnic`.
- **Home:** add a Monthly report link next to Families, Areas, Stock and Distribution.
- Verification is manual because Vitest has no DOM setup: check a valid month with served and missed families, a month with no distributions, an added area shown at 0, masked CNICs on screen and in the downloaded CSV, the exact filename, and an invalid month showing a clear message with no report or download.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R22-a two December families count as two served | R22-a | tests/04-monthly_report.test.ts |
| R22-b a 1 December ration is counted | R22-b | tests/04-monthly_report.test.ts |
| R22-c a 31 December ration is counted | R22-c | tests/04-monthly_report.test.ts |
| R22-d a 30 November ration is not counted in December | R22-d | tests/04-monthly_report.test.ts |
| R22-e a 1 January 2027 ration is not counted in December 2026 | R22-e | tests/04-monthly_report.test.ts |
| R22-f an empty month reports 0 families served | R22-f | tests/04-monthly_report.test.ts |
| R22-g month "2026-13" is refused with a clear message and no report | R22-g | tests/04-monthly_report.test.ts |
| R23-a counts are grouped by area with unused areas at 0 | R23-a | tests/04-monthly_report.test.ts |
| R23-b an empty month shows all five pre-loaded areas at 0 | R23-b | tests/04-monthly_report.test.ts |
| R23-c one Korangi ration shows 1 there and 0 elsewhere | R23-c | tests/04-monthly_report.test.ts |
| R23-d one family counts once in its area | R23-d | tests/04-monthly_report.test.ts |
| R23-e an added area appears at 0 beside the pre-loaded areas | R23-e | tests/04-monthly_report.test.ts |
| R24-a one Small and one Large ration total both packages | R24-a | tests/04-monthly_report.test.ts |
| R24-b an empty month shows 0 for all five items | R24-b | tests/04-monthly_report.test.ts |
| R24-c one Small ration shows exactly the Small amounts | R24-c | tests/04-monthly_report.test.ts |
| R24-d a 30 November ration adds nothing to December usage | R24-d | tests/04-monthly_report.test.ts |
| R24-e a 1 December Small ration shows the Small amounts | R24-e | tests/04-monthly_report.test.ts |
| R25-a an eligible family who missed is listed; served and review families are not | R25-a | tests/04-monthly_report.test.ts |
| R25-b a not-eligible family is excluded | R25-b | tests/04-monthly_report.test.ts |
| R25-c all eligible served gives an empty missed list | R25-c | tests/04-monthly_report.test.ts |
| R25-d two eligible families who missed are both listed in registration order | R25-d | tests/04-monthly_report.test.ts |
| R25-e the missed entry shows name, masked CNIC, area and phone with no full CNIC | R25-e | tests/04-monthly_report-ui.test.ts |
| R26-a the CSV is named ration-report-2026-12.csv and holds that month's report | R26-a | tests/04-monthly_report-ui.test.ts |
| R26-b the CSV includes summary, by-area, item-usage and missed-family values | R26-b | tests/04-monthly_report-ui.test.ts |
| R26-c the CSV masks the missed CNIC and omits the full CNIC | R26-c | tests/04-monthly_report-ui.test.ts |
| R26-d month "2026-00" is refused with a clear message and produces no CSV | R26-d | tests/04-monthly_report-ui.test.ts |

## 7. Risks
- **Contract tension, invalid month:** `getMonthlyReport` returns `MonthlyReport`, not `Result`, so refusal must be a thrown clear Error; returning a zero-filled report would break R10, R22-g and R26-d. The screen catches the Error and shows no report and no CSV.
- **Contract tension, byArea type:** `Area` covers only the five pre-loaded areas, but R23-e and A2 require desk-added areas. Build the record from `state.areas` and use a narrow cast only at the return boundary; do not change the public type.
- **Contract tension, notServed:** the field is `string[]`, so it cannot hold the R25 display details. Keep CNIC lookup keys there, resolve them with `getFamily`, and mask every displayed or written CNIC with `maskCnic` (R25-e, R26-c).
- **Month boundaries:** use the saved ration date's `YYYY-MM` prefix with day 1 and the last day included; R22-b–e and R24-d/e guard the edges, and a valid future month stays accepted with zeros.
- **Unique families:** count distinct CNICs with a Set so a damaged save with two rations for one family cannot inflate R22/R23; R22-a and R23-d guard this alongside R18.
- **Area source:** R23 uses the area saved on the ration (E3), while R25 shows the family's current details; a later correction must not move a served family between areas. R23-a/d/e guard the counts, and this is checked in the manual screen review.
- **Zero fills and units:** every desk area and all five items must appear even with no data; oil uses litres and the other four use kg. R23-b and R24-b guard the zero case, R26-b guards the units and sections.
- **R25 definition and order:** use current status only (exclude review and not-eligible), list in registration order, and do not add a registration date or filter by when a family joined; R25-a–d cover these, following the spec's approved assumption.
- **Saved-data protection:** `readDistributions` already ignores unusable records; the report reads that same list, so no second parser or trust in raw saved values is needed.
- **No UI test runner:** keep display and CSV decisions in pure `report-view` helpers; the four on-screen sections, the download and the refusal are verified manually as listed in section 5.
- **No new rules:** do not add year limits, custom ranges, charts or extra exports beyond the spec; the "Not included" section of the spec stays out of scope.
