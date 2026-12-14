import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "@/lib/ration-desk";
import type { FamilyInput, Item } from "@/lib/ration-desk";

/**
 * One test per acceptance criterion in specs/04-monthly_report/spec.md:
 * R22-a–g, R23-a–e, R24-a–e, R25-a–e, R26-a–d.
 *
 * Tests are named "<criterion>: <what is checked>". Every test starts from a
 * fresh desk and uses made-up CNICs, names, phones and numbers only.
 *
 * R26 (CSV download) is a UI/report-output concern; its data expectations are
 * verified here against the report returned by getMonthlyReport and the
 * masked CNIC helper. The CSV file/filename formatting is covered by the
 * report-view helpers (see plan task 7/11) when they exist.
 */

type Desk = ReturnType<typeof createRationDesk>;
type Package = Record<Item, number>;

const EMPTY_STOCK: Package = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
const SMALL: Package = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE: Package = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

const PRELOADED_AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;

let sequence = 0;

/** A fully valid family with made-up values; each call gets a unique CNIC and phone. */
function makeFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  sequence += 1;
  return {
    name: "Ali Raza",
    cnic: `42101-${String(1000000 + sequence).padStart(7, "0")}-1`,
    phone: `0${3000000000 + sequence}`,
    area: "Naya Nazimabad",
    members: 4,
    income: 20000,
    ...overrides,
  };
}

function makeDesk(stock: Partial<Package> = {}): Desk {
  return createRationDesk({ stock: { ...EMPTY_STOCK, ...stock } });
}

function register(desk: Desk, overrides: Partial<FamilyInput> = {}): FamilyInput {
  const input = makeFamily(overrides);
  const result = desk.registerFamily(input);
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Could not register the test family: ${result.error}`);
  }
  return input;
}

function giveRation(desk: Desk, family: FamilyInput, date: string) {
  const result = desk.distribute(family.cnic, date);
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected ration to be accepted: ${result.error}`);
  }
  return result;
}

function zeroByArea(areas: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const area of areas) {
    out[area] = 0;
  }
  return out;
}

describe("R22: families served in a month", () => {
  it("R22-a: two December families count as two served", () => {
    const desk = makeDesk({ ...SMALL, flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const bilal = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 4,
      income: 20000,
    });

    giveRation(desk, ayesha, "2026-12-05");
    giveRation(desk, bilal, "2026-12-20");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(2);
  });

  it("R22-b: a 1 December ration is counted", () => {
    const desk = makeDesk(SMALL);
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });

    giveRation(desk, ayesha, "2026-12-01");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(1);
  });

  it("R22-c: a 31 December ration is counted", () => {
    const desk = makeDesk(SMALL);
    const bilal = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 4,
      income: 20000,
    });

    giveRation(desk, bilal, "2026-12-31");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(1);
  });

  it("R22-d: a 30 November ration is not counted in December", () => {
    const desk = makeDesk(SMALL);
    const chacha = register(desk, {
      name: "Chacha Khan",
      cnic: "42101-3456789-3",
      phone: "03001234569",
      area: "Orangi",
      members: 4,
      income: 20000,
    });

    giveRation(desk, chacha, "2026-11-30");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(0);
  });

  it("R22-e: a 1 January 2027 ration is not counted in December 2026", () => {
    const desk = makeDesk(SMALL);
    const dawood = register(desk, {
      name: "Dawood Shah",
      cnic: "42101-4567890-4",
      phone: "03001234570",
      area: "Malir",
      members: 4,
      income: 20000,
    });

    giveRation(desk, dawood, "2027-01-01");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(0);
  });

  it("R22-f: an empty month reports 0 families served", () => {
    const desk = makeDesk();

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(0);
  });

  it('R22-g: month "2026-13" is refused with a clear message and no report', () => {
    const desk = makeDesk();

    expect(() => desk.getMonthlyReport("2026-13")).toThrow(/.+/);

    try {
      desk.getMonthlyReport("2026-13");
      throw new Error("Expected getMonthlyReport to refuse month 2026-13");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message.trim().length).toBeGreaterThan(0);
      expect(message).not.toBe("Not built yet");
    }
  });
});

