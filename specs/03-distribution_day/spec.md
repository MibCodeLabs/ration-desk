# Spec: Distribution day

- Feature: 03 Distribution day
- Status: Done
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
On distribution day, a volunteer hands the correct food package to a family that is allowed to collect, and refuses everyone else without changing any record. The desk must know at once whether the family already collected this month, whether every item is enough, and what slip number to give. This keeps stock accurate and stops the same family collecting twice.

## 2. User stories
- As a volunteer, I want to give ration only to an eligible family, so that review and not-eligible families are not served by mistake.
- As a volunteer, I want to be told at once when a CNIC is not registered, so that I can check the family details before handing out food.
- As a volunteer, I want the desk to stop a second ration in the same month, so that no family collects twice.
- As a volunteer, I want the family to get the package for its size, so that the amount is fair and follows the stock rules.
- As a volunteer, I want the desk to refuse the whole ration when any item is short, so that stock is never wrong or negative.
- As a volunteer, I want a slip number for every ration, so that each handout can be recorded and checked.
- As a volunteer, I want to see what each package contains before giving any ration, so that I can check the family's package at a glance.
- As a volunteer, I want to type only CNIC digits, so that I do not have to enter dashes by hand.
- As a volunteer, I want to choose the date from a calendar, so that I cannot type an impossible date by mistake.
- As a supervisor, I want a clear message for every refusal, so that I can explain the decision to the family.

## 3. Rules
- R16: Only a family whose saved status is **eligible** gets ration. The status comes from R8 and is the status at the moment of collection.
  - A **review** family is refused with "Family is under review; no ration yet".
  - A **not eligible** family is refused with "Family is not eligible for ration".
  - A refusal changes nothing: no stock is reduced, no slip is used, and no ration is saved.
  - The status check comes after the unregistered check (R17) and before the once-a-month check (R18) and the stock check (R19).
- R17: A CNIC that is not registered at this desk is refused with "No family is registered with this CNIC".
  - This includes a CNIC registered only at another desk and a malformed CNIC that matches no saved family.
  - The refusal message never contains the CNIC (R9).
  - Nothing changes on refusal.
- R18: A family may receive ration only once in a calendar month. The month is the first seven characters of the distribution date (YYYY-MM).
  - A second successful ration in the same month is refused with "This family already received ration this month".
  - The first and last day of a month are the same month; the next day in the next month is allowed.
  - A refused attempt does not count as the month's ration; a later successful attempt in the same month is allowed.
  - The monthly check is per family and per desk. A correction does not reset the month.
  - The date must be a real calendar date in YYYY-MM-DD form, for example 2026-12-14. A missing or invalid date is refused with "Date must be a real date in YYYY-MM-DD form" and changes nothing.
  - Checks run in this order: date, not registered (R17), status (R16), already this month (R18), stock (R19). The first failure is the message shown.
- R19: The family gets the package for its current size (R13):
  - Small, 1 to 4 members: 10 flour, 5 rice, 2 sugar, 2 oil, 2 daal.
  - Large, 5 to 20 members: 20 flour, 10 rice, 4 sugar, 4 oil, 4 daal.
  - If any one item is less than the package amount, the whole ration is refused with "Not enough stock for this family's package" and nothing changes: no item is reduced, no slip is used, and no ration is saved.
  - Stock exactly equal to the package is enough; stock one unit below any required item is not enough.
  - The package is chosen by family size, not by the largest package that would fit in stock.
- R20: A successful ration reduces each of the five stock items by exactly the package amount.
  - No other item, family detail, area or saved ration changes.
  - A refused ration reduces nothing.
  - Stock never goes below 0 (R15). Because R19 checks every item first, a successful ration may use the last unit and leave 0.
- R21: Every successful ration gets a slip number: a whole number written as text, starting at "1" for the first successful ration at a desk and increasing by 1 for each success.
  - Slip numbers are continuous per desk, never repeat, and do not reset each month.
  - A refused ration gets no slip and does not use a number.
  - Each desk has its own slip numbers, and they survive saving and reopening.
  - The slip is returned with the package.
- R22: The Distribution screen always shows both package sizes and their five amounts before any ration is given. The amounts come from the same package table used by R19, so the screen cannot drift from the rule.
- R23: The CNIC field accepts digits and automatically formats them as five digits, a dash, seven digits, a dash and one digit. Non-digits are ignored and more than thirteen digits are not accepted. The submitted CNIC keeps this shape.
- R24: The distribution date field is a calendar date picker. It submits `YYYY-MM-DD`, and the R18 real-date check still applies.

