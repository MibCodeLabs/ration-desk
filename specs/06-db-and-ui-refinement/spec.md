# Spec: DB addition, UI refinement and consolidated follow-up work (Features 06-13)

- Features: 06 DB addition and UI refinement; 07 login and roles; 08 CNIC response hardening; 09 page authorization guards; 11 README status; 12 targeted DB writes; 13 post-review corrections
- Status: Done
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
- R37: The Monthly report month is chosen with separate year and month selectors that produce a `YYYY-MM` value. Existing month validation still applies. (Updated by R109 in Feature 13.)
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
- R37-a: Given Monthly report screen, when month controls render, then a year selector and a month selector are shown.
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
- v2 (2026-12-16): R37 month picker replaced by year/month selectors per Feature 13 (R109).

## Feature 07 — Login and roles

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal
Ration Desk needs controlled access so only known people can use it and sensitive actions are limited to the right person. People can register an account, but a new account starts unverified and cannot use desk features until an admin verifies it. This protects family data, stock, distribution records, and reports from unauthorized or accidental changes.

### 2. User stories
- As a new desk worker, I want to register an account, so that I can ask for access to the desk.
- As an unverified user, I want to see a clear pending-verification message, so that I know why I cannot use the desk yet.
- As an admin, I want to verify users and assign roles, so that only trusted people can use the desk and sensitive actions are limited.
- As a volunteer, I want to register families and give ration, so that I can do day-to-day desk work.
- As a supervisor, I want to correct family/area mistakes and review monthly reports, so that records stay accurate and the desk can be audited.
- As an admin, I want to do all desk operations when needed, so that the desk is not blocked.
- As a volunteer or supervisor, I want to print a ration slip after distribution and reprint a past slip later, so that families and desk records have a clear receipt.

### 3. Rules

#### Accounts and access
- R50: A person can self-register an account with an email/username identifier and password (exact identifier field decided in plan; must be unique). On successful registration the account is created as **role = volunteer** and **status = unverified**. The password is never stored or shown as plain text.
- R51: A person can sign in with a registered account and sign out. Sign-in requires the correct credentials for an existing account.
- R52: An **unverified** account cannot use desk features. An unverified signed-in user may only sign in, sign out, and see a clear "pending verification / no access" message. No family, area, stock, distribution, report, or user-management action is performed for an unverified user.
- R53: A **verified** account can use desk features allowed by its role. Verification status and role are stored per account.
- R54: Roles are `volunteer`, `supervisor`, and `admin`. A verified user's effective access is determined by role plus server-side checks.
- R55: The system has a first seeded admin account (configured for initial setup). The seeded admin is verified and has role `admin` so user management is possible before any other admin exists.
- R56: When a signed-in user is unverified/disabled, or a signed-in verified user tries an action/page they are not allowed to use, the app shows a clear message and performs no action. When a person is not signed in, they can access only sign-in and registration (and any public no-access/sign-in entry needed for those flows); protected pages/actions are refused with a clear sign-in required message and no action.

#### User management (admin)
- R57: Only an admin can view the user list and manage user access.
- R58: An admin can mark a user as verified or unverified.
- R59: An admin can change a user's role to `volunteer`, `supervisor`, or `admin`.
- R60: An admin cannot change their own role and cannot make their own account unverified. This prevents admin lockout.
- R61: Role/status checks are enforced on the server for every protected action and data read/write. Hiding buttons or links is not enough.

#### Role permissions (verified users)
- R62: **Volunteer (verified)** may: view families (masked CNIC), register a family; view areas and add an area; view stock/low-stock and add stock; view distribution page/package reference, give ration/create slip, print/reprint slips; sign out.
- R63: **Supervisor (verified)** may do everything a volunteer may do, and also: correct/change family details; rename/update an area; remove an area (R67); view monthly report; download monthly report CSV.
- R64: **Admin (verified)** may do everything a supervisor may do, and also: view users, verify/unverify users, and change user roles (subject to R60).
- R65: **Volunteer (verified)** may not: correct family details; rename/remove areas; view/download monthly report; manage users/roles/verification.
- R66: Only Supervisor or Admin may correct family details. This supersedes the previous "not included" note about supervisor logins/approval by defining role-based access for corrections.

