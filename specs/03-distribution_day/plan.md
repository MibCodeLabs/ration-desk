# Plan: Distribution day

- Spec: specs/03-distribution_day/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Replace the `distribute` stub in `lib/ration-desk.ts` with the R16–R21 implementation, and leave `getMonthlyReport` as the existing Feature 4 stub. Extend the desk state with saved ration records and a next-slip counter, include both in `getData`, and copy them on load so each desk keeps its own history. Use the existing Feature 2 `PACKAGES` table for R13, the saved family status for R16, and run the checks in the approved order: date, R17, R16, R18, R19. On success save a snapshot of the ration, subtract the package from stock, increase the slip counter, and return `{ slip, package }`; on any refusal return `{ ok: false, error }` before changing anything. Write the failing Vitest tests first, then build the screen and home link.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | ration records, slip counter, real-date check, `distribute`, read-only `PACKAGES` export for the screen; `getMonthlyReport` stays a stub |
| tests/03-distribution_day.test.ts | new | one test per criterion: R16-a–g, R17-a–e, R18-a–o, R19-a–p, R20-a–e, R21-a–f, carried R13-a–f, R14-g, R15-c–f, E3-a |
| tests/03-distribution-ui.test.ts | new | R22-a, R23-a–c and R24-a helper/source checks |
| app/distribution/page.tsx | new | Distribution screen: package reference, auto-formatted CNIC, date picker, give ration, show slip and package or one clear message |
| app/distribution/distribution-view.ts | new | pure display rows for both package sizes, the returned package, masked family details and CNIC input formatting |
| app/page.tsx | changed | link to the Distribution screen |
| app/desk-storage.ts | unchanged | already saves whatever `getData` returns, so the new ration records persist without a storage change |

## 3. Data
```ts
{
  areas: ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"],
  families: [ /* unchanged from Feature 1 */ ],
  stock: { flour: 5, rice: 5, sugar: 2, oil: 2, daal: 2 },
  distributions: [
    {
      slip: "1",
      cnic: "42101-1234567-1",
      name: "Ali Raza",
      area: "Orangi",
      members: 4,
      date: "2026-12-14",
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }
    }
  ],
  nextSlip: 2
}
```
`distributions` holds one snapshot per successful ration. The snapshot keeps the name, area, members, date and package as they were on the day, so E3 and the Feature 4 report do not change when a family is corrected later. `nextSlip` is a whole number starting at 1 and increases only on success. On load, a missing or invalid `nextSlip` falls back to the largest saved slip number plus 1, so a Feature 1 or 2 save opens at 1. The full CNIC is kept only for lookup and the R18 check; the screen masks it. `getData` includes both new keys, so `app/desk-storage.ts` needs no change. `getMonthlyReport` stays a "Not built yet" stub; Feature 4 will read `distributions` later.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| distribute(cnic, date) | CNIC text and date text | `Result<{ slip: string; package: Record<Item, number> }>` or `{ ok: false, error }` | R16, R17, R18, R19, R20, R21 |
| isRealDate(date) (internal) | date text | boolean | R18 date input |
| monthOf(date) (internal) | valid date text | `"YYYY-MM"` | R18 |
| packageFor(members) (internal) | member count | package record | R13 |
| findFamily(state, cnic) (internal) | desk state, CNIC | family or undefined | R17 |
| statusAllowsRation(family) (internal) | family | `ok` or the R16 message | R16 |
| hasRationInMonth(state, cnic, month) (internal) | desk state, CNIC, month | boolean | R18 |
| shortItem(stock, package) (internal) | stock and package | the first short item or undefined | R19 |
| applyRation(state, family, date, package) (internal) | desk state, family, date, package | `{ slip, package }` | R20, R21, E3-a |
| nextSlip(state) (internal) | desk state | slip text | R21 |
| readDistributions(saved) (internal) | saved data | distribution list | E3-a, R21 persistence |
| getStock() | none | current stock | R15, R19, R20 (used by tests and screen) |
| getLowStockItems() | none | low items in the usual item order | R14 |
| getData() | none | saved desk with distributions and nextSlip | E3-a, R21 persistence |
| getMonthlyReport(month) | month text | `MonthlyReport` | Feature 4 only; unchanged stub |
| PACKAGES (read-only export) | none | the approved package table | R13, R19, R22 |
| toAllPackageSizes() (UI helper) | none | rows for both package sizes | R22 |
| formatCnicInput(value) (UI helper) | typed CNIC text | formatted CNIC text | R23 |

`distribute` already exists in `RationDesk` with this exact signature, so no new method signature is needed. The internal rule helpers are not exported and are not part of the contract. `getData` returns `DeskData` (`unknown`), so adding two keys does not change a public signature. The read-only `PACKAGES` export was approved so the UI can show the same amounts used by the rule without duplicating them.

