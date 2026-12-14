# Spec: Stock

- Feature: 02 Stock
- Status: Checked
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
Volunteers must know what food the desk has before and during distribution. Stock arrives in whole units, is counted per desk, and must never show a negative quantity. The desk also needs an early warning when an item is running low, so more can be bought before a family is turned away.

## 2. User stories
- As a volunteer, I want to add stock when it arrives, so that the desk's count matches what is on the shelf.
- As a volunteer, I want to see the quantity of each of the five items, so that I know what we can give out.
- As a volunteer, I want a warning when an item is running low, so that we can buy more before distribution day.
- As a supervisor, I want stock to never go below zero, so that handouts and monthly figures stay trustworthy.

## 3. Rules
- R11: The desk keeps exactly five items, in this order: flour (kg), rice (kg), sugar (kg), oil (litres), daal (kg). A new desk starts every item at 0. Quantities are whole units of the item's own unit; the unit is a label and is never converted. Each desk keeps its own stock: two desks never share quantities.
- R12: A volunteer adds stock when it arrives.
  - The item must be exactly one of the five names in R11, in lowercase as written there. "Flour" is not accepted.
  - The quantity must be a whole number greater than 0: 1 is the smallest accepted; 0, negative numbers and fractions are refused.
  - There is no upper limit.
  - Adding stock increases only that item by the quantity given; the other four items do not change.
  - A refused addition changes nothing.
  - The item is checked before the quantity. The first failure is the one clear message:
    - unknown item: "Item must be one of: flour, rice, sugar, oil, daal"
    - bad quantity: "Quantity must be a whole number above 0"
- R13: Every family gets a package based on its size at the moment it collects:

  | Package | Family size | Flour | Rice | Sugar | Oil | Daal |
  |---|---|---|---|---|---|---|
  | Small | 1 to 4 members | 10 | 5 | 2 | 2 | 2 |
  | Large | 5 to 20 members | 20 | 10 | 4 | 4 | 4 |

  - A family with 4 members gets Small; a family with 5 members gets Large. R5 already limits a family to 20 members, so Large covers 5 to 20.
  - The package comes from the member count only, never from income or status.
  - The package is handed out in Feature 3. Feature 2 owns the table, and the Large quantities are also the low-stock thresholds in R14.
- R14: An item is "running low" when its stock is at or below one Large package:

  | Item | Low when stock is |
  |---|---|
  | flour | 20 or less |
  | rice | 10 or less |
  | sugar | 4 or less |
  | oil | 4 or less |
  | daal | 4 or less |

  - Exactly at the threshold counts as low: 20 flour is low, 21 flour is not.
  - The low-stock warning lists every low item, in R11 order, and is empty when no item is low. A fresh desk (all 0) lists all five.
  - The warning is information only. It never blocks adding stock, and it never blocks giving ration. Ration is refused only when an item is not enough (Feature 3, R19).
- R15: Stock never goes below 0, and no action may produce a negative quantity.
  - Adding stock only increases a quantity.
  - Giving ration is refused when any package item is short, and a refusal changes no stock (Feature 3, R19–R20). Giving that uses the last unit leaves that item at 0, never below.
  - There is no manual reduction, correction or deletion of stock in this version, so distribution is the only way stock goes down.

## 4. Acceptance criteria

> R13-a–f, R14-g and R15-c–f are checked in Feature 3 because they need distribution. They are listed here so none is lost.

### R11
- R11-a: Given a fresh desk, when its stock is read, then it has exactly five items — flour 0, rice 0, sugar 0, oil 0, daal 0 — and no other item.
- R11-b: Given a fresh desk, when 10 flour is added, then flour is 10 and rice, sugar, oil and daal are still 0.
- R11-c: Given desk A adds 10 flour and desk B is fresh, when both are read, then desk A has flour 10 and desk B has flour 0 (each desk keeps its own stock).
- R11-d: Given a desk with flour 10, rice 5, sugar 2, oil 2 and daal 2, when that desk is reopened from its saved data, then the five quantities are the same.
- R11-e: Given a fresh desk, when its stock is shown, then flour, rice, sugar and daal are labelled kg and oil is labelled litres.
- R11-f: Given a desk with flour 5, rice 4, sugar 3, oil 2 and daal 1, when its stock is read, then the items appear in the order flour, rice, sugar, oil, daal.

### R12
- R12-a: Given a fresh desk, when 1 flour is added, then it is accepted and flour is 1 (the smallest allowed quantity).
- R12-b: Given a fresh desk, when 0 flour is added, then it is refused with "Quantity must be a whole number above 0" and flour stays 0 (one below the smallest).
- R12-c: Given a fresh desk, when 2 flour is added, then it is accepted and flour is 2 (just above the smallest).
- R12-d: Given flour 10, when 5 more flour is added, then flour is 15.
- R12-e: Given flour 10, when 2.5 flour is added, then it is refused and flour stays 10 (not a whole number).
- R12-f: Given flour 10, when -1 flour is added, then it is refused and flour stays 10 (negative).
- R12-g: Given a fresh desk, when 1000000 rice is added, then it is accepted and rice is 1000000 (there is no upper limit).
- R12-h: Given a fresh desk, when 5 ghee is added, then it is refused with "Item must be one of: flour, rice, sugar, oil, daal" and all five items stay 0.
- R12-i: Given a fresh desk, when 5 "Flour" is added, then it is refused (item names are matched exactly, including case).
- R12-j: Given a fresh desk, when 0 ghee is added, then the message is about the item (the item is checked before the quantity).
- R12-k: Given sugar 3, flour 10, rice 5, oil 2 and daal 2, when 2 sugar is added, then sugar is 5 and the other four items are unchanged.