#### Areas: update and remove
- R67: An area can be renamed/updated only by Supervisor or Admin. Rename follows existing area rules (not empty after trimming, not a duplicate of another area, updates references; same trimmed name is a no-op) and R61 access checks.
- R68: An area can be removed only by Supervisor or Admin, and only when no associated rows reference that area. "Associated rows" means any registered family record with that area or any saved distribution record with that area. If the area has associated rows, removal is refused with a clear message and nothing changes.
- R69: If an area has no associated rows, removal succeeds and the area no longer appears in the areas list. Removing an area does not change families, distributions, or stock records (because none reference it). Attempting to remove a non-existent area is refused with a clear message and nothing changes.

#### Ration slip printing and reprint
- R70: After a successful distribution, the app shows a print-slip action for that ration. Printing shows a slip view containing: slip number, distribution date, family name, masked CNIC, area, members, and package items/amounts. Printing does not change stock, slips, distributions, or family data.
- R71: A verified Volunteer, Supervisor, or Admin can reprint a past slip later from saved distribution history. Reprinting uses the saved distribution snapshot from the day of distribution (not current family details) so past ration records remain unchanged (E3).
- R72: Reprint is read-only: it performs no stock change, no slip-number change, and no distribution/family/area update. If the requested slip does not exist for the desk, the app shows a clear message and performs no action.
- R73: Full CNIC is never shown on slip screen/print view. Slip views use masked CNIC only (R9).

#### Existing rules still apply
- R74: This change does not weaken existing business rules (R1-R26, R32-R44, A1-A3 as updated). CNIC masking (R9) still applies everywhere, including user-management screens and slip print/reprint views.
- R75: Each Ration Desk instance keeps independent data. User access control applies per desk deployment/instance as configured by the system setup.

### 4. Acceptance criteria

#### R50 - Self-register
- R50-a: Given no account exists for "volunteer1@example.com", when the person registers with that email and a valid password, then the account is created with role `volunteer` and status `unverified`.
- R50-b: Given an account already exists for "volunteer1@example.com", when another registration uses the same email, then registration is refused with a clear message and no duplicate account is created.
- R50-c: Given a registration is submitted with an empty required field (email/identifier or password), then registration is refused with a clear message and no account is created.
- R50-d: Given a newly registered account, when account data is stored, then the password is not stored as plain text.

#### R51 - Sign in / sign out
- R51-a: Given a registered account with correct password, when the user signs in, then sign-in succeeds and the user session is established.
- R51-b: Given a registered account, when the wrong password is entered, then sign-in is refused with a clear message and no session is established.
- R51-c: Given an unknown email/identifier, when sign-in is attempted, then sign-in is refused with a clear message and no session is established.
- R51-d: Given a signed-in user, when they sign out, then the session ends and protected pages/actions are no longer accessible until sign-in.

#### R52 - Unverified cannot use desk features
- R52-a: Given a signed-in unverified volunteer account, when they open a protected desk page (families/areas/stock/distribution/report/users), then the app shows a clear pending-verification/no-access message and no desk data action is performed.
- R52-b: Given a signed-in unverified account, when they attempt a protected API/action directly (register family, add stock, distribute, report, user verify), then the server refuses with a clear message and no data changes.
- R52-c: Given a signed-in unverified account, when they sign out, then sign-out succeeds.

#### R53/R54 - Verified access by role
- R53-a: Given a verified volunteer account, when they sign in, then they can access volunteer-allowed desk pages/actions.
- R53-b: Given a verified supervisor account, when they sign in, then they can access supervisor-allowed pages/actions.
- R53-c: Given a verified admin account, when they sign in, then they can access admin-allowed pages/actions.