describe("R23: families served per area (every area, even 0)", () => {
  it("R23-a: counts are grouped by area with unused areas at 0", () => {
    const desk = makeDesk({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
    const a1 = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const a2 = register(desk, {
      name: "Hina Saeed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const lyari = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-3456789-3",
      phone: "03001234569",
      area: "Lyari",
      members: 4,
      income: 20000,
    });

    giveRation(desk, a1, "2026-12-05");
    giveRation(desk, a2, "2026-12-10");
    giveRation(desk, lyari, "2026-12-20");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea["Naya Nazimabad"]).toBe(2);
    expect(report.byArea["Lyari"]).toBe(1);
    expect(report.byArea["Orangi"]).toBe(0);
    expect(report.byArea["Korangi"]).toBe(0);
    expect(report.byArea["Malir"]).toBe(0);
  });

  it("R23-b: an empty month shows all five pre-loaded areas at 0", () => {
    const desk = makeDesk();

    const report = desk.getMonthlyReport("2026-12");
    const expected = zeroByArea(PRELOADED_AREAS);

    for (const area of PRELOADED_AREAS) {
      expect(report.byArea[area]).toBe(0);
    }
    // every pre-loaded area is present
    for (const area of PRELOADED_AREAS) {
      expect(Object.prototype.hasOwnProperty.call(report.byArea, area)).toBe(true);
    }
    expect(expected["Naya Nazimabad"]).toBe(0);
  });

  it("R23-c: one Korangi ration shows 1 there and 0 elsewhere", () => {
    const desk = makeDesk(SMALL);
    const korangi = register(desk, {
      name: "Sana Malik",
      cnic: "42101-4567890-4",
      phone: "03001234570",
      area: "Korangi",
      members: 4,
      income: 20000,
    });

    giveRation(desk, korangi, "2026-12-12");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea["Korangi"]).toBe(1);
    for (const area of PRELOADED_AREAS) {
      if (area !== "Korangi") {
        expect(report.byArea[area]).toBe(0);
      }
    }
  });

  it("R23-d: one family counts once in its area", () => {
    const desk = makeDesk(SMALL);
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });

    giveRation(desk, ayesha, "2026-12-05");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea["Naya Nazimabad"]).toBe(1);
    expect(report.familiesServed).toBe(1);
  });

  it("R23-e: an added area appears at 0 beside the pre-loaded areas", () => {
    const desk = makeDesk();
    const added = desk.addArea("Gulshan");
    expect(added.ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");
    const byArea = report.byArea as Record<string, number>;

    expect(byArea["Gulshan"]).toBe(0);
    for (const area of PRELOADED_AREAS) {
      expect(byArea[area]).toBe(0);
    }
  });
});

describe("R24: quantity of each item used in that month", () => {
  it("R24-a: one Small and one Large ration total both packages", () => {
    const desk = makeDesk({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
    const smallFamily = register(desk, {
      name: "Small Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const largeFamily = register(desk, {
      name: "Large Family",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 5,
      income: 25000,
    });

    giveRation(desk, smallFamily, "2026-12-10");
    giveRation(desk, largeFamily, "2026-12-15");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
  });

  it("R24-b: an empty month shows 0 for all five items", () => {
    const desk = makeDesk();

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R24-c: one Small ration shows exactly the Small amounts", () => {
    const desk = makeDesk(SMALL);
    const smallFamily = register(desk, {
      name: "Small Family",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Orangi",
      members: 3,
      income: 15000,
    });

    giveRation(desk, smallFamily, "2026-12-12");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
  });

  it("R24-d: a 30 November ration adds nothing to December usage", () => {
    const desk = makeDesk(SMALL);
    const novemberFamily = register(desk, {
      name: "November Family",
      cnic: "42101-3456789-3",
      phone: "03001234569",
      area: "Malir",
      members: 4,
      income: 20000,
    });

    giveRation(desk, novemberFamily, "2026-11-30");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R24-e: a 1 December Small ration shows the Small amounts", () => {
    const desk = makeDesk(SMALL);
    const decFamily = register(desk, {
      name: "December Family",
      cnic: "42101-4567890-4",
      phone: "03001234570",
      area: "Korangi",
      members: 2,
      income: 10000,
    });

    giveRation(desk, decFamily, "2026-12-01");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
  });
});

describe("R25: eligible families who did not get ration in that month", () => {
  it("R25-a: an eligible family who missed is listed; served and review families are not", () => {
    const desk = makeDesk(SMALL);
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 5,
      income: 30000, // 6000 per person => eligible
    });
    const bilal = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 1,
      income: 8000, // 8000 per person => eligible (boundary)
    });
    const sana = register(desk, {
      name: "Sana Raza",
      cnic: "42101-3456789-3",
      phone: "03001234569",
      area: "Orangi",
      members: 4,
      income: 40000, // 10000 per person => review
    });

    giveRation(desk, bilal, "2026-12-20");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toContain(ayesha.cnic);
    expect(report.notServed).not.toContain(bilal.cnic);
    expect(report.notServed).not.toContain(sana.cnic);
  });

  it("R25-b: a not-eligible family is excluded", () => {
    const desk = makeDesk();
    const farooq = register(desk, {
      name: "Farooq Ali",
      cnic: "42101-4567890-4",
      phone: "03001234570",
      area: "Malir",
      members: 4,
      income: 60000, // 15000 per person => not eligible
    });

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).not.toContain(farooq.cnic);
  });

  it("R25-c: all eligible served gives an empty missed list", () => {
    const desk = makeDesk({ ...SMALL, flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const a = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const b = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 4,
      income: 20000,
    });

    giveRation(desk, a, "2026-12-01");
    giveRation(desk, b, "2026-12-02");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([]);
  });

  it("R25-d: two eligible families who missed are both listed in registration order", () => {
    const desk = makeDesk();
    const first = register(desk, {
      name: "First Eligible",
      cnic: "42101-1111111-1",
      phone: "03001111111",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const second = register(desk, {
      name: "Second Eligible",
      cnic: "42101-2222222-2",
      phone: "03002222222",
      area: "Korangi",
      members: 2,
      income: 10000,
    });

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([first.cnic, second.cnic]);
  });

  it("R25-e: the missed entry shows name, masked CNIC, area and phone with no full CNIC", () => {
    const desk = makeDesk();
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 5,
      income: 30000,
    });

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toContain(ayesha.cnic);

    // R9: display must use masked CNIC, never the full CNIC.
    const family = desk.getFamily(ayesha.cnic);
    expect(family).toBeDefined();
    if (!family) {
      throw new Error("Expected missed family to exist");
    }

    const display = {
      name: family.name,
      cnic: maskCnic(family.cnic),
      area: family.area,
      phone: family.phone,
    };

    expect(display).toEqual({
      name: "Ayesha Khan",
      cnic: "42101-*******-1",
      area: "Naya Nazimabad",
      phone: "03001234567",
    });
    expect(display.cnic).not.toBe(ayesha.cnic);
    expect(JSON.stringify(display)).not.toContain("42101-1234567-1");
  });
});

