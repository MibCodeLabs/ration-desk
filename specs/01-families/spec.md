# Spec: Families

- Feature: 01 Families
- Status: Done
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
Volunteers at the welfare desk need one clean record per family, taken once at the desk. The record must be refused if it is wrong, must never repeat a family, and must say at once whether the family can get ration.

## 2. User stories
- As a volunteer, I want to register a family once, so that the same household cannot collect twice.
- As a volunteer, I want to be told immediately whether a family is eligible, needs review, or is not eligible, so that I do not have to work it out by hand.
- As a volunteer, I want to correct a mistake in a family's details, so that a mistyped phone number does not lock the family out.
- As a supervisor, I want to see which families need a check, so that I can decide on difficult cases.
- As a volunteer, I want to add a new area when the desk starts serving it, so that I am not blocked while registering a family.

## 3. Rules
- R1: Every family needs the name of the head of the family. The name is required, is stored without leading or trailing spaces, and has no other restriction (a name of digits is accepted).
- R2: The CNIC must be exactly 5 digits, a dash, 7 digits, a dash, 1 digit (for example 42101-1234567-1). Dashes are required as typed; the desk does not add them or reformat. Any digits are allowed, including leading zeros.
- R3: The phone must be 11 digits and start with 03 (for example 03001234567). No spaces, dashes or other characters are accepted.
  - R3 note (client): a phone number belongs to one family only, across every family we save.
- R4: The area must be one of the desk's areas. It is matched exactly after trimming spaces, so `orangi` is not the same as `Orangi`.
  - R4 note (client): the five areas in the brief are pre-loaded; the desk can add more areas from a separate Areas step, without registering a family (A1–A4).
- R5: Family members is a whole number from 1 to 20, both included.
- R6: Monthly income of the whole family is a whole number of rupees. Zero is allowed; negative and fractional amounts are refused. There is no upper limit.
- R7: The same CNIC cannot be registered twice. The check is per desk: each desk has its own families.
- R8: The status comes from income per person, using the exact quotient with no rounding:
  - up to and including Rs 8,000 per person: **eligible**;
  - more than Rs 8,000 and up to and including Rs 12,000: **review** (a supervisor must check, no ration yet);
  - more than Rs 12,000: **not eligible**.
  - R8 note (client): families with status review or not eligible are still saved, with their status. Nothing in this version changes a saved status except a correction (E1–E3).
- R9: The full CNIC is never shown on screen. It is shown as the first 5 digits, 7 stars and the last digit, for example 42101-*******-1. Messages about a family never contain a CNIC. The phone number is not hidden.
- R10: If any check fails, nothing is saved and one clear message says what is wrong. Checks run in this order: name, CNIC, phone, area, members, income, duplicate CNIC, duplicate phone. The first failure is the message shown.
- E1: A family's name, CNIC, phone, area, members and income can be corrected after registration. The status is recalculated from the corrected members and income.
- E2: A correction runs the same checks as registration, except that the family's own CNIC and phone are not duplicates of itself. A new CNIC or phone that belongs to another family is refused.
- E3: A correction never changes ration already given or a report already produced.
- A1: The five areas in R4 are pre-loaded for every desk, in that order.
- A2: A volunteer can add an area from a separate Areas step, without registering a family.
- A3: An area name must not be empty after trimming and must not repeat an existing area. It is stored trimmed.
- A4: A new area can be used for registration and for corrections as soon as it is added. Areas can only be added: they cannot be renamed or removed.

## 4. Acceptance criteria

### R1
- R1-a: Given name "Ali Raza", CNIC 42101-1234567-1, phone 03001234567, area Orangi, 4 members, income 20000, when the family is registered, then it is accepted with status eligible.
- R1-b: Given the same family but the name is "   ", when it is registered, then it is refused and nothing is saved.
- R1-c: Given the same family but the name is "  Ali Raza  ", when it is registered, then it is accepted and the saved name is "Ali Raza".

