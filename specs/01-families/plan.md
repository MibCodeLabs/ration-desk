# Plan: Families

- Spec: specs/01-families/spec.md

## 1. Approach
Put every family and area rule in pure functions in `lib/ration-desk.ts` and return `Result` values only. Keep the saved state in one plain object that the page stores and passes back to `createRationDesk`, so each desk owns its data. Work one rule group at a time: write the failing tests first, then build the checks in the R10 order. The screen renders only a masked family view, so the full CNIC never reaches the list component. E1–E2 and A1–A4 need four methods that are not in the current `RationDesk` type, so task 1 obtains approval for those signatures before any code.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| lib/ration-desk.ts | changed | masking, desk factory, family registration and lookup, validation, status, corrections, areas |
| tests/01-families.test.ts | new | one test per acceptance criterion R1–R10, E1–E2 and A1–A4; E3-a is in Feature 3 |
| app/families/page.tsx | new | register, correct and list families |
| app/families/family-view.ts | new | pure formatter that masks the CNIC for the family list |
| app/families/status-label.ts | new | the screen wording for each status, so the list and messages say "not eligible" |
| app/desk-storage.ts | new | saves the desk between visits and loads it back; the only storage code, outside lib/ |
| app/areas/page.tsx | new | Areas step: list and add areas |
| app/page.tsx | changed | links to the Families and Areas screens |

## 3. Data
```ts
{
  areas: ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"],
  families: [
    {
      name: "Ali Raza",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Orangi",
      members: 4,
      income: 20000,
      status: "eligible"
    }
  ]
}
```
The full CNIC is kept only for lookup and masking. `getFamilies` returns the saved records; the Families screen converts each record with `toFamilyView` before rendering, so the list type contains `maskedCnic` and never the full CNIC. Data added by Features 2–4 lives under its own keys and is left untouched by this feature.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| maskCnic(cnic) | CNIC string | `42101-*******-1` | R9 |
| createRationDesk(saved?) | saved `DeskData` or nothing | `RationDesk` with its own copy of families and areas | R7, A1 |
| registerFamily(input) | `FamilyInput` | `Result<{ status }>` | R1, R2, R3, R4, R5, R6, R7, R8, R10, R3 note, R4 note |
| getFamily(cnic) | CNIC string | `Family` or `undefined` | R7, R10-a |
| getFamilies() | none | `Family[]` | R9-b, R9-d, E1-b |
| correctFamily(cnic, input) | current CNIC and `FamilyInput` | `Result<{ status }>` | E1, E2, E3 |
| addArea(name) | area name | `Result` | A2, A3 |
| getAreas() | none | `string[]` in saved order | A1, A4 |
| toFamilyView(family) (in app/families/family-view.ts) | `Family` | `{ name, maskedCnic, phone, area, members, income, status }` | R9-b, R9-d |

The lead approved these four names and signatures at task 1, so they are in the `RationDesk` type; the existing names and signatures are unchanged. `addStock`, `getStock`, `getLowStockItems`, `distribute` and `getMonthlyReport` belong to Features 2–4: until then `createRationDesk` returns explicit "Not built yet" stubs for them, so nothing pretends to work. Status values in code are `"eligible"`, `"review"` and `"not_eligible"`; the screens show "not eligible".