**Related earlier rules checked here**
- R13: the package table above is owned by Feature 2; Feature 3 uses it.
- R14: the low-stock warning is information only and never refuses a ration.
- R15: stock never goes below 0; exact stock leaves 0.
- E3: a later correction never changes a ration already given or a report already produced. The saved ration keeps the package, area, date and slip from the day.

## 4. Acceptance criteria

> In every refusal below, "nothing changes" means the five stock quantities, the slip sequence and the saved rations are exactly as before; no ration is saved.

### R16
- R16-a: Given an eligible family with CNIC 42101-1234567-1, 4 members, income 20000, area Orangi, and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is accepted, the Small package is returned, and the stock becomes 0 for all five items.
- R16-b: Given a review family with CNIC 42101-1234567-1, 4 members, income 48000, and all five stock items at 0, when ration is given on 2026-12-14, then it is refused with "Family is under review; no ration yet" and nothing changes.
- R16-c: Given a not-eligible family with CNIC 42101-1234567-1, 4 members, income 48001, and all five stock items at 0, when ration is given on 2026-12-14, then it is refused with "Family is not eligible for ration" and nothing changes.
- R16-d: Given a family with 1 member and income 8000 (eligible at the R8 lower limit) and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is accepted with the Small package.
- R16-e: Given a family with 1 member and income 8001 (review just above the lower limit) and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is refused with "Family is under review; no ration yet" and nothing changes.
- R16-f: Given a family with 1 member and income 12000 (review at the R8 upper limit) and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is refused with the review message and nothing changes.
- R16-g: Given a family with 1 member and income 12001 (not eligible just above the upper limit) and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is refused with "Family is not eligible for ration" and nothing changes.

### R17
- R17-a: Given CNIC 42101-7654321-2 is not registered and all five stock items are 0, when ration is given on 2026-12-14, then it is refused with "No family is registered with this CNIC" and nothing changes.
- R17-b: Given 42101-1234567-1 is registered as eligible with 4 members and income 20000, and stock is flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then it is accepted.
- R17-c: Given 42101-1234567-1 is registered only on another desk and all five stock items here are 0, when this desk gives ration to that CNIC on 2026-12-14, then it is refused with "No family is registered with this CNIC" and nothing changes.
- R17-d: Given 42101-7654321-2 is not registered, when ration is given on 2026-12-14, then the refusal message does not contain "42101-7654321-2".
- R17-e: Given the malformed CNIC "42101-1234567" matches no saved family and all five stock items are 0, when ration is given on 2026-12-14, then it is refused with "No family is registered with this CNIC" and nothing changes.

### R18
- R18-a: Given an eligible 4-member family and stock exactly one Small package (flour 10, rice 5, sugar 2, oil 2, daal 2), when ration is given on 2026-12-01, then it is accepted with slip "1".
- R18-b: Given an eligible 4-member family, stock exactly one Small package (flour 10, rice 5, sugar 2, oil 2, daal 2), and the family collected on 2026-12-01 (so all five stock items are now 0), when ration is given on 2026-12-02, then it is refused with "This family already received ration this month" and nothing changes (the monthly message is shown before the stock message).
- R18-c: Given an eligible 4-member family and stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when ration is given on 2026-12-14 and again on 2027-01-01, then both are accepted, with slips "1" and "2".
- R18-d: Given an eligible 4-member family, stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), and the family collected on 2026-12-01, when ration is given on 2026-12-31, then it is refused with the monthly message and nothing changes (last day of the same month).
- R18-e: Given an eligible 4-member family, stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), and the family collected on 2026-12-31, when ration is given on 2027-01-01, then it is accepted with slip "2" (next day, next month).
- R18-f: Given two eligible 4-member families and stock exactly two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when both collect on 2026-12-14, then both are accepted, with slips "1" and "2" (the limit is per family).
- R18-g: Given an eligible 4-member family and stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when it collects on 2026-12-14 and again on 2027-12-14, then both are accepted, with slips "1" and "2" (same month name, different year).
- R18-h: Given an eligible 4-member family, stock exactly one Small package (flour 10, rice 5, sugar 2, oil 2, daal 2), and a collection on 2026-12-01, when it is corrected to 6 members, income 30000, area Lyari and name "Sara Khan", and ration is given again on 2026-12-20, then it is refused with the monthly message and nothing changes (a correction does not reset the month).
- R18-i: Given a review family (1 member, income 8001), stock flour 10, rice 5, sugar 2, oil 2, daal 2, and a refusal on 2026-12-03, when it is corrected to income 8000 (eligible) and ration is given on 2026-12-04, then it is accepted with slip "1" (a refusal does not use up the month).
- R18-j: Given the same eligible 4-member family is registered on desk A and desk B, each desk has stock flour 10, rice 5, sugar 2, oil 2, daal 2, when desk A gives ration on 2026-12-14 and desk B gives ration on the same date, then both are accepted, each with slip "1" (the monthly limit is per desk).
- R18-k: Given an eligible 4-member family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-02-30 (not a real date), then it is refused with "Date must be a real date in YYYY-MM-DD form" and nothing changes.
- R18-l: Given an eligible 4-member family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given with an empty date, then it is refused with "Date must be a real date in YYYY-MM-DD form" and nothing changes.
- R18-m: Given an eligible 4-member family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2028-02-29 (a real leap day), then it is accepted with slip "1".
- R18-n: Given CNIC 42101-7654321-2 is not registered and all five stock items are 0, when ration is given with the invalid date 2026-02-30, then it is refused with "Date must be a real date in YYYY-MM-DD form" (the date is checked before the CNIC).
- R18-o: Given an eligible 4-member family and stock flour 9, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-05, then it is refused with "Not enough stock for this family's package"; when 1 flour is added and ration is given on 2026-12-06, then it is accepted with slip "1" (a short-stock refusal does not use up the month).