### R2
- R2-a: 42101-1234567-1 is accepted.
- R2-b: 4210-1234567-1 is refused (4 digits before the first dash).
- R2-c: 421011-1234567-1 is refused (6 digits before the first dash).
- R2-d: 42101-123456-1 is refused (6 digits in the middle).
- R2-e: 42101-12345678-1 is refused (8 digits in the middle).
- R2-f: 42101-1234567-12 is refused (2 digits at the end).
- R2-g: 4210112345671 is refused (no dashes).
- R2-h: 42101/1234567/1 is refused (wrong separator).

### R3
- R3-a: 03001234567 is accepted.
- R3-b: 0300123456 is refused (10 digits, one below the limit).
- R3-c: 030012345678 is refused (12 digits, one above the limit).
- R3-d: 04001234567 is refused (does not start with 03).
- R3-e: 0300-1234567 is refused (11 characters but not 11 digits).
- R3-f: Given 03001234567 belongs to a registered family, when another family with CNIC 42101-7654321-2 registers with the same phone, then it is refused with "This phone number is already registered" and nothing is saved.
- R3-g: Given 03001234567 is registered, when another family registers with 03001234568, then it is accepted.

### R4
- R4-a: Orangi is accepted.
- R4-b: Saddar is refused.
- R4-c: Each of Naya Nazimabad, Orangi, Korangi, Lyari and Malir is accepted.
- R4-d: orangi is refused on a fresh desk (no area with that exact name).
- R4-e: Given the desk has added Baldia, when a family registers with area Baldia, then it is accepted.
- R4-f: Given the desk has not added Baldia, when a family registers with area Baldia, then it is refused.

### R5
- R5-a: 1 member is accepted (at the minimum).
- R5-b: 0 members is refused (one below the minimum).
- R5-c: 2 members is accepted (just above the minimum).
- R5-d: 20 members is accepted (at the maximum).
- R5-e: 19 members is accepted (just below the maximum).
- R5-f: 21 members is refused (one above the maximum).
- R5-g: 4.5 members is refused (not a whole number).

### R6
- R6-a: income 0 is accepted, and with 4 members the status is eligible.
- R6-b: income 1 is accepted.
- R6-c: income 25000 is accepted.
- R6-d: income 25000.5 is refused (not whole rupees).
- R6-e: income -1 is refused (negative).

### R7
- R7-a: Given 42101-1234567-1 is registered as "Ali Raza", when a family with the same CNIC and the name "Sara Khan" registers, then it is refused and only one family exists, still named "Ali Raza".
- R7-b: Given 42101-1234567-1 is registered, when 42101-1234567-2 registers, then it is accepted.

### R8
- R8-a: 1 member, income 8000: 8000 per person, eligible (at the lower limit).
- R8-b: 1 member, income 8001: 8001 per person, review (just above the lower limit).
- R8-c: 1 member, income 7999: 7999 per person, eligible (just below the lower limit).
- R8-d: 4 members, income 32000: 8000 per person, eligible (at the lower limit).
- R8-e: 4 members, income 32001: 8000.25 per person, review (just above the lower limit).
- R8-f: 4 members, income 48000: 12000 per person, review (at the upper limit).
- R8-g: 4 members, income 48001: 12000.25 per person, not eligible (just above the upper limit).
- R8-h: 4 members, income 47999: 11999.75 per person, review (just below the upper limit).
- R8-i: 3 members, income 20000: 6666.67 per person, eligible (a quotient that is not a whole number is not rounded).
- R8-j: 3 members, income 24001: 8000.33 per person, review.
- R8-k: 20 members, income 240000: 12000 per person, review.
- R8-l: 20 members, income 240001: 12000.05 per person, not eligible.

### R9
- R9-a: 42101-1234567-1 is shown as 42101-*******-1.
- R9-b: Given a registered family, when the family list is shown, then 42101-1234567-1 does not appear in it.
- R9-c: Given 42101-1234567-1 is registered, when the duplicate CNIC message is shown, then the message contains no CNIC.
- R9-d: Given a registered family with phone 03001234567, when the family list is shown, then 03001234567 is shown in full.

### R10
- R10-a: Given a valid family but phone 0300123456, when it is saved, then one clear message is shown and the family cannot be looked up afterwards.
- R10-b: Given name "   " and 21 members, when it is saved, then one message about the name is shown and nothing is saved.
- R10-c: Given area Saddar and a phone already registered, when it is saved, then the message is about the area (area is checked before the duplicate phone).
- R10-d: Given every field is valid, when it is saved, then the family is saved exactly once and the status is returned.

