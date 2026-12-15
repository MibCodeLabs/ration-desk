# Spec: DB addition and UI refinement

- Feature: 06 DB addition and UI refinement
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
Ration Desk needs reliable saved data and a few focused usability fixes. This change moves desk data to PostgreSQL (Drizzle ORM) so records persist outside the browser, and refines the existing screens so volunteers can enter values safely, see stock shortages clearly, and correct area names.

## 2. User stories
- As a volunteer, I want family, area, stock, distribution, and report data saved in a real database, so that records are not lost when the browser/storage is cleared.
- As a developer, I want one shared Drizzle schema, migrations, and a seed script, so that local and production environments can be set up consistently.
- As a volunteer, I want CNIC/phone/member/income/stock quantity inputs to accept digits safely (and CNIC to format itself), so that typing mistakes are reduced.
- As a volunteer, I want to rename an area, so that a label mistake can be corrected without re-registering families.
- As a volunteer, I want a short-stock refusal to tell me which items are short and by how much, so that I know what to add.
- As a volunteer, I want low stock to be obvious in the table row, so that I can notice it quickly.
- As a supervisor, I want to pick a month from a month picker for reports, so that month entry is less error-prone.

## 3. Rules

### Database and persistence
- R40: Desk data is stored in PostgreSQL using Drizzle ORM. The app uses one shared Drizzle schema for all desk tables. Database access goes directly through Drizzle (no unnecessary repository/abstraction layer). `lib/ration-desk.ts` remains pure business logic (no React, no localStorage, no database code).
- R41: Local development uses PostgreSQL running locally via Docker. Production uses Neon PostgreSQL. The database connection is configured through `DATABASE_URL` depending on the environment.
- R42: Drizzle Kit is used for migrations. A TypeScript seed script exists for initial/test data. The seed creates the baseline desk data (the five preloaded areas and zero stock for all five items) and also inserts clearly identified sample data for development/demo (sample families/distributions/stock) using made-up values only (no real personal information; no real CNICs/phones).
- R43: The database persists the full desk state needed by existing features: areas, families, stock, distributions, and next slip number. Existing screens read/write through DB-backed server endpoints/actions that use Drizzle directly. Browser localStorage is not the source of truth for desk data.
- R44: Each Ration Desk instance keeps independent data. The schema supports a desk identifier so desk records do not mix.

### UI input and display fixes
- R32: The Families screen CNIC field accepts digits only. As digits are typed it formats them as `#####-#######-#`. It accepts no more than 13 digits and ignores non-digits. When correcting a family, leaving CNIC blank still keeps the existing CNIC.
- R33: The Families screen phone field accepts digits only (up to 11 digits). Family members and monthly income accept digits only. The Stock quantity field accepts digits only. Existing business validation rules still apply on submit (R2/R3/R5/R6/R11).
- R34: An existing area name can be renamed from the Areas screen. The new name must follow add-area rules (not empty after trimming, not a duplicate of another area). Renaming updates that area's name wherever it is referenced in saved desk data (areas list, families, saved distribution records) so records remain consistent (A1). Same trimmed name is a no-op.
  - This updates A4: areas can be added and renamed; areas still cannot be removed.
- R35: Low-stock items are identified by R14 thresholds (flour <= 5 kg, rice <= 3 kg, sugar <= 1 kg, oil <= 1 litre, daal <= 1 kg). On Stock and Distribution stock tables, a low item is shown by highlighting the whole row and showing a visible "Running low" label (with tooltip/title). There is no separate Warning column. Low stock does not block distribution (R14).
- R36: When distribution is refused because stock is short (R19), the message is clear and includes shortage details for every short item with amount and unit, for example: `Not enough stock for this family's package. Short: flour 2 kg, oil 1 litre.` No stock, slip, or saved ration changes on refusal.
  - This updates R19 refusal message text only; the R19 condition and "nothing changes" behavior remain the same.
- R37: The Monthly report month field is a month picker (`type="month"`) that produces a `YYYY-MM` value. Existing month validation still applies.
- R38: Each main screen shows a short purpose description: Families = add or update family information; Areas = manage area names used for registration; Stock = view current stock, see low items, and add stock; Distribution = give ration to an eligible family (CNIC privacy note remains); Monthly report = generate and download a monthly distribution report.
- R39: This change does not weaken CNIC masking (R9) or existing business rules. Full CNIC is never shown in UI/logs/errors/reports. Distribution keeps the CNIC privacy note and date picker.

## 4. Acceptance criteria

### R40
- R40-a: Given the app is configured with `DATABASE_URL`, when desk data is read or written, then the operation uses the shared Drizzle schema/client and PostgreSQL (no localStorage source of truth).
- R40-b: Given the project code, when `lib/ration-desk.ts` is inspected, then it contains no React, localStorage, database, or Drizzle imports.

### R41
- R41-a: Given local development setup, when Docker is started using the provided compose file, then a local PostgreSQL service is available for the app.
- R41-b: Given production configuration, when `DATABASE_URL` points to Neon PostgreSQL, then the same schema/migrations are used without code changes.

