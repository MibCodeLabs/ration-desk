# Spec: Monthly report

- Feature: 04 Monthly report
- Status: Checked
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
At the end of the month the desk needs to know how many families were helped, where they came from, how much stock was used, and which eligible families still missed out. A supervisor uses this report to review the month's work and plan stock for the next month.

## 2. User stories
- As a supervisor, I want to see a monthly summary of distributions, so that I know how many families we helped and how much stock was used.
- As a supervisor, I want to see which eligible families did not receive ration in a month, so that the desk can follow up with them.
- As a supervisor, I want to download the monthly report as a CSV file, so that I can keep a record and share it.

## 3. Rules
- R22: The report shows how many unique families received ration in a selected calendar month. The month is identified as `YYYY-MM` (for example `2026-12`).
- R23: The report shows how many unique families received ration in each area for the selected month. Every desk-managed area is shown, including areas where 0 families received ration. Desk-managed areas are the 5 pre-loaded areas (Naya Nazimabad, Orangi, Korangi, Lyari, Malir) plus any areas added by the desk.
- R24: The report shows how much of each stock item was used in the selected month (the total quantity given out from distributions in that month). All 5 items are shown, even when usage is 0. Units match stock: kg for flour, rice, sugar, daal; litres for oil.
- R25: The report shows which eligible families did not receive ration in the selected month. "Eligible" means the family's current status is Eligible at the time the report is generated (income per person up to Rs 8,000, per R8). The list considers currently registered families. For each missed family the report shows name, masked CNIC, area, and phone.
- R26: The report can be downloaded as a CSV file. The download is a single CSV containing all report sections (summary, by-area counts, item usage, missed eligible families). The filename follows `ration-report-YYYY-MM.csv` (for example `ration-report-2026-12.csv`).

Cross-cutting rules that apply to this feature:
- R9: Never show a full CNIC on screen or in the report. Any CNIC shown must be masked (format like 42101-*******-1). This applies to the on-screen report and the CSV download.
- R10: If something is wrong (for example an invalid month value), show a clear message and produce no report.
- R18: A family gets ration only once a month (so a family can count at most once per month in R22/R23).
- R13: The package given to a family depends on family size (Small: 1–4 members = flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg; Large: 5+ members = flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, daal 4 kg).
- R4/A1-A4: The desk has pre-loaded areas and can add more areas; the report must cover areas managed by the desk.

## 4. Acceptance criteria

### R22 — Families served in a month
- R22-a: Given family "Ayesha Khan" (CNIC 42101-1234567-1, Naya Nazimabad) received ration on 2026-12-05 and family "Bilal Ahmed" (CNIC 42101-2345678-2, Lyari) received ration on 2026-12-20, when the supervisor generates the report for 2026-12, then the report shows 2 families received ration in 2026-12.
- R22-b (month boundary, at start): Given family "Ayesha Khan" received ration on 2026-12-01, when the supervisor generates the report for 2026-12, then that family is counted (total includes her).
- R22-c (month boundary, at end): Given family "Bilal Ahmed" received ration on 2026-12-31, when the supervisor generates the report for 2026-12, then that family is counted (total includes him).
- R22-d (just before month): Given family "Chacha Khan" received ration on 2026-11-30, when the supervisor generates the report for 2026-12, then that family is not counted in the 2026-12 total.
- R22-e (just after month): Given family "Dawood Shah" received ration on 2027-01-01, when the supervisor generates the report for 2026-12, then that family is not counted in the 2026-12 total.
- R22-f (limit, zero): Given no families received ration in 2026-12, when the supervisor generates the report for 2026-12, then the report shows 0 families received ration.
- R22-g (invalid month input): Given the supervisor enters month "2026-13", when they generate the report, then the request is refused with a clear message and no report is produced.

### R23 — Families served per area (every area, even 0)
- R23-a: Given in 2026-12 two eligible families from Naya Nazimabad and one eligible family from Lyari received ration, and no families from Orangi, Korangi, or Malir received ration, when the supervisor generates the report for 2026-12, then the report shows Naya Nazimabad: 2, Lyari: 1, Orangi: 0, Korangi: 0, Malir: 0.
- R23-b (every area shown, including 0): Given no families received ration in 2026-12, when the supervisor generates the report for 2026-12, then all five pre-loaded areas (Naya Nazimabad, Orangi, Korangi, Lyari, Malir) are shown, each with 0.
- R23-c (limit, just above zero): Given exactly 1 family from Korangi received ration in 2026-12 and no other families received ration, when the supervisor generates the report for 2026-12, then Korangi shows 1 and every other area shows 0.
- R23-d (area with distribution not double-counted): Given family "Ayesha Khan" (Naya Nazimabad) received ration once in 2026-12 (R18 allows only once per month), when the supervisor generates the report for 2026-12, then Naya Nazimabad shows 1 for that family, not more.
- R23-e (added area shown): Given the desk added area "Gulshan" (via A2) and no family from Gulshan received ration in 2026-12, when the supervisor generates the report for 2026-12, then Gulshan is shown with 0 along with the other desk-managed areas.