#### R55 - Seeded first admin
- R55-a: Given a fresh setup with configured admin seed credentials, when seed/setup runs, then an admin account exists with role `admin` and status `verified`.
- R55-b: Given the seeded admin already exists, when seed/setup runs again, then no duplicate admin account is created and the seeded admin remains usable.

#### R56 - Access enforcement and clear messages
- R56-a: Given a user is not signed in, when they open a protected page, then they are shown a clear sign-in required message/redirect to sign-in and no protected data is shown.
- R56-b: Given a verified volunteer, when they open the monthly report page or call report download API directly, then access is refused with a clear message and no report/CSV is produced.
- R56-c: Given a verified volunteer, when they attempt to correct a family or rename/remove an area directly, then the server refuses with a clear message and no data changes.
- R56-d: Given a signed-in user, when the UI is shown, then it shows who is signed in and their role/status.

#### R57-R60 - Admin user management
- R57-a: Given a verified admin, when they open user management, then they can see user accounts with role and verification status.
- R57-b: Given a verified volunteer, when they attempt to open/call user management, then access is refused with a clear message.
- R58-a: Given a verified admin and an unverified volunteer account, when admin verifies the user, then that user becomes verified and can use allowed desk features after sign-in.
- R58-b: Given a verified admin and a verified volunteer account, when admin marks the user unverified, then that user can no longer use desk features.
- R59-a: Given a verified admin and a verified volunteer, when admin changes role to supervisor, then the user gains supervisor permissions.
- R59-b: Given a verified admin and a verified supervisor, when admin changes role to volunteer, then supervisor-only permissions are removed.
- R59-c: Given a verified admin and a verified user, when admin changes role to admin, then the user gains admin permissions.
- R60-a: Given a verified admin, when they attempt to change their own role, then the action is refused with a clear message and their role remains unchanged.
- R60-b: Given a verified admin, when they attempt to make their own account unverified, then the action is refused with a clear message and their status remains verified.

#### R61 - Server-side enforcement
- R61-a: Given a verified volunteer session, when a protected supervisor/admin action is called directly via API/request (not through UI button), then the server refuses it and no data changes.
- R61-b: Given an unverified session, when any protected desk action is called directly via API/request, then the server refuses it and no data changes.

#### R62-R66 - Permission matrix
- R62-a: Given a verified volunteer, when they register a family, add an area, add stock, or distribute ration, then the action succeeds (when business rules pass).
- R63-a: Given a verified supervisor, when they correct a family, rename an area, remove an unused area, view report, or download CSV, then the action succeeds (when business rules pass).
- R64-a: Given a verified admin, when they perform a supervisor action and a user-management action, then both succeed (when business rules pass).
- R65-a: Given a verified volunteer, when they attempt family correction, area rename/remove, report view/download, or user management, then each action is refused with a clear message and no data changes.
- R66-a: Given a verified supervisor and an existing family, when they correct family details with valid values, then correction succeeds and status recalculates by existing rules.
- R66-b: Given a verified volunteer and an existing family, when they attempt correction, then correction is refused with a clear message and family remains unchanged.

#### R67 - Rename area permissions
- R67-a: Given a verified supervisor/admin and area "Orangi", when they rename it to "Orangi Town" with a valid name, then rename succeeds and existing references update (A1).
- R67-b: Given a verified volunteer and area "Orangi", when they attempt rename, then rename is refused with a clear message and area/references remain unchanged.

#### R68/R69 - Remove area
- R68-a: Given a verified supervisor/admin and an area with no family rows and no distribution rows referencing it, when they remove the area, then removal succeeds and the area is gone from the list.
- R68-b: Given a verified supervisor/admin and an area referenced by a registered family, when they attempt removal, then removal is refused with a clear message and the area remains.
- R68-c: Given a verified supervisor/admin and an area referenced by a saved distribution record, when they attempt removal, then removal is refused with a clear message and the area remains.
- R68-d: Given a verified volunteer and an unused area, when they attempt removal, then removal is refused with a clear message and the area remains.
- R69-a: Given a verified supervisor/admin, when they attempt to remove an area that does not exist, then removal is refused with a clear message and nothing changes.
- R69-b: Given a removed unused area, when families/stock/distributions are viewed, then existing records are unchanged.