### R13
- R13-a: Given a family with 1 member and enough stock, when it collects ration in Feature 3, then it gets Small: 10 flour, 5 rice, 2 sugar, 2 oil, 2 daal.
- R13-b: Given a family with 4 members and enough stock, when it collects in Feature 3, then it still gets Small (at the upper boundary of Small).
- R13-c: Given a family with 5 members and enough stock, when it collects in Feature 3, then it gets Large: 20 flour, 10 rice, 4 sugar, 4 oil, 4 daal (at the lower boundary of Large).
- R13-d: Given a family with 20 members (the maximum in R5) and enough stock, when it collects in Feature 3, then it gets Large, not a larger package.
- R13-e: Given a family with 4 members and another with 5 members on the same day, and enough stock for both, when both collect in Feature 3, then the first gets Small and the second gets Large.
- R13-f: Given a family with 6 members and enough stock, when it collects in Feature 3, then it gets Large (just above the lower boundary of Large).

### R14
- R14-a: Given flour 20, rice 10, sugar 4, oil 4 and daal 4, when low stock is checked, then all five are low, in the order flour, rice, sugar, oil, daal (at the threshold).
- R14-b: Given flour 21, rice 11, sugar 5, oil 5 and daal 5, when low stock is checked, then the list is empty (every item one above its threshold).
- R14-c: Given flour 19, rice 9, sugar 3, oil 3 and daal 3, when low stock is checked, then all five are low (every item one below its threshold).
- R14-d: Given flour 10, rice 21, sugar 4, oil 5 and daal 0, when low stock is checked, then the list is flour, sugar, daal — in R11 order, not in the order of how low each item is.
- R14-e: Given a fresh desk (all 0), when low stock is checked, then all five are low in R11 order.
- R14-f: Given flour 20, when 1 flour is added, then it is accepted and flour is 21 (the warning does not block work).
- R14-g: Given flour 20, rice 10, sugar 4, oil 4 and daal 4, when a Large family collects in Feature 3, then it is accepted and flour becomes 0 (the warning alone does not refuse a handout).

### R15
- R15-a: Given flour 12, when 0 flour is added, then it is refused and flour stays 12 (a refused action cannot lower stock).
- R15-b: Given a fresh desk, when the additions 0 flour, -1 flour, 2.5 flour, 5 ghee and 5 "Flour" are each tried, then every stock value is still 0.
- R15-c: Given flour 20, rice 10, sugar 4, oil 4 and daal 4, when a Large family collects in Feature 3, then flour becomes 0, not a negative number (stock used exactly to the last unit).
- R15-d: Given flour 19, rice 10, sugar 4, oil 4 and daal 4, when a Large family tries to collect in Feature 3, then it is refused and flour stays 19 (one below the package).
- R15-e: Given flour 20, rice 10, sugar 4, oil 4 and daal 4, when a Large family collects in Feature 3, then every item is exactly 0.
- R15-f: Given flour 21, rice 10, sugar 4, oil 4 and daal 4, when a Large family collects in Feature 3, then it is accepted, flour is 1 and rice, sugar, oil and daal are 0 (just above the package, so stock stays positive).

## 5. Edge cases
- A fresh desk warns on all five items. This is intended, not a bug: nothing has arrived yet.
- Exactly at the threshold counts as low (20 flour warns); one unit more (21) does not.
- The low warning never refuses anything. Only an item that is not enough refuses a handout (Feature 3).
- Stock is shared by the whole desk, not per area: families from every area draw from the same five quantities.
- Quantities are whole units only. There is no half kg and no 0.5 litre.
- Oil is counted in litres and the other four in kg. The app never converts between units.
- No upper limit: a very large addition (for example 1000000) is accepted, so a bulk delivery can be recorded.
- Adding stock records no date, supplier, price or receipt number in this version. Stock is the running total only.
- A stock addition never changes families, their status, or a report already produced.
- A saved desk keeps its stock when it is opened again; a different desk starts at 0.
- A review or not-eligible family never receives a package, so it never reduces stock (Feature 3).
- Correcting a family's size after it has collected does not change stock already used (Feature 1 E3, Feature 3).
- An unknown item is refused even when the quantity is valid, and a bad quantity is refused even when the item is valid.
- The screen offers only the five items as choices. An unknown item should only arrive from a bad import or a programming mistake, and it is still refused.
- Two additions of the same item simply add together; there is one running total per item, not separate deliveries.

## 6. Not included
- Manual stock reduction, correction or deletion (spoilage, damage, counting mistakes)
- Stock per area, per batch, per expiry date or per supplier
- Purchase price, cost, invoices or payments
- Editing or deleting a past stock addition, or a history of who added what and when
- Automatic reordering, purchase orders, or alerts by SMS, WhatsApp or email
- Import or export of stock (only the monthly report CSV in Feature 4)
- Units other than kg and litres, or conversion between units
- Deleting the five items or adding new items beyond R11

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What counts as "running low" in R14? | At or below one Large package: flour 20 or less, rice 10 or less, sugar 4 or less, oil 4 or less, daal 4 or less. |
| Is there a maximum stock in R12? | No. The quantity is any whole number above 0. |
| Can stock be reduced by hand, for example spoilage or a typing mistake? | No. Only giving ration reduces stock (Feature 3). |
| In what order is the low-stock list shown? | R11 order: flour, rice, sugar, oil, daal. |

## 8. Change log
- v1 (2026-12-14): first version. Client answers recorded: low stock at or below one Large package; unknown items refused with no upper limit; no manual stock reduction; low-stock list in R11 order.
- v2 (2026-12-14): review fixes. Cross-feature criteria now state the full stock setup; added R11-e, R11-f, R13-f and R15-f; R11-d reworded as reopening the same desk. No rule or client answer changed.
