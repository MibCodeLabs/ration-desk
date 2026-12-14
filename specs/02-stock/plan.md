# Plan: Stock

- Spec: specs/02-stock/spec.md

## 1. Approach
Replace the three "Not built yet" stock methods in `lib/ration-desk.ts` with implementations, and leave distribution and report as stubs for Features 3–4. Keep stock as one whole-number record inside the desk state, copied per desk, and include it in `getData` so a saved desk reopens with its quantities. Define the R13 package table once as an internal constant and derive the R14 thresholds from its Large row, so the warning can never drift from the package the desk hands out. Write the failing Vitest tests first for R11–R12, R14 and the Feature 2 half of R15; R13-a–f, R14-g and the distribution half of R15 stay in Feature 3. The screen uses a pure display helper and the existing load/save storage, so no rules move into `app/`.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | stock state, package table, low-stock thresholds, `addStock`, `getStock`, `getLowStockItems` |
| tests/02-stock.test.ts | new | one test per Feature 2 criterion: R11-a–f, R12-a–k, R14-a–f, R15-a–b |
| app/stock/page.tsx | new | the Stock screen: five quantities, low warning, add-stock form |
| app/stock/stock-view.ts | new | pure display rows: label, unit, quantity, low flag, in R11 order |
| app/page.tsx | changed | link to the Stock screen |

## 3. Data
```ts
{
  areas: ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"],
  families: [ /* unchanged from Feature 1 */ ],
  stock: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }
}
```
Stock is saved in R11 order. Missing items load as 0, so a Feature 1 save with no `stock` key opens as a fresh desk with all five at 0. Saved values that are not non-negative whole numbers are treated as 0 when loading, so a damaged save cannot break R15; this is loading protection, not input validation. `readDeskState` copies the stock record so two desks never share it. The package table and thresholds are module constants, not saved data:
```ts
const PACKAGES = {
  small: { flour: 10, rice: 5,  sugar: 2, oil: 2, daal: 2 },
  large: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
};
const LOW_STOCK_AT = PACKAGES.large; // R14: at or below one Large package
```
`PACKAGES.small` is used by Feature 3; `PACKAGES.large` is used now for R14. There is one source of truth for both.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| addStock(item, quantity) | item name and quantity | `Result`, or `{ ok: false, error }` with the R12 message | R12, R15 |
| getStock() | none | a copy of `Record<Item, number>` with all five items in R11 order | R11, R12-k, R15 |
| getLowStockItems() | none | `Item[]` in R11 order, empty when none is low | R14 |

Internal changes only: `readDeskState` loads and copies `stock`; `PACKAGES` and `LOW_STOCK_AT` are module constants in `lib/ration-desk.ts`; the three `notBuilt` stubs are replaced. No `RationDesk` name or signature changes, so no approval card is needed. `distribute` and `getMonthlyReport` stay explicit "Not built yet" stubs. `getStock` and `getLowStockItems` return new objects/arrays so the screen cannot mutate saved state.