### R42
- R42-a: Given an empty database, when Drizzle migrations are applied, then the required desk tables exist.
- R42-b: Given an empty database after migrations, when the seed script runs, then baseline areas (Naya Nazimabad, Orangi, Korangi, Lyari, Malir) and zero stock for all five items exist.
- R42-c: Given the seed script sample data, when inspected, then sample records are clearly marked as sample/demo and contain no real personal information.

### R43
- R43-a: Given a family/area/stock/distribution change is saved, when the page is reloaded or the app is reopened, then the saved data is still present.
- R43-b: Given a successful distribution, when data is stored, then distribution record and next slip are persisted and next slip continues after reload.

### R44
- R44-a: Given two desk identifiers with different data, when each desk is loaded, then each sees only its own areas/families/stock/distributions.

### R32
- R32-a: Given the Families CNIC field is empty, when `4210112345671` is typed, then the value becomes `42101-1234567-1`.
- R32-b: Given the Families CNIC field, when non-digits are typed, then non-digits are ignored.
- R32-c: Given 13 CNIC digits are already entered, when more digits are typed, then no extra digits are added.
- R32-d: Given correction with blank CNIC and otherwise valid values, when saved, then correction succeeds and existing CNIC is unchanged.

### R33
- R33-a: Given Families phone input, when `0300ab12-34cd567` is typed, then value is digits only.
- R33-b: Given Families members/income input, when non-digits are typed, then only digits remain.
- R33-c: Given Stock quantity input, when `1a2b` is typed, then value becomes `12`.
- R33-d: Given invalid business values after digit-only entry, when submitted, then existing validation message is shown and nothing is saved.

### R34
- R34-a: Given area `Orangi`, when renamed to `Orangi Town`, then areas list contains `Orangi Town` and not `Orangi`.
- R34-b: Given a family and saved distribution referencing `Orangi`, when renamed to `Orangi Town`, then both references become `Orangi Town`.
- R34-c: Given rename to empty or duplicate name, when submitted, then clear error is shown and nothing changes.
- R34-d: Given rename to same trimmed name, when submitted, then no duplicate error and area remains unchanged.

### R35
- R35-a: Given flour is low and rice is not, when stock table is shown, then flour row is highlighted with visible "Running low" label and rice row is not.
- R35-b: Given a low indicator, when pointed/focused, then tooltip/title text is available.
- R35-c: Given stock/distribution stock tables, then there is no "Warning" column.
- R35-d: Given stock is sufficient, when distribution is attempted, then low-stock styling does not block distribution.

### R36
- R36-a: Given a Small package is short by flour 2 kg only, when distribute is attempted, then refusal contains `Not enough stock for this family's package` and `flour 2 kg`, and nothing changes.
- R36-b: Given multiple short items, when distribute is attempted, then refusal lists every short item with amount and unit and nothing changes.
- R36-c: Given short-stock refusal, when state is checked, then stock, next slip, and distributions are unchanged.

### R37
- R37-a: Given Monthly report screen, when month control renders, then it is `type="month"`.
- R37-b: Given a valid selected month, when Generate report is used, then report is generated for that `YYYY-MM` month.
- R37-c: Given invalid month value, when submitted, then clear validation/error applies and no report/CSV is produced.

### R38
- R38-a: Families screen shows "add or update family information" description.
- R38-b: Areas screen shows area-management description.
- R38-c: Stock screen shows current-stock/low-stock/add-stock description.
- R38-d: Distribution screen shows give-ration description and keeps CNIC privacy note.
- R38-e: Monthly report screen shows generate/download report description.

### R39
- R39-a: Any shown CNIC is masked; full CNIC is never shown.
- R39-b: Distribution keeps CNIC privacy note and native date picker.
- R39-c: `npm test` and `npm run build` pass.

## 5. Edge cases
- DB unavailable / missing `DATABASE_URL`: clear error; no silent fallback to localStorage.
- Re-running seed should not create duplicate baseline areas or corrupt stock counts.
- Rename area to same trimmed name is a no-op.
- Rename updates historical distribution records (A1) to keep report consistency.
- Partial/invalid CNIC/phone numeric entry is cleaned in input but still validated by existing rules on submit.
- Low stock on touch/keyboard: visible label remains (not tooltip-only).
- Month picker still submits/validates `YYYY-MM`.

## 6. Not included
- Authentication/users/roles.
- Multi-tenant admin UI (only schema support for independent desk id).
- Removing areas.
- Changing eligibility thresholds, package sizes, or report business rules.
- New UI framework.

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Branch? | Use a new valid branch; proceed on `change-1/feature-db-addition-ui-refinement`. |
| DB scope? | Use recommended: persist full desk state and wire existing screens to DB-backed persistence. |
| DB style? | Use recommended normalized minimal shared schema. |
| Source of truth? | DB is source of truth; no localStorage fallback. |
| Seed data? | Include baseline data and clearly identified sample/demo data (made-up values only). |
| API shape? | Use recommended Next.js Route Handlers / direct Drizzle calls (no repository layer). |
| Area rename behavior? | A1: rename updates existing references. |
| Short-stock message? | B1: list all short items with amount and unit. |
| Low-stock indicator? | C1: red row + visible "Running low" label + tooltip. |
| CNIC privacy note? | D1: keep it. |

## 8. Change log
- v1 (2026-12-15): first version