#### R70-R73 - Slip print and reprint
- R70-a: Given a successful distribution with slip "1", when the result is shown, then a Print slip action is available and the slip view shows slip number, date, family name, masked CNIC, area, members, and package amounts.
- R70-b: Given a successful distribution slip view, when printed, then no stock/slip/distribution/family data changes.
- R71-a: Given past saved distributions exist, when a verified volunteer/supervisor/admin opens distribution history, then past slips are listed with identifying details (masked CNIC only).
- R71-b: Given a past slip for a family whose details were corrected later, when that past slip is reprinted, then the slip shows the saved distribution snapshot (original package/area/date/slip/masked CNIC snapshot data as saved) and not a newly generated ration.
- R72-a: Given a past slip exists, when reprint is used, then no stock changes, next slip does not change, and no distribution record is added/changed.
- R72-b: Given a slip number that does not exist, when reprint is requested, then the app shows a clear message and performs no action.
- R73-a: Given any slip screen or print view, when CNIC is shown, then it is masked and the full CNIC never appears.

#### R74/R75 - Existing rules preserved
- R74-a: Given existing family/stock/distribution/report rules, when this feature is implemented, then previously passing business-rule tests remain valid except where this spec explicitly updates scope (area removal permission/rule, correction permission by role).
- R74-b: Given a slip/history/user screen, when CNIC is displayed, then R9 masking is preserved.
- R75-a: Given two desk instances, when users/data are accessed, then one desk instance's data is not mixed with another's.

### 5. Edge cases
- Self-register with spaces around email/identifier: trim before validation; empty after trim is refused.
- Duplicate register attempts do not reveal more than a clear "already exists/cannot register" style message.
- Wrong password and unknown account use clear sign-in failure messages without exposing whether account exists beyond safe generic wording (implementation choice documented in plan; no sensitive leak).
- Unverified user directly calls protected API endpoints via browser/tools: server refuses and no data changes.
- Disabled/unverified user with an old session: next protected request is refused with clear message.
- Admin cannot demote or unverify self (including via direct API call).
- Removing an area referenced by family but no distributions (or vice versa) is still refused.
- Removing/renaming a non-existent area is refused with clear message.
- Reprinting when there are no distributions shows an empty history state.
- Reprinting a slip after family correction shows saved snapshot values (E3).
- Print action is unavailable/blocked when no slip is selected; no data mutation.
- Session/auth storage failure or missing auth config shows a clear error and denies protected actions by default.

### 6. Not included
- Password reset by email/SMS.
- Social login (Google/Facebook/etc.).
- Multi-desk admin UI for switching desks.
- Fine-grained custom permissions per user beyond the three roles.
- Editing or deleting past distribution records.
- Public self-service approval (only admin verifies users).
- Printing full family lists or reports beyond existing CSV download (except slip print/reprint in scope).

### 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Change 2 should include login and roles. Which roles? | Use Volunteer, Supervisor, Admin. |
| How should registration work? | User can self-register. Default role is Volunteer and default status is Unverified. Unverified users cannot do anything until admin verifies. |
| What can Admin do? | Admin can verify users, make them Supervisor, make account unverified, and turn account back to Volunteer. |
| Who can register/correct families? | Volunteer can register families. Only Supervisor/Admin can change family details. |
| Who is first admin? | Seed account (configured for initial setup). |
| Can Admin do all Supervisor/Volunteer actions? | Yes (recommended; confirmed). |
| Can Admin change own role / unverify self? | No (recommended; confirmed). |
| Can Supervisor do operations and reports? | Yes, Supervisor can do operations and also view/download monthly report (recommended; confirmed). |
| Can Volunteer view/download monthly report? | No, Supervisor/Admin only (recommended; confirmed). |
| Can Volunteer rename area? | No, rename area is Supervisor/Admin only (recommended; confirmed). |
| What happens when unverified/disabled user accesses page/API? | Show clear message and perform no action (recommended; confirmed). |
| Should areas be removable? | Yes. Areas should be updateable/removable. Removable only when there are no associated rows with them. |
| Should ration slip be printable? | Yes. Add option to print ration slip. |
| Should past slips be reprintable? | Yes. Allow reprinting a past slip later. |
| Can handout be given when there is no stock? | No. Current rules refuse handout when any required item is short (R19/R20). Low-stock warning does not block handout when stock is sufficient (R14). |