## 5. Screens
- **Distribution:** a package reference for both sizes, a CNIC field that formats typed digits, a native date picker and a Give ration button. On success the screen shows the slip number and the five package amounts, with the family's name, masked CNIC, area and members. On refusal it shows the one clear message and no package or slip. The screen reads stock after each action so the volunteer sees the new quantities. It never renders the full CNIC: after lookup it uses the existing masked family view; the CNIC input is the only place the typed value appears. The screen loads and saves through `app/desk-storage.ts`, and it must not show a ration as successful unless `distribute` returned `ok: true`.
- **Home:** add a Distribution link next to Families, Areas and Stock.
- Verification is manual because Vitest has no DOM setup: check an eligible success, review refusal, not-eligible refusal, unregistered refusal, second same-month refusal, short-stock refusal with unchanged stock, exact-stock success, slip increment, reopening the page, a masked CNIC, both package reference tables, digit-only CNIC formatting and the calendar date picker.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R16-a eligible family is accepted and gets Small | R16-a | tests/03-distribution_day.test.ts |
| R16-b review family is refused before the stock check | R16-b | tests/03-distribution_day.test.ts |
| R16-c not-eligible family is refused before the stock check | R16-c | tests/03-distribution_day.test.ts |
| R16-d income 8000 per person is eligible and accepted | R16-d | tests/03-distribution_day.test.ts |
| R16-e income 8001 per person is review and refused | R16-e | tests/03-distribution_day.test.ts |
| R16-f income 12000 per person is review and refused | R16-f | tests/03-distribution_day.test.ts |
| R16-g income 12001 per person is not eligible and refused | R16-g | tests/03-distribution_day.test.ts |
| R17-a unregistered CNIC is refused before the stock check | R17-a | tests/03-distribution_day.test.ts |
| R17-b registered eligible CNIC is accepted | R17-b | tests/03-distribution_day.test.ts |
| R17-c a family from another desk is unregistered here | R17-c | tests/03-distribution_day.test.ts |
| R17-d the unregistered message contains no CNIC | R17-d | tests/03-distribution_day.test.ts |
| R17-e a malformed CNIC is refused as unregistered | R17-e | tests/03-distribution_day.test.ts |
| R18-a first ration in December gets slip 1 | R18-a | tests/03-distribution_day.test.ts |
| R18-b second ration in the same month is refused before the stock check | R18-b | tests/03-distribution_day.test.ts |
| R18-c December and January rations are both accepted | R18-c | tests/03-distribution_day.test.ts |
| R18-d 1 December and 31 December are the same month | R18-d | tests/03-distribution_day.test.ts |
| R18-e 31 December and 1 January are different months | R18-e | tests/03-distribution_day.test.ts |
| R18-f two families may collect on the same day | R18-f | tests/03-distribution_day.test.ts |
| R18-g December 2026 and December 2027 are different months | R18-g | tests/03-distribution_day.test.ts |
| R18-h a correction does not reset the month | R18-h | tests/03-distribution_day.test.ts |
| R18-i a review refusal does not use up the month | R18-i | tests/03-distribution_day.test.ts |
| R18-j the monthly limit is per desk | R18-j | tests/03-distribution_day.test.ts |
| R18-k 30 February is refused as an invalid date | R18-k | tests/03-distribution_day.test.ts |
| R18-l an empty date is refused | R18-l | tests/03-distribution_day.test.ts |
| R18-m 29 February 2028 is accepted as a leap day | R18-m | tests/03-distribution_day.test.ts |
| R18-n the date is checked before the CNIC | R18-n | tests/03-distribution_day.test.ts |
| R18-o a short-stock refusal does not use up the month | R18-o | tests/03-distribution_day.test.ts |
| R19-a a Small family with exactly Small stock is accepted | R19-a | tests/03-distribution_day.test.ts |
| R19-b flour one below Small refuses the whole ration | R19-b | tests/03-distribution_day.test.ts |
| R19-c flour one above Small is accepted and leaves 1 | R19-c | tests/03-distribution_day.test.ts |
| R19-d rice one below Small refuses the whole ration | R19-d | tests/03-distribution_day.test.ts |
| R19-e rice one above Small is accepted and leaves 1 | R19-e | tests/03-distribution_day.test.ts |
| R19-f sugar one below Small refuses the whole ration | R19-f | tests/03-distribution_day.test.ts |
| R19-g sugar one above Small is accepted and leaves 1 | R19-g | tests/03-distribution_day.test.ts |
| R19-h oil one below Small refuses the whole ration | R19-h | tests/03-distribution_day.test.ts |
| R19-i oil one above Small is accepted and leaves 1 | R19-i | tests/03-distribution_day.test.ts |
| R19-j daal one below Small refuses the whole ration | R19-j | tests/03-distribution_day.test.ts |
| R19-k daal one above Small is accepted and leaves 1 | R19-k | tests/03-distribution_day.test.ts |
| R19-l a Large family with exactly Large stock is accepted | R19-l | tests/03-distribution_day.test.ts |
| R19-m daal one below Large refuses the whole ration | R19-m | tests/03-distribution_day.test.ts |
| R19-n daal one above Large is accepted and leaves 1 | R19-n | tests/03-distribution_day.test.ts |
| R19-o a Small family is checked against Small, not Large | R19-o | tests/03-distribution_day.test.ts |
| R19-p all stock at 0 refuses the ration | R19-p | tests/03-distribution_day.test.ts |
| R20-a a Small ration subtracts the Small amounts | R20-a | tests/03-distribution_day.test.ts |
| R20-b a Large ration subtracts the Large amounts | R20-b | tests/03-distribution_day.test.ts |
| R20-c two Small rations subtract two packages | R20-c | tests/03-distribution_day.test.ts |
| R20-d a refused Large ration deducts nothing | R20-d | tests/03-distribution_day.test.ts |
| R20-e a Small ration subtracts exactly one package | R20-e | tests/03-distribution_day.test.ts |
| R21-a the first ration gets slip 1 | R21-a | tests/03-distribution_day.test.ts |
| R21-b the second ration gets slip 2 | R21-b | tests/03-distribution_day.test.ts |
| R21-c a refusal does not use a slip number | R21-c | tests/03-distribution_day.test.ts |
| R21-d two desks each start at slip 1 | R21-d | tests/03-distribution_day.test.ts |
| R21-e slips do not reset in January | R21-e | tests/03-distribution_day.test.ts |
| R21-f slips continue after the desk is reopened | R21-f | tests/03-distribution_day.test.ts |
| R13-a 1 member gets the Small package | R13-a | tests/03-distribution_day.test.ts |
| R13-b 4 members get Small | R13-b | tests/03-distribution_day.test.ts |
| R13-c 5 members get Large | R13-c | tests/03-distribution_day.test.ts |
| R13-d 20 members get Large | R13-d | tests/03-distribution_day.test.ts |
| R13-e 4 and 5 members on the same day get Small and Large | R13-e | tests/03-distribution_day.test.ts |
| R13-f 6 members get Large | R13-f | tests/03-distribution_day.test.ts |
| R14-g a low-stock warning does not refuse a Large ration | R14-g | tests/03-distribution_day.test.ts |
| R15-c exact Large stock leaves flour 0, not negative | R15-c | tests/03-distribution_day.test.ts |
| R15-d flour 19 refuses the Large ration and stays 19 | R15-d | tests/03-distribution_day.test.ts |
| R15-e exact Large stock leaves every item at 0 | R15-e | tests/03-distribution_day.test.ts |
| R15-f flour 21 leaves flour 1 after a Large ration | R15-f | tests/03-distribution_day.test.ts |
| E3-a a correction after collection keeps the ration and slip | E3-a | tests/03-distribution_day.test.ts |