## 5. Screens
- **Stock:** a table of the five items in R11 order, each with its unit (kg or litres) and quantity. Every item whose quantity is at or below its threshold shows a "Running low" mark; a fresh desk therefore shows five marks, which is correct and is not an error. An add form has an item dropdown (the five names only) and a quantity field, with an Add stock button. A successful add updates the table; a refusal shows the one clear message and leaves the table unchanged. The low mark never disables the form or any handout; it is information only. The screen loads and saves through `app/desk-storage.ts`.
- **Home:** add a Stock link next to Families and Areas.
- Verification is manual because Vitest has no DOM setup: check the five-item order, the unit labels, the low marks at 20/21 flour, a successful add, 0 refused, 2.5 refused, and reopening the page.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R11-a a fresh desk has exactly five items, all 0 | R11-a | tests/02-stock.test.ts |
| R11-b adding 10 flour leaves the other four items at 0 | R11-b | tests/02-stock.test.ts |
| R11-c two desks keep separate stock | R11-c | tests/02-stock.test.ts |
| R11-d a saved desk reopens with the same five quantities | R11-d | tests/02-stock.test.ts |
| R11-e the stock rows show kg for four items and litres for oil | R11-e | tests/02-stock.test.ts |
| R11-f the stock rows are in R11 order | R11-f | tests/02-stock.test.ts |
| R12-a 1 flour is accepted | R12-a | tests/02-stock.test.ts |
| R12-b 0 flour is refused and flour stays 0 | R12-b | tests/02-stock.test.ts |
| R12-c 2 flour is accepted | R12-c | tests/02-stock.test.ts |
| R12-d adding 5 to 10 flour gives 15 | R12-d | tests/02-stock.test.ts |
| R12-e 2.5 flour is refused | R12-e | tests/02-stock.test.ts |
| R12-f -1 flour is refused | R12-f | tests/02-stock.test.ts |
| R12-g 1000000 rice is accepted | R12-g | tests/02-stock.test.ts |
| R12-h ghee is refused with the item message | R12-h | tests/02-stock.test.ts |
| R12-i "Flour" is refused (exact names only) | R12-i | tests/02-stock.test.ts |
| R12-j 0 ghee reports the item before the quantity | R12-j | tests/02-stock.test.ts |
| R12-k adding 2 sugar changes only sugar | R12-k | tests/02-stock.test.ts |
| R13-a 1 member gets the Small package | R13-a | tests/03-distribution.test.ts (Feature 3) |
| R13-b 4 members still get Small | R13-b | tests/03-distribution.test.ts (Feature 3) |
| R13-c 5 members get Large | R13-c | tests/03-distribution.test.ts (Feature 3) |
| R13-d 20 members get Large | R13-d | tests/03-distribution.test.ts (Feature 3) |
| R13-e 4 and 5 members on the same day get Small and Large | R13-e | tests/03-distribution.test.ts (Feature 3) |
| R13-f 6 members get Large | R13-f | tests/03-distribution.test.ts (Feature 3) |
| R14-a at the threshold all five are low in R11 order | R14-a | tests/02-stock.test.ts |
| R14-b one above every threshold gives an empty list | R14-b | tests/02-stock.test.ts |
| R14-c one below every threshold makes all five low | R14-c | tests/02-stock.test.ts |
| R14-d a mixed desk lists low items in R11 order | R14-d | tests/02-stock.test.ts |
| R14-e a fresh desk lists all five as low | R14-e | tests/02-stock.test.ts |
| R14-f adding stock at the threshold is accepted | R14-f | tests/02-stock.test.ts |
| R14-g a Large handout with all five at Large amounts is accepted | R14-g | tests/03-distribution.test.ts (Feature 3) |
| R15-a a refused addition leaves the quantity unchanged | R15-a | tests/02-stock.test.ts |
| R15-b five refused additions keep every item at 0 | R15-b | tests/02-stock.test.ts |
| R15-c a Large handout from exact Large stock leaves flour 0, not a negative | R15-c | tests/03-distribution.test.ts (Feature 3) |
| R15-d a Large handout with flour 19 and other items sufficient is refused and keeps 19 | R15-d | tests/03-distribution.test.ts (Feature 3) |
| R15-e a Large handout from exact stock leaves every item at 0 | R15-e | tests/03-distribution.test.ts (Feature 3) |
| R15-f a Large handout with flour 21 leaves flour 1 | R15-f | tests/03-distribution.test.ts (Feature 3) |

R13-a–f, R14-g and R15-c–f need distribution, which is Feature 3. They are listed here so none is lost, and they must appear in the Feature 3 plan, tests and pull request.

## 7. Risks
- **Contract safety:** `addStock`, `getStock` and `getLowStockItems` already exist in `RationDesk`, so this feature replaces stubs and adds no signatures. Keep `distribute` and `getMonthlyReport` as "Not built yet" so Feature 2 does not pretend to implement Features 3–4.
- **Threshold drift:** typing 20/10/4/4/4 twice would let R14 disagree with R13. Derive `LOW_STOCK_AT` from `PACKAGES.large`; R14-a–c fail if the two drift.
- **Old saved data:** a Feature 1 save has no `stock`. Loading must add the five zeros and keep `areas`, `families` and `rest` untouched. R11-d covers the round trip; also open an existing Feature 1 save by hand.
- **Damaged saved values:** `null`, `"10"`, `-5` or `2.5` in a saved stock record must not break the screen or produce a negative. Treat an invalid saved quantity as 0 on load. This is not input validation: new input is still refused by R12, covered by R15-b.
- **Float and NaN:** use `Number.isInteger(quantity) && quantity > 0`; that rejects `2.5`, `NaN`, `Infinity`, `0` and `-1`. Tests R12-b/e/f and R15-b cover them.
- **Shared state:** returning the live stock object or pushing into a shared array would let one desk or one screen change another. Return `{ ...stock }` and a new filtered array; R11-c covers per-desk isolation.
- **Exact item names:** compare against `ITEMS` exactly, including case. The dropdown prevents typos in the UI, but tests R12-h/i call the rule directly.
- **Fresh-desk warning:** all five items are low at 0 by design. The screen must show five informational marks, not an error, and must not disable the add form. Check by hand.
- **No UI test runner:** Vitest runs in Node with no DOM. Keep display decisions in the pure `toStockRows` helper and verify the page manually with the checks in section 5.
- **Deferred criteria:** R13-a–f, R14-g and R15-c–f cannot pass until Feature 3 exists. Carry them into the Feature 3 plan and PR description so they are not treated as already tested.
- **Very large quantities:** the spec sets no business upper limit, but JavaScript whole numbers are exact only up to 2^53−1. Real stock is far below that; do not silently clamp, and note the ceiling in the PR rather than inventing a limit the client did not ask for.
- **Warning misuse:** `getLowStockItems` is informational. Feature 3 must refuse only for insufficient stock (R19), never because an item is low; otherwise R14-g and R15-c would fail.