### 8. Change log
- v1 (2026-12-16): first version for Change 2 (login/roles, self-register + admin verification, area remove rule, slip print/reprint). Supersedes Feature 1 "not included: Supervisor logins..." and Feature 6 "not included: Authentication/users/roles" by approved Change 2 scope.
- v1 implementation note (2026-12-16): contract additions approved in chat before coding: `removeArea(name)` and read-only `getDistributions()` for reprint; existing function signatures unchanged.

## Feature 08 — Post-review CNIC response hardening

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

After the Change 2 review, Ration Desk needs to keep full CNICs on the server while ensuring protected read responses and browser-facing data only contain masked or opaque identifiers. The UI must still be able to list families, show past slips, generate reports, and let an authorized user correct a family without receiving a complete CNIC in the response body.

### 2. User stories

- As a volunteer, I want family lists and slip history to show masked CNICs, so that personal identifiers are not exposed in browser network responses.
- As a supervisor, I want to correct a family safely, so that I can update records without the server sending the full CNIC to the browser.
- As a supervisor or admin, I want the monthly report and CSV to show masked CNICs, so that exported and displayed reports do not expose complete identifiers.
- As a maintainer, I want the pure business contract to stay unchanged, so that existing rule tests and hidden contract checks remain valid.

### 3. Rules

- R76: Protected desk read responses must not contain a complete CNIC in the JSON body. This applies to the desk data read, distribution history read, and monthly report read.
- R77: Browser-facing desk data must remain usable with masked or opaque identifiers. The UI may display masked CNICs and may use an opaque family reference for actions.
- R78: Family correction must be possible without sending the complete CNIC from the server to the browser. The server resolves an opaque family reference to the stored CNIC before applying the existing correction rule. The existing direct CNIC correction input remains supported for compatibility with existing callers.
- R79: Monthly report display and CSV output must use masked CNICs only, including eligible families not served.
- R80: Existing business functions, inputs, outputs, and rules in the pure desk contract remain unchanged. Full CNICs may still be kept and compared inside server-side business state.
- R81: CNIC masking must use the existing masking rule so that display output remains `42101-*******-1` for `42101-1234567-1`.
- R82: No unauthorized action is created by this change. Role and verification checks from Change 2 still apply to every protected read and action.

### 4. Acceptance criteria

#### R76 - No full CNIC in read responses
- R76-a: Given a registered family, when the protected desk data read is called by an authorized user, then the response body does not contain the family's complete CNIC.
- R76-b: Given a saved distribution, when the protected distribution history read is called, then the response body does not contain the complete CNIC.
- R76-c: Given a monthly report with eligible families not served, when the protected report read is called, then the response body does not contain any complete CNIC.

#### R77 - Safe browser-facing views
- R77-a: Given safe desk data, when the families list is built, then it shows the masked CNIC and does not add a full CNIC field.
- R77-b: Given safe distribution history, when the past-slip list is built, then it shows the masked CNIC only.
- R77-c: Given safe desk data, the existing stock, area, and distribution screens continue to operate.

#### R78 - Safe correction flow
- R78-a: Given an authorized supervisor or admin, when a correction is submitted with an opaque family reference, then the server resolves it to the stored family and applies the existing correction rule.
- R78-b: Given an invalid opaque family reference, when a correction is submitted, then the action is refused with a clear message and nothing changes.
- R78-c: Given an existing caller using the direct CNIC correction input, when correction is submitted, then the existing behavior remains available subject to the same role checks.