### R19
- R19-a: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 2, daal 2 (exactly Small), when ration is given on 2026-12-14, then it is accepted, the Small package is returned, and all five stock items are 0 (at the limit).
- R19-b: Given a 4-member eligible family and stock flour 9, rice 5, sugar 2, oil 2, daal 2 (flour one below Small), when ration is given on 2026-12-14, then it is refused with "Not enough stock for this family's package" and nothing changes.
- R19-c: Given a 4-member eligible family and stock flour 11, rice 5, sugar 2, oil 2, daal 2 (flour one above Small), when ration is given on 2026-12-14, then it is accepted, flour becomes 1 and the other four items become 0.
- R19-d: Given a 4-member eligible family and stock flour 10, rice 4, sugar 2, oil 2, daal 2 (rice one below Small), when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.
- R19-e: Given a 4-member eligible family and stock flour 10, rice 6, sugar 2, oil 2, daal 2 (rice one above Small), when ration is given on 2026-12-14, then it is accepted, rice becomes 1 and the other four items become 0.
- R19-f: Given a 4-member eligible family and stock flour 10, rice 5, sugar 1, oil 2, daal 2 (sugar one below Small), when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.
- R19-g: Given a 4-member eligible family and stock flour 10, rice 5, sugar 3, oil 2, daal 2 (sugar one above Small), when ration is given on 2026-12-14, then it is accepted, sugar becomes 1 and the other four items become 0.
- R19-h: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 1, daal 2 (oil one below Small), when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.
- R19-i: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 3, daal 2 (oil one above Small), when ration is given on 2026-12-14, then it is accepted, oil becomes 1 and the other four items become 0.
- R19-j: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 2, daal 1 (daal one below Small), when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.
- R19-k: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 2, daal 3 (daal one above Small), when ration is given on 2026-12-14, then it is accepted, daal becomes 1 and the other four items become 0.
- R19-l: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4 (exactly Large), when ration is given on 2026-12-14, then it is accepted, the Large package is returned, and all five stock items are 0 (at the Large limit).
- R19-m: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 3 (daal one below Large), when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.
- R19-n: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 5 (daal one above Large), when ration is given on 2026-12-14, then it is accepted, daal becomes 1 and the other four items become 0.
- R19-o: Given a 4-member eligible family and stock flour 19, rice 10, sugar 4, oil 4, daal 4 (enough for Small, not enough for Large), when ration is given on 2026-12-14, then it is accepted with the Small package, leaving flour 9, rice 5, sugar 2, oil 2, daal 2 (the package is chosen by family size).
- R19-p: Given a 4-member eligible family and all five stock items at 0, when ration is given on 2026-12-14, then it is refused with the stock message and nothing changes.