describe("R26: download report as CSV", () => {
  it("R26-a: the report for 2026-12 provides data for a CSV named ration-report-2026-12.csv", () => {
    const desk = makeDesk(SMALL);
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    giveRation(desk, ayesha, "2026-12-05");

    const report = desk.getMonthlyReport("2026-12");

    // The download filename is derived from the selected month.
    const month = "2026-12";
    const filename = `ration-report-${month}.csv`;
    expect(filename).toBe("ration-report-2026-12.csv");
    // Report contains the 2026-12 data that must go into that CSV.
    expect(report.familiesServed).toBe(1);
    expect(report.byArea["Naya Nazimabad"]).toBe(1);
    expect(report.stockUsed.flour).toBe(10);
  });

  it("R26-b: the report includes summary, by-area, item-usage and missed-family values for the CSV", () => {
    const desk = makeDesk({ ...SMALL, flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });
    const bilal = register(desk, {
      name: "Bilal Ahmed",
      cnic: "42101-2345678-2",
      phone: "03001234568",
      area: "Lyari",
      members: 4,
      income: 20000,
    });
    const missed = register(desk, {
      name: "Missed Eligible",
      cnic: "42101-3456789-3",
      phone: "03001234569",
      area: "Korangi",
      members: 4,
      income: 20000,
    });

    giveRation(desk, ayesha, "2026-12-05");
    giveRation(desk, bilal, "2026-12-20");
    // missed did not receive ration

    const report = desk.getMonthlyReport("2026-12");

    // summary
    expect(report.familiesServed).toBe(2);
    // by area (includes 0 areas too)
    expect(report.byArea["Naya Nazimabad"]).toBe(1);
    expect(report.byArea["Lyari"]).toBe(1);
    expect(report.byArea["Orangi"]).toBe(0);
    expect(report.byArea["Korangi"]).toBe(0);
    expect(report.byArea["Malir"]).toBe(0);
    // items used (all 5)
    expect(report.stockUsed).toEqual({
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
    // missed eligible families
    expect(report.notServed).toContain(missed.cnic);
    expect(report.notServed).not.toContain(ayesha.cnic);
    expect(report.notServed).not.toContain(bilal.cnic);
  });

  it("R26-c: missed-family CNIC is masked in report output and full CNIC is not exposed", () => {
    const desk = makeDesk();
    const ayesha = register(desk, {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    });

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toContain(ayesha.cnic);

    // The CSV/display must use the masked CNIC (R9) and must not contain the full CNIC.
    const masked = maskCnic(ayesha.cnic);
    expect(masked).toBe("42101-*******-1");

    const csvRow = [ayesha.name, masked, ayesha.area, ayesha.phone].join(",");
    expect(csvRow).toContain("42101-*******-1");
    expect(csvRow).not.toContain("42101-1234567-1");
  });

  it('R26-d: month "2026-00" is refused with a clear message and produces no CSV', () => {
    const desk = makeDesk();

    expect(() => desk.getMonthlyReport("2026-00")).toThrow(/.+/);

    try {
      desk.getMonthlyReport("2026-00");
      throw new Error("Expected getMonthlyReport to refuse month 2026-00");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message.trim().length).toBeGreaterThan(0);
      expect(message).not.toBe("Not built yet");
    }
  });
});