#### R79 - Report masking
- R79-a: Given a report with eligible families not served, when missed-family rows are built from safe desk data, then each row uses a masked CNIC and no complete CNIC appears in the CSV input rows.

#### R80-R82 - Existing rules preserved
- R80-a: Given the pure business contract, when this change is implemented, then all existing pure business tests still pass without signature changes.
- R81-a: Given a valid CNIC, when it is prepared for display, then the existing mask format is used.
- R82-a: Given an unverified or wrong-role user, when any protected read or correction action is called, then Change 2 access rules still refuse the request.

### 5. Edge cases

- A family whose CNIC was corrected still receives a stable opaque reference for the same registered family position.
- A stale or unknown family reference is refused without changing data.
- Report identifiers may be masked values instead of full CNICs.
- Distribution history may be empty; no masking or lookup work is needed.
- Existing direct-CNIC correction callers continue to work only through the same protected API and role checks.

### 6. Not included

- Changing the pure `RationDesk` contract or hidden-test function signatures.
- Hiding CNICs from server-side business state or database storage.
- New password, user-management, or role behavior.
- Database mutation refactor, page-level authorization guards, or local Docker password changes.
- Printing full CNICs on any screen or exported report.

### 7. Questions and client answers

| Question | Client's answer |
|---|---|
| Should this be a new feature? | Treat it as an approved post-review addition to the current Change 2 branch. |
| Commit prefix? | Use `post-review-additions` plus the work type, such as spec, plan, tasks, tests, or fix. |
| Can the pure contract change? | No. Preserve existing names, inputs, and outputs. |
| Should full CNICs remain in server-side data? | Yes, where needed for existing rules; the requirement is about read responses and browser-facing data. |

### 8. Change log

- v1 (2026-12-16): first version for post-review CNIC response hardening. Approved in chat by the user after Change 2 review-style additions were requested.

## Feature 09 — Post-review page authorization guards

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

Protected Ration Desk pages must refuse to render for users who are not signed in, are not verified, or do not have the role required for that page. This gives page-level defense-in-depth in addition to the existing server-side API checks, so users receive a clear sign-in, pending-verification, or no-access result before protected page content is shown.

### 2. User stories

- As a visitor who is not signed in, I want protected pages to send me to sign-in, so that I do not see desk screens.
- As an unverified user, I want protected pages to send me to the pending page, so that I understand why I cannot use the desk.
- As a verified volunteer, I want ordinary desk pages available, so that I can register families, manage areas/stock, and give ration.
- As a verified supervisor, I want the monthly report page available, so that I can review and download reports.
- As an admin, I want the user-management page available, so that I can manage access.
- As a verified user without the required role, I want a clear no-access page, so that the reason is explicit.

### 3. Rules

- R83: A protected page requested without a signed-in session must redirect to sign-in and must not render protected page content.
- R84: A signed-in but unverified user requesting a protected page must redirect to the pending-verification page and must not render protected page content.
- R85: A verified user whose role is not allowed for the requested page must redirect to a clear no-access page and must not render protected page content.
- R86: Verified volunteer, supervisor, and admin users may access families, areas, stock, distribution, and the home desk page.
- R87: Only verified supervisor and admin users may access the monthly report page.
- R88: Only verified admin users may access the user-management page.
- R89: Page guards are defense-in-depth. Existing server-side API role and verification checks remain the source of truth for data reads and actions.
- R90: The no-access state must show a clear message and must not expose family CNICs or desk data.
- R91: Sign-in, registration, pending, and no-access pages remain reachable for the access flows described above.

### 4. Acceptance criteria

#### R83-R85 - Page guard decisions
- R83-a: Given no signed-in session, when a protected page is requested, then the page redirects to `/login` and no protected content is rendered.
- R84-a: Given an unverified signed-in user, when a protected page is requested, then the page redirects to `/pending` and no protected content is rendered.
- R85-a: Given a verified volunteer, when the monthly report page is requested, then the page redirects to `/no-access` and report content is not rendered.
- R85-b: Given a verified supervisor, when the user-management page is requested, then the page redirects to `/no-access` and user-list content is not rendered.