## 5. Screens
- **Families:** a form with name, CNIC, phone, area (dropdown from `getAreas`), members and income. Register shows the returned status (`eligible`, `review` or `not eligible`) or one clear error message. The list shows the masked CNIC, full phone, area, members, income and status. A Correct action opens the same form, and saving recalculates the status. The CNIC is never shown on screen: a correction keeps the saved CNIC when the field is left blank and only accepts a typed replacement.
- **Areas:** the ordered area list and an input with an Add button. Blank and duplicate names show one message. A new area appears in the list and in the family form immediately.
- **Home:** links to Families and Areas.
- The desk is saved to `localStorage` between visits by `app/desk-storage.ts`, so both screens share one desk and a reload keeps the families. The rules file never touches storage.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| R1-a valid family is accepted with status eligible | R1-a | tests/01-families.test.ts |
| R1-b blank name is refused and nothing is saved | R1-b | tests/01-families.test.ts |
| R1-c name is trimmed before saving | R1-c | tests/01-families.test.ts |
| R2-a CNIC 42101-1234567-1 is accepted | R2-a | tests/01-families.test.ts |
| R2-b CNIC with 4 digits before the first dash is refused | R2-b | tests/01-families.test.ts |
| R2-c CNIC with 6 digits before the first dash is refused | R2-c | tests/01-families.test.ts |
| R2-d CNIC with 6 digits in the middle is refused | R2-d | tests/01-families.test.ts |
| R2-e CNIC with 8 digits in the middle is refused | R2-e | tests/01-families.test.ts |
| R2-f CNIC with 2 digits at the end is refused | R2-f | tests/01-families.test.ts |
| R2-g CNIC without dashes is refused | R2-g | tests/01-families.test.ts |
| R2-h CNIC with slashes instead of dashes is refused | R2-h | tests/01-families.test.ts |
| R3-a phone 03001234567 is accepted | R3-a | tests/01-families.test.ts |
| R3-b 10-digit phone is refused | R3-b | tests/01-families.test.ts |
| R3-c 12-digit phone is refused | R3-c | tests/01-families.test.ts |
| R3-d phone not starting with 03 is refused | R3-d | tests/01-families.test.ts |
| R3-e phone with a dash is refused | R3-e | tests/01-families.test.ts |
| R3-f a phone already registered to another family is refused | R3-f | tests/01-families.test.ts |
| R3-g a different phone is accepted | R3-g | tests/01-families.test.ts |
| R4-a area Orangi is accepted | R4-a | tests/01-families.test.ts |
| R4-b area Saddar is refused | R4-b | tests/01-families.test.ts |
| R4-c all five pre-loaded areas are accepted | R4-c | tests/01-families.test.ts |
| R4-d area orangi is refused on a fresh desk | R4-d | tests/01-families.test.ts |
| R4-e a newly added area is accepted for registration | R4-e | tests/01-families.test.ts |
| R4-f an area that was not added is refused | R4-f | tests/01-families.test.ts |
| R5-a 1 member is accepted | R5-a | tests/01-families.test.ts |
| R5-b 0 members is refused | R5-b | tests/01-families.test.ts |
| R5-c 2 members is accepted | R5-c | tests/01-families.test.ts |
| R5-d 20 members is accepted | R5-d | tests/01-families.test.ts |
| R5-e 19 members is accepted | R5-e | tests/01-families.test.ts |
| R5-f 21 members is refused | R5-f | tests/01-families.test.ts |
| R5-g 4.5 members is refused | R5-g | tests/01-families.test.ts |
| R6-a income 0 is accepted and gives eligible status | R6-a | tests/01-families.test.ts |
| R6-b income 1 is accepted | R6-b | tests/01-families.test.ts |
| R6-c income 25000 is accepted | R6-c | tests/01-families.test.ts |
| R6-d income 25000.5 is refused | R6-d | tests/01-families.test.ts |
| R6-e income -1 is refused | R6-e | tests/01-families.test.ts |
| R7-a duplicate CNIC is refused and the first family is unchanged | R7-a | tests/01-families.test.ts |
| R7-b a different CNIC is accepted | R7-b | tests/01-families.test.ts |
| R7 two desks keep separate families | R7 per-desk rule | tests/01-families.test.ts |
| R8-a 1 member, income 8000 is eligible | R8-a | tests/01-families.test.ts |
| R8-b 1 member, income 8001 is review | R8-b | tests/01-families.test.ts |
| R8-c 1 member, income 7999 is eligible | R8-c | tests/01-families.test.ts |
| R8-d 4 members, income 32000 is eligible | R8-d | tests/01-families.test.ts |
| R8-e 4 members, income 32001 is review | R8-e | tests/01-families.test.ts |
| R8-f 4 members, income 48000 is review | R8-f | tests/01-families.test.ts |
| R8-g 4 members, income 48001 is not eligible | R8-g | tests/01-families.test.ts |
| R8-h 4 members, income 47999 is review | R8-h | tests/01-families.test.ts |
| R8-i 3 members, income 20000 is eligible without rounding | R8-i | tests/01-families.test.ts |
| R8-j 3 members, income 24001 is review | R8-j | tests/01-families.test.ts |
| R8-k 20 members, income 240000 is review | R8-k | tests/01-families.test.ts |
| R8-l 20 members, income 240001 is not eligible | R8-l | tests/01-families.test.ts |
| R9-a `maskCnic` shows `42101-*******-1` | R9-a | tests/01-families.test.ts |
| R9-b the family list view contains no full CNIC | R9-b | tests/01-families.test.ts |
| R9-c the duplicate CNIC message contains no CNIC | R9-c | tests/01-families.test.ts |
| R9-d the family list view shows the phone in full | R9-d | tests/01-families.test.ts |
| R10-a invalid phone shows one message and saves nothing | R10-a | tests/01-families.test.ts |
| R10-b blank name and 21 members reports the name first | R10-b | tests/01-families.test.ts |
| R10-c area Saddar and duplicate phone reports the area first | R10-c | tests/01-families.test.ts |
| R10-d a valid family is saved exactly once and returns its status | R10-d | tests/01-families.test.ts |
| R10 duplicate CNIC is reported before duplicate phone | R10 check order | tests/01-families.test.ts |
| E1-a correction to income 48001 changes the status to not eligible | E1-a | tests/01-families.test.ts |
| E1-b two corrections keep one family with the last values | E1-b | tests/01-families.test.ts |
| E2-a correction to another family's CNIC is refused | E2-a | tests/01-families.test.ts |
| E2-b correction that keeps the family's own CNIC is accepted | E2-b | tests/01-families.test.ts |
| E2-c correction to another family's phone is refused | E2-c | tests/01-families.test.ts |
| E3-a correction after collection keeps the ration and slip | E3-a | tests/03-distribution.test.ts (Feature 3) |
| A1-a a fresh desk lists the five areas in order | A1-a | tests/01-families.test.ts |
| A2-a adding Baldia appends it to the area list | A2-a | tests/01-families.test.ts |
| A3-a adding a blank area is refused | A3-a | tests/01-families.test.ts |
| A3-b adding Orangi is refused | A3-b | tests/01-families.test.ts |
| A3-c adding " Orangi " is refused after trimming | A3-c | tests/01-families.test.ts |
| A3-d adding Orangii is accepted | A3-d | tests/01-families.test.ts |
| A4-a a newly added area works for registration | A4-a | tests/01-families.test.ts |
| A4-b adding an area does not change a saved family's area | A4-b | tests/01-families.test.ts |