### R20
- R20-a: Given a 4-member eligible family and stock flour 15, rice 10, sugar 5, oil 5, daal 5, when ration is given on 2026-12-14, then the stock becomes flour 5, rice 5, sugar 3, oil 3, daal 3 (Small is subtracted).
- R20-b: Given a 5-member eligible family and stock flour 25, rice 15, sugar 6, oil 6, daal 6, when ration is given on 2026-12-14, then the stock becomes flour 5, rice 5, sugar 2, oil 2, daal 2 (Large is subtracted).
- R20-c: Given two eligible 4-member families and stock exactly two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when both collect on 2026-12-14, then both are accepted and all five stock items are 0.
- R20-d: Given a 5-member eligible family and stock flour 0, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then it is refused with the stock message and the stock stays flour 0, rice 10, sugar 4, oil 4, daal 4 (a refusal deducts nothing).
- R20-e: Given a 4-member eligible family and stock flour 21, rice 11, sugar 5, oil 5, daal 5, when ration is given on 2026-12-14, then the stock becomes flour 11, rice 6, sugar 3, oil 3, daal 3 (exactly one package is subtracted, not more).

### R21
- R21-a: Given a fresh desk with an eligible 4-member family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then the slip is "1".
- R21-b: Given the first ration on the desk was slip "1" and the desk still has stock flour 10, rice 5, sugar 2, oil 2, daal 2, when a second eligible 4-member family collects on 2026-12-14, then the slip is "2".
- R21-c: Given the first ration on the desk was slip "1" and the desk has stock flour 20, rice 10, sugar 4, oil 4, daal 4, when an unregistered CNIC is refused and then a second eligible family collects, then the refusal returns no slip and the second ration gets slip "2" (a refusal does not use a number).
- R21-d: Given desk A and desk B are fresh and each has stock flour 10, rice 5, sugar 2, oil 2, daal 2, when each gives its first ration on 2026-12-14, then desk A's slip is "1" and desk B's slip is also "1" (each desk has its own sequence).
- R21-e: Given the first ration on a desk is slip "1" in December 2026 and the desk has stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when the next ration is given in January 2027, then its slip is "2" (slips do not reset each month).
- R21-f: Given a desk gave its first ration as slip "1" and the desk has stock enough for two Small packages (flour 20, rice 10, sugar 4, oil 4, daal 4), when the desk is saved and reopened and a second eligible family collects, then the slip is "2" (slip numbers survive saving).

### R22
- R22-a: Given the Distribution screen is open before any ration is given, when the volunteer looks at the package reference, then Small shows 10 flour, 5 rice, 2 sugar, 2 oil and 2 daal, and Large shows 20 flour, 10 rice, 4 sugar, 4 oil and 4 daal.

### R23
- R23-a: Given the volunteer types `4210112345671` into the CNIC field, when input formatting runs, then the field shows `42101-1234567-1`.
- R23-b: Given the volunteer types `42a101-1234567-1x` into the CNIC field, when input formatting runs, then the field shows `42101-1234567-1` and no extra characters are kept.
- R23-c: Given the volunteer types more than thirteen CNIC digits, when input formatting runs, then only the first thirteen digits are kept and formatted.

### R24
- R24-a: Given the Distribution screen is open, when the volunteer chooses a distribution date, then the date field is a native calendar date picker and its value is in `YYYY-MM-DD` form.

### Carried from earlier features (checked here)
- R13-a: Given a 1-member eligible family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then the Small package (10/5/2/2/2) is returned and the stock becomes 0.
- R13-b: Given a 4-member eligible family and stock flour 10, rice 5, sugar 2, oil 2, daal 2, when ration is given on 2026-12-14, then the Small package is returned (at the upper edge of Small).
- R13-c: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then the Large package (20/10/4/4/4) is returned (at the lower edge of Large).
- R13-d: Given a 20-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then the Large package is returned, not a larger one.
- R13-e: Given a 4-member family and a 5-member family (both eligible) and stock flour 30, rice 15, sugar 6, oil 6, daal 6, when both collect on 2026-12-14, then the first gets Small (slip "1") and the second gets Large (slip "2").
- R13-f: Given a 6-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then the Large package is returned (just above the lower edge of Large).
- R14-g: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4 (all five are low), when the low-stock warning is checked, then all five are listed; when ration is given on 2026-12-14, then it is accepted and flour becomes 0 (the warning does not refuse).
- R15-c: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then flour becomes 0, not a negative number.
- R15-d: Given a 5-member eligible family and stock flour 19, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then it is refused with the stock message and flour stays 19.
- R15-e: Given a 5-member eligible family and stock flour 20, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then every stock item is exactly 0.
- R15-f: Given a 5-member eligible family and stock flour 21, rice 10, sugar 4, oil 4, daal 4, when ration is given on 2026-12-14, then it is accepted, flour is 1, and rice, sugar, oil and daal are 0.
- E3-a: Given an eligible 4-member family in Orangi and stock exactly one Small package (flour 10, rice 5, sugar 2, oil 2, daal 2), when it collects on 2026-12-14 with slip "1" and is then corrected to 6 members, income 30000, area Lyari and name "Sara Khan", then the saved ration still has the Small package, Orangi and slip "1", and the stock stays flour 0, rice 0, sugar 0, oil 0, daal 0 (a correction changes no ration already given).