### R24 — Quantity of each item used in that month
- R24-a: Given one Small-family distribution happened in 2026-12 (family of 4 members, package: flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg) and one Large-family distribution happened in 2026-12 (family of 5 members, package: flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, daal 4 kg), when the supervisor generates the report for 2026-12, then the report shows used quantities as: flour 30 kg, rice 15 kg, sugar 6 kg, oil 6 litres, daal 6 kg.
- R24-b (limit, zero): Given no families received ration in 2026-12, when the supervisor generates the report for 2026-12, then the report shows used quantity 0 for each item: flour 0 kg, rice 0 kg, sugar 0 kg, oil 0 litres, daal 0 kg.
- R24-c (single distribution, at package amount): Given exactly one Small-family distribution happened in 2026-12 (family of 3 members), when the supervisor generates the report for 2026-12, then the report shows used quantities exactly equal to the Small package: flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg.
- R24-d (month boundary, just before month): Given a Small-family distribution happened on 2026-11-30 and no distributions happened in 2026-12, when the supervisor generates the report for 2026-12, then the report shows used quantity 0 for each item for 2026-12.
- R24-e (month boundary, at start): Given a Small-family distribution happened on 2026-12-01 (family of 2 members), when the supervisor generates the report for 2026-12, then the report shows used quantities: flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg.

### R25 — Eligible families who did not get ration in that month
- R25-a: Given "Ayesha Khan" (eligible, income per person Rs 6,000, Naya Nazimabad, CNIC 42101-1234567-1, phone 03001234567) did not receive ration in 2026-12, "Bilal Ahmed" (eligible, income per person Rs 8,000) received ration in 2026-12, and "Sana Raza" (review, income per person Rs 10,000) did not receive ration in 2026-12, when the supervisor generates the report for 2026-12, then the "eligible families who did not get ration" list includes Ayesha Khan and does not include Bilal Ahmed or Sana Raza.
- R25-b (not eligible excluded): Given "Farooq Ali" (not eligible, income per person Rs 15,000) did not receive ration in 2026-12, when the supervisor generates the report for 2026-12, then Farooq Ali is not included in the list.
- R25-c (limit, zero missed): Given all eligible families received ration in 2026-12, when the supervisor generates the report for 2026-12, then the "eligible families who did not get ration" list is empty.
- R25-d (all eligible missed): Given there are 2 eligible families and neither received ration in 2026-12, when the supervisor generates the report for 2026-12, then the list includes both eligible families.
- R25-e (CNIC masked and identifying details shown): Given eligible family "Ayesha Khan" (CNIC 42101-1234567-1, area Naya Nazimabad, phone 03001234567) did not receive ration in 2026-12 and appears in the missed list, when the report is shown, then the entry shows name "Ayesha Khan", CNIC 42101-*******-1, area "Naya Nazimabad", phone "03001234567", and the full CNIC is not shown.

### R26 — Download report as CSV
- R26-a: Given the supervisor has generated the monthly report for 2026-12, when the supervisor chooses to download the report, then a CSV file named `ration-report-2026-12.csv` is downloaded containing the 2026-12 report data.
- R26-b (report content present): Given the 2026-12 report shows 2 families served, per-area counts (including areas with 0), item usage totals for all 5 items, and 1 eligible family who missed ration, when the supervisor downloads the CSV, then the CSV includes those same report sections/values for 2026-12 (summary, by area, items used, missed eligible families).
- R26-c (CNIC masked in CSV): Given eligible family "Ayesha Khan" (CNIC 42101-1234567-1) appears in the missed-families section of the 2026-12 report, when the supervisor downloads the CSV, then the CSV shows 42101-*******-1 and does not contain the full CNIC 42101-1234567-1.
- R26-d (invalid month not downloadable): Given the supervisor enters month "2026-00", when they attempt to generate/download the report, then the request is refused with a clear message and no CSV is produced.

