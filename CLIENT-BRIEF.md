# Client brief: Ration Desk

## Who we are
We are a welfare desk in Karachi. Every month we give free ration to families who need it. Volunteers sit at the desk, register families and hand out ration. A supervisor checks difficult cases.

## Our problem
We use a register and WhatsApp. Some families collect ration twice. Stock runs out without warning. At the end of the month nobody knows how many families we helped.

## What we want
A simple web app for the desk, with 4 features. Build them in this order.

### Feature 1: Families
- R1: Every family needs the name of the head of the family.
- R2: CNIC must look like 42101-1234567-1 (5 digits, dash, 7 digits, dash, 1 digit).
- R3: Phone must be 11 digits and start with 03, like 03001234567.
  - **Added (client):** one phone number belongs to one family. A second family with the same phone is refused.
- R4: Area must be one of: Naya Nazimabad, Orangi, Korangi, Lyari, Malir.
  - **Added (client):** the five areas above are pre-loaded for every desk, and the desk can add more areas at any time, separately from family registration (see A1–A4).
- R5: Family members: a whole number from 1 to 20.
- R6: Monthly income of the whole family: a whole number of rupees.
- R7: The same CNIC cannot be registered twice.
- R8: We decide by income per person (income divided by members):
  - up to Rs 8,000 per person: **eligible**
  - more than Rs 8,000 and up to Rs 12,000: **review** (a supervisor must check; no ration yet)
  - more than Rs 12,000: **not eligible**
- R9: Never show the full CNIC on the screen. Show it like 42101-\*\*\*\*\*\*\*-1.
- R10: If something is wrong, save nothing and show a clear message.

### Feature 1 extra: correcting a family
- E1: A family's name, CNIC, phone, area, members and income can be corrected after registration.
- E2: A correction follows the same checks as registration. A new CNIC or phone that belongs to another family is refused.
- E3: A correction never changes ration already given or a report already produced.

### Feature 1 extra: areas
- A1: The five areas in R4 are pre-loaded for every desk.
- A2: A volunteer can add an area from a separate Areas screen, without registering a family.
- A3: An area name must not be empty and must not repeat an existing area.
- A4: A new area can be used for registration as soon as it is added.

### Feature 2: Stock
- R11: We keep 5 items: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg). Stock starts at 0.
- R12: Volunteers add stock when it arrives. The quantity must be a whole number above 0.
- R13: Each family gets a package based on its size:

  | Package | Family size | Flour | Rice | Sugar | Oil | Daal |
  |---|---|---|---|---|---|---|
  | Small | 1 to 4 members | 10 | 5 | 2 | 2 | 2 |
  | Large | 5 or more members | 20 | 10 | 4 | 4 | 4 |

- R14: Show a warning when an item is running low.
- R15: Stock can never go below 0.

### Feature 3: Distribution day
- R16: Only eligible families get ration. Review and not-eligible families are refused with a clear message.
- R17: A CNIC that is not registered is refused.
- R18: A family gets ration only once a month.
- R19: The family gets the package for its size. If any item is not enough, refuse and change nothing.
- R20: Giving ration reduces the stock.
- R21: Every ration gets a slip number.

### Feature 4: Monthly report
- R22: How many families got ration in a month.
- R23: How many families got ration in each area (show every area, even 0).
- R24: How much of each item was used in that month.
- R25: Which eligible families did not get ration in that month.
- R26: Download the report as a CSV file.

## Not included in this version
- Deleting families
<!-- Changed: "Deleting or editing families" replaced. Editing is now part of Feature 1 (E1–E3). Deleting is still not included. -->
- Removing or renaming areas
<!-- Added: areas can only be added (A2). -->
- SMS or WhatsApp messages
- Printing

## Data
Use only made-up names, CNICs and phone numbers. Never use real people's details.

## Questions?
Some details are missing on purpose. Ask us in the client meeting.

## Change log
- Client follow-up meeting. Phone number made unique (R3 note); areas made a managed list with a separate add-area step (R4 note, A1–A4); family correction added (E1–E3) and removed from "Not included". Everything else unchanged.