E3-a is written and checked in Feature 3, because it needs ration and report data that this feature does not have. It is listed here so the criterion is not lost.

## 7. Risks
- **Contract methods (settled in task 1):** E1–E2 and A1–A4 need `correctFamily`, `getFamilies`, `addArea` and `getAreas`. The lead approved them in task 1, so they are in the `RationDesk` type and no longer block the plan.
- **Out-of-scope methods (settled in task 1):** `createRationDesk` returns the whole `RationDesk` type, but stock, distribution and report logic belong to later features. The agreed interim behaviour is an explicit "Not built yet" stub for each, so Feature 1 does not silently implement Features 2–4.
- **CNIC leak:** a list component could render `family.cnic` by mistake. Keep the list's input type free of the full CNIC; tests R9-b and R9-c, plus code review, catch a leak.
- **Rounding:** using `Math.round` would move 8000.33 or 12000.25 into the wrong band. Compare the exact quotient; tests R8-a to R8-l cover both limits and non-whole quotients.
- **Message order:** validation must follow name, CNIC, phone, area, members, income, duplicate CNIC, duplicate phone in one pipeline. Tests R10-b, R10-c and the duplicate-order test catch a wrong order.
- **Per-desk data:** a shared saved object or module-level array would let two desks see the same family. Test R7 two desks keep separate families, and create a fresh copy in `createRationDesk`.
- **Area matching:** trimming must happen before the exact comparison, so ` Orangi ` is accepted while `orangi` is not. Tests R4-d and A3-c cover both sides.
- **No UI test runner:** Vitest runs in a Node environment with no DOM tooling. Keep display rules in the pure `toFamilyView` helper, and verify the screens by hand with the checks in tasks 28–31.
- **Deferred history rule:** E3-a can only be proven after Feature 3. Carry it into the Feature 3 plan and PR description so it is not treated as already tested.