## 5. Edge cases
- Month with no distributions at all: R22 shows 0, R23 shows every desk-managed area with 0, R24 shows 0 for every item (with units), R25 shows all currently eligible families (or is empty if none are eligible).
- Month with no registered families at all: R22 shows 0, R23 shows every desk-managed area with 0, R24 shows 0 for every item, R25 is empty.
- All areas show 0 except one (covered by R23-c).
- A family registered but marked review or not eligible is never counted as "eligible family who did not get ration" (R25).
- An eligible family who received ration on the last day of the month (2026-12-31) is not listed as missed for that month; the same family who received ration only on 2026-11-30 is listed as missed for 2026-12 if still eligible (R22/R25 boundary).
- A distribution in the selected month uses the package for the family's size at the time of distribution; the report's "used" totals reflect what was actually given out (per R13).
- An area added after the selected month (A2) is a desk-managed area at report time and therefore appears in R23 with its count for that month (0 if no distributions in that area that month).
- Report requested for an invalid month value (not `YYYY-MM`, or impossible month like `2026-13` or `2026-00`): refused with a clear message, no report produced (R10).
- A valid future month (e.g. `2027-06`) is accepted as a month value; if no distributions exist, the report shows zeros/empty usage and applies R25 based on currently eligible families.
- CSV download must not expose full CNICs (R9 applies to downloads too).
- Because the brief does not store a registration date, R25 considers all currently registered families whose current status is Eligible at report time; a family registered after the selected month may appear as missed for that past month (minimal assumption, no new data field).

## 6. Not included
- Reports for date ranges other than a single calendar month (e.g. weekly, yearly, custom range).
- Editing or deleting past distribution records.
- Charts or graphs.
- Printing.
- SMS or WhatsApp sharing of the report.
- Automatically scheduling or emailing reports.
- Storing a family registration date (not in brief; R25 uses current eligible status).

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| How is the month identified/selected (e.g. `2026-12`, month name, date range)? What format should the system accept? | Use `YYYY-MM` only (e.g. `2026-12`). Any other format or impossible month is refused with a clear message and no report is produced. (Confirmed by project decision, minimal/best practice.) |
| Does "families got ration in a month" (R22/R23) mean unique families, based on the distribution date falling within that calendar month? | Yes. Count unique families whose distribution date falls within that calendar month (inclusive of day 1 through the last day of the month). (Confirmed.) |
| For R23, does "every area" mean all areas currently managed by the desk (the 5 pre-loaded areas plus any areas added via A2)? | Yes. Show all desk-managed areas at report time: the 5 pre-loaded areas plus any areas added via A2, even if the count is 0. (Confirmed.) |
| For R24, should "used" be reported in the same units as stock (kg for flour/rice/sugar/daal, litres for oil), and should it show all 5 items even when usage is 0? | Yes. Same units as stock (kg for flour/rice/sugar/daal, litres for oil). Show all 5 items always, even when usage is 0. (Confirmed.) |
| For R25, does "eligible families" mean families whose current status is Eligible at the time the report is generated? What identifying details should be shown for each missed family (name, masked CNIC, area, phone)? | Yes. "Eligible" means current status is Eligible at report-generation time (per R8). Show name, masked CNIC, area, and phone for each missed family. The list considers currently registered families (no registration date in brief); a family registered after the selected month may appear as missed for that past month (minimal assumption). (Confirmed.) |
| For R25, should the list include eligible families who were registered after the selected month ended, or only families who existed during that month? | Minimal assumption: include currently registered eligible families (no registration date stored). See note above. (Confirmed.) |
| For R26, what is the required CSV structure (columns/sections) and filename? Should it be a single CSV containing all report sections? | Single CSV containing all report sections: summary (month, families served), by area (area, families served), items used (item, quantity used, unit), missed eligible families (name, masked CNIC, area, phone). Filename: `ration-report-YYYY-MM.csv`. (Confirmed.) |
| Should the report be viewable on screen as well as downloadable, or is download-only enough? | Viewable on screen and downloadable as CSV. (Confirmed.) |
| What should happen if the user requests a report for an invalid month value? | Refused with a clear message; no report produced. (Confirmed.) |

## 8. Change log
- v1 (2026-12-14): first draft based on CLIENT-BRIEF.md R22–R26, with cross-references to R9, R13, R18, and A1–A4. Open questions recorded for client confirmation.
- v2 (2026-12-14): confirmed minimal decisions (YYYY-MM month format, unique families per calendar month, all desk-managed areas, all 5 items with units, current-eligible definition with identifying fields, single CSV with filename, screen+download, invalid month refused). Added boundary/invalid-input criteria and noted registration-date assumption. Status set to Checked.