### E1–E3
- E1-a: Given 4 members and income 32000 (eligible), when the family is corrected to income 48001, then the status becomes not eligible.
- E1-b: Given the family is corrected twice, then it is still one family and the last values are the ones kept.
- E2-a: Given 42101-1234567-1 and 42101-7654321-2 are registered, when the first is corrected to CNIC 42101-7654321-2, then it is refused and the first family still has 42101-1234567-1.
- E2-b: Given a family with CNIC 42101-1234567-1, when its name is corrected and the CNIC is left as it is, then it is accepted (a family is not its own duplicate).
- E2-c: Given 03001234567 belongs to another family, when a family is corrected to that phone, then it is refused and the old phone is kept.
- E3-a: Checked in Feature 3: a family corrected after collecting ration keeps the ration and the slip it already received.

### A1–A4
- A1-a: A fresh desk lists Naya Nazimabad, Orangi, Korangi, Lyari, Malir, in that order.
- A2-a: When "Baldia" is added, then it is accepted and the list is the five areas with Baldia last.
- A3-a: Adding "   " is refused.
- A3-b: Adding "Orangi" is refused (already exists).
- A3-c: Adding " Orangi " is refused (the same area after trimming).
- A3-d: Adding "Orangii" is accepted (a different name).
- A4-a: Given Baldia has been added, when a family registers with area Baldia, then it is accepted.
- A4-b: Given a family registered in Orangi, when Baldia is added, then the family still shows Orangi.

## 5. Edge cases
- Leading and trailing spaces in the name or area are removed before checking and before saving.
- A CNIC or phone that is only different by spaces is not a new value: it is refused by R2 or R3, so no duplicate can hide behind spacing.
- Income 0 makes the status eligible, because 0 per person is under Rs 8,000.
- A quotient that is not a whole number, such as 20000 divided by 3, is compared as it is, never rounded.
- Two families with the same phone number are refused, even if they are different households.
- A mistyped phone is fixed with a correction (E2), not by registering again.
- Correcting a family after it has collected ration changes nothing about that ration or about a past report (E3, checked in Feature 3).
- Adding an area does not change families already saved in other areas.
- Adding a near-duplicate area such as Orangii is allowed; the desk is expected to name areas carefully.
- The desk data is per instance: a family registered on one desk is unknown to another desk.

## 6. Not included
- Deleting families
- Removing or renaming areas
- Importing or exporting families
- Searching families by name, phone or area
- Storing other members of the family (only the head's name is recorded)
- SMS or WhatsApp messages
- Printing
- Supervisor logins or an approval step for corrections

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Is a phone number unique? | Yes, one family per phone; a second family with it is refused. |
| Can a family be corrected later? | Yes, all six fields, with the same checks; a new CNIC or phone must still be unique. Deleting is not included. |
| Does a correction change ration already given or a past report? | No. History keeps what was true on the day. |
| Can the desk add areas? | Yes, from a separate Areas step. The five brief areas are pre-loaded. |
| Are area names matched exactly? | Yes, after trimming. `orangi` is a different area from `Orangi`. |
| Can areas be removed or renamed? | No, add only. |
| Which message is shown when several fields are wrong? | The first failure, in the order: name, CNIC, phone, area, members, income, duplicate CNIC, duplicate phone. |
| Are review and not-eligible families saved? | Yes, with their status. |
| Is income 0 accepted? | Yes; 0 per person is eligible. |
| Is income per person rounded? | No; the exact quotient is compared, and 8000 and 12000 stay in the lower band. |
| Is the phone shown in full on screen? | Yes. Only the CNIC is hidden. |
| Is a name made only of digits accepted? | Yes; a name only has to be not empty. |

## 8. Change log
- v2 (2026-12-15): approved UI/DB refinement update (A1): areas may be renamed; rename updates existing references; areas still cannot be removed.
- v1: first version. Client follow-up: unique phone (R3 note), managed areas with a separate add step (R4 note, A1–A4), corrections (E1–E3).