## 7. Risks
- **Contract safety:** `distribute` already exists with the exact signature, so no new public method is needed. `getData` is typed `unknown`, so the two new keys are safe, but Feature 4 will depend on the `distributions` shape; document it in the pull request.
- **Check order:** a wrong order gives a confusing message. R16-b/c (status before stock with stock at 0), R17-a (unregistered before stock), R18-b (month before stock) and R18-n (date before CNIC) are the guards.
- **Atomic refusal:** do every check before changing anything. Build the package and shortage result first, then save, subtract and increment. R19-b/d/f/h/j/m and R20-d catch a partial deduction.
- **Slip gaps and duplicates:** increase the slip only on success. Store `nextSlip` and fall back to the largest saved slip plus 1. R21-c, R21-e and R21-f cover refusals, month boundaries and reopening.
- **Old saved data:** a Feature 1 or 2 save has no `distributions` or `nextSlip`. Loading must treat it as an empty history with slip 1, and keep `areas`, `families`, `stock` and `rest` untouched.
- **Damaged saved records:** an invalid saved distribution must not break R18 or R21. Ignore unusable entries when reading history; the next-slip fallback keeps numbering safe. This is loading protection, not input validation.
- **E3 snapshot:** store name, area, members, date and package on the ration; never rebuild an old ration from the current family. E3-a covers a correction after collection.
- **CNIC leak:** the saved ration keeps the full CNIC only for lookup and R18. The screen must use the existing masked family view, and refusal messages must contain no CNIC. R17-d and code review catch a leak.
- **Package drift:** use the existing Feature 2 `PACKAGES` constant; do not retype the amounts. R13-a–f and R19-a/o catch a wrong table.
- **Low-warning misuse:** `getLowStockItems` is information only. Only an actual shortage refuses a ration; R14-g catches a block caused by a low warning.
- **Date parsing:** JavaScript `new Date("2026-02-30")` silently rolls over. Use an explicit real-date check that round-trips year, month and day. R18-k, R18-l and R18-m cover impossible, empty and leap-day dates.
- **No UI test runner:** Vitest runs in Node with no DOM. Keep display decisions in the pure `distribution-view` helper and verify the screen manually with the checks in section 5.
- **Feature 4 boundary:** leave `getMonthlyReport` as the "Not built yet" stub. Feature 3 saves the data; it does not build report screens or the CSV.