#### R86-R88 - Allowed page access
- R86-a: Given a verified volunteer, when families, areas, stock, distribution, or home pages are requested, then the page guard permits rendering.
- R87-a: Given a verified supervisor or admin, when the monthly report page is requested, then the page guard permits rendering.
- R88-a: Given a verified admin, when the user-management page is requested, then the page guard permits rendering.

#### R89-R91 - Enforcement and clear messages
- R89-a: Given page guards are added, when any protected API action is called directly, then existing API verification and role checks still refuse unauthorized calls.
- R90-a: Given a user is sent to the no-access page, when the page is shown, then it contains a clear no-access message and no desk data.
- R91-a: Given a user needs to recover from an access state, when they open sign-in, registration, pending, or no-access pages, then those pages remain reachable.

### 5. Edge cases

- A signed-in unverified user must be handled as pending before any role check.
- A wrong-role user must not see a page shell containing desk navigation or desk data beyond the shared shell.
- Guards must run on direct page requests, not only through client-side button hiding.
- Existing role changes take effect for API actions immediately; page navigation guards are additional protection.
- No family, stock, distribution, report, or user-list data is fetched by the guarded page before access is allowed.

### 6. Not included

- Removing or replacing API authorization checks.
- Adding new roles or permissions.
- Changing login/registration behavior.
- Client-only button hiding changes.
- Database or business-rule changes.

### 7. Questions and client answers

| Question | Client's answer |
|---|---|
| Should these be added after review? | Yes, with `post-review-additions-*` commit prefixes. |
| Should page guards replace API checks? | No. API checks remain source of truth. |
| Should unverified users see no-access or pending? | Pending verification. |
| Should wrong-role users see a clear message? | Yes, a no-access page. |

### 8. Change log

- v1 (2026-12-16): first version for post-review page authorization guards. Approved in chat by the user after Change 2 review-style additions were requested.

## Feature 11 — Post-review README status correction

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

Make README accurately reflect the project's actual implemented state after Change 2 and post-review hardening.

### 2. Rules

- R96: README must mark Change 2 as complete.
- R97: README must mark Optional level 3 login as complete.
- R98: Run instructions must include the real auth seed flow and clarify local DB password handling without exposing secrets.
- R99: README must not claim a live app URL unless one exists.

### 3. Acceptance criteria

- R96-a: Feature checklist shows Change 2 checked.
- R97-a: Feature checklist shows Optional level 3 checked.
- R98-a: Setup mentions `SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD` and `npm run db:seed`.
- R99-a: Live app line remains a placeholder when no URL is provided.

### 4. Change log

- v1 (2026-12-16): first version.

## Feature 12 — Post-review targeted DB writes

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

Persist desk mutations with targeted database updates instead of deleting and rewriting all desk rows for every action.

### 2. Rules

- R100: Business rules remain in `lib/ration-desk.ts` and are unchanged.
- R101: Successful desk mutations persist only the affected records.
- R102: Stock distribution updates must be atomic (stock decrement + distribution record + next slip).
- R103: Family correction that changes CNIC must keep related distribution records consistent.
- R104: Area rename/remove must keep related family/distribution area values consistent.
- R105: Existing API behavior and contracts remain unchanged.

### 3. Acceptance criteria

- R101-a: Register/correct family, add/rename/remove area, add stock persist without full-table delete/replace.
- R102-a: Distribute persists stock changes, distribution row, and next slip together.
- R103-a: Correcting a family CNIC updates matching distribution CNICs.
- R104-a: Renaming/removing an area updates or blocks records safely per existing business rules.
- R105-a: Existing tests still pass.

### 4. Change log

- v1 (2026-12-16): first version.

## Feature 13 — Post-review corrections

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

Fix defects found after review and add the requested month-selection and user-role changes without weakening the existing privacy, eligibility or distribution rules.