## 5. Edge cases
- Stock exactly equal to the package is accepted. The item that was exact reaches 0, never a negative number.
- One unit below any required item refuses the whole ration. The other items are not reduced, even when they are more than enough.
- A refused attempt, for any reason, does not use up the month and does not use a slip. A later successful attempt in the same month is allowed.
- The first and last day of a month belong to the same month. The next day is a new month.
- December 2026 and December 2027 are different months, because the year is part of the month.
- A review family corrected to eligible in the same month may collect, because no successful ration was recorded yet.
- A family corrected after collecting keeps the old ration, package, area and slip (E3).
- A family registered on another desk is unregistered here. Each desk keeps its own families and slip numbers.
- A low-stock warning does not block a ration. Only an actual shortage refuses one.
- A 4-member family gets Small even when the stock would also fit Large. The package is chosen by size, not by stock.
- An invalid or missing date is refused before the family lookup.
- All five items at 0 refuses every ration and saves nothing.
- A family may collect on 2026-12-31 and again on 2027-01-01, because those are different months.
- The full CNIC is never shown, and a refusal message never contains a CNIC.
- A saved desk reopens with the same slip sequence, so the next successful ration gets the next number.

## 6. Not included
- Supervisor approval, override or a "give anyway" action for review families
- Partial packages, choosing individual items, or substituting one item for another
- More than one ration per family in a calendar month
- Backdating, editing, cancelling, refunding or deleting a ration or a slip
- Manual slip numbers or renumbering
- Printing slips (out of scope for the whole app)
- SMS or WhatsApp messages (out of scope for the whole app)
- Stock corrections, spoilage or manual reductions during distribution
- Distribution quotas per area or per day
- Home delivery or online distribution
- The monthly report screens and CSV (Feature 4); Feature 3 only saves the ration data Feature 4 will need
- Deleting families or removing/renaming areas (still out of scope for the whole app)

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| When more than one refusal applies, which check comes first? | The date is checked first. Then: not registered (R17), status (R16), already this month (R18), stock (R19). The first failure is the message. |
| What are the exact refusal messages? | Review: "Family is under review; no ration yet". Not eligible: "Family is not eligible for ration". Unknown CNIC: "No family is registered with this CNIC". Already this month: "This family already received ration this month". Short stock: "Not enough stock for this family's package". Invalid date: "Date must be a real date in YYYY-MM-DD form". |
| How are slip numbers assigned? | Continuous per desk, "1", "2", "3"... as text. They do not reset each month, and a refusal does not use a number. |
| Does a refused attempt count as the family's one ration for the month? | No. Only a successful ration counts. |
| What does "once a month" mean? | The calendar month of the distribution date (YYYY-MM). 2026-12-01 and 2026-12-31 are the same month; 2027-01-01 is the next month. |
| What if the date is missing or not a real date? | Refuse it with "Date must be a real date in YYYY-MM-DD form" and change nothing. |

The package-by-size rule comes from R13/R19 in the brief. The per-family once-a-month limit comes from R18. No supervisor override is included because R16 refuses review families.

## 8. Change log
- v2 (2026-12-15): approved refinement (R36/B1): short-stock refusal keeps R19 condition/"nothing changes" but message lists all short items with amount and unit.
- v1 (2026-12-14): first version. Client answers recorded: check order, exact refusal messages, continuous per-desk slip numbers, only successful rations count for the month, calendar-month definition, and invalid date refused.
- v2 (2026-12-14): readiness review closed. Saved rations and slip counters are hardened against damaged data, the home link is in place, documented test filenames match the suite, and verification is recorded in `tasks.md`.