### 2. Rules

- R106: A successful ration distribution must return a safe family snapshot so the slip can show the correct family name, area and member count without the client needing a full CNIC.
- R107: Concurrent mutations for one desk must not lose updates or reuse a slip number.
- R108: Correcting a family must not rewrite historical distribution snapshots, except that a changed CNIC must be kept consistent across related distributions.
- R109: The monthly report month is chosen with a year selector and a month selector; the internally used value remains a valid YYYY-MM string.
- R110: The admin role can never be granted through user management; only admins can manage users, and existing admins are unaffected.
- R111: Supervisors continue to be allowed to add, rename and remove areas under the existing business rule that protects areas in use.
- R112: No tracked spec, plan or task may contain a literal database password or a connection string with embedded credentials; the one-off manual smoke documentation is removed.
- R113: All existing and new checks pass, and the build succeeds.

### 3. Acceptance criteria

- R106-a: The distribute response contains the served family's name, area, member count and masked CNIC, and contains no full CNIC.
- R106-b: The slip confirmation uses that snapshot instead of a client-side lookup by full CNIC.
- R107-a: Two concurrent stock additions for one desk both take effect.
- R107-b: Two concurrent distributions for one desk cannot produce the same slip.
- R108-a: A name-only correction leaves all distribution snapshots unchanged.
- R108-b: A CNIC change updates only the CNIC on related distribution snapshots.
- R109-a: The report screen offers separate year and month selectors instead of a single month input.
- R109-b: An incomplete or invalid selection cannot generate a report or CSV.
- R110-a: A request to set any user's role to admin is refused; the users screen offers no admin-promotion control.
- R111-a: Tests prove a verified supervisor can add, rename and remove an unused area, and cannot remove an area in use.
- R112-a: No tracked spec, plan or task contains a literal database password or credentials in a connection string, and the one-off DB-smoke documentation no longer exists.
- R113-a: `npm test -- --run` and `npm run build` pass.

### 4. Change log

- v1 (2026-12-16): first version, covering review fixes and requested UI/role changes.

## Feature 14 — Post-review UI and slip fixes

- Source: `specs/06-db-and-ui-refinement/spec.md` (status: Checked)

### 1. Goal

Make the distribution screen and home cards show the right information, and prevent unescaped user text in printed slips.

### 2. Rules

- R114: The distribution date defaults to today's date in local YYYY-MM-DD form, set after mount so the page does not cause a hydration mismatch.
- R115: The slip shown on screen includes the date and the package size (Small or Large); the CNIC placeholder matches the dashed CNIC format; user-supplied text is escaped before being written into the printed slip HTML.
- R116: The home page shows only the section cards the signed-in user's role is allowed to open, matching the navigation.
- R117: Sign-in and registration errors are shown as received from the server, without a fixed "Not signed in." or "Not registered." prefix.

### 3. Acceptance criteria

- R114-a: Given a local date of 2026-12-28, when `todayIso()` is called, then it returns "2026-12-28".
- R114-b: Given the Distribution screen is loaded, when the date state is initialised, then it uses `todayIso()` inside `useEffect` rather than an empty string.
- R115-a: Given a name containing `<script>` and quotes, when `escapeHtml()` is called, then `<`, `>`, `"`, `'` and `&` are escaped, and `printSlip()` uses it for family name and area.
- R115-b: Given a successful distribution, when the slip card renders, then it shows the date and the package size ("Small" or "Large"), and the CNIC input placeholder is "42101-1234567-1".
- R115-c: Given family sizes 4 and 5, when `packageSizeForMembers()` is called, then 4 returns "small" and 5 returns "large".
- R116-a: Given a verified volunteer, when the home page renders, then the Monthly report card is not shown; given a supervisor or admin, it is shown.
- R117-a: Given a refused sign-in or registration, when the error is displayed, then no fixed "Not signed in." or "Not registered." prefix is added.

### 4. Change log

- v1 (2026-12-28): first version for post-review UI and slip fixes.

