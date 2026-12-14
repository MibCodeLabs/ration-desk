import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "@/lib/ration-desk";
import type { FamilyInput } from "@/lib/ration-desk";
import { reportFilename, toCsv, toMissedFamilyRows } from "@/app/monthly-report/report-view";

function makeFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Ali Raza",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Naya Nazimabad",
    members: 4,
    income: 20000,
    ...overrides,
  };
}

describe("R25: eligible families who did not get ration in that month (display)", () => {
  it("R25-e: the missed entry shows name, masked CNIC, area and phone with no full CNIC", () => {
    const desk = createRationDesk();
    const ayesha = makeFamily({
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 5,
      income: 30000,
    });
    const result = desk.registerFamily(ayesha);
    expect(result.ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");
    const rows = toMissedFamilyRows(report, desk);

    expect(rows).toEqual([
      {
        name: "Ayesha Khan",
        cnic: "42101-*******-1",
        area: "Naya Nazimabad",
        phone: "03001234567",
      },
    ]);
    expect(rows[0].cnic).toBe(maskCnic(ayesha.cnic));
    expect(JSON.stringify(rows)).not.toContain("42101-1234567-1");
  });
});


function makeDeskWithDecemberData() {
  const desk = createRationDesk({
    stock: { flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6 },
  });
  const ayesha: FamilyInput = {
    name: "Ayesha Khan",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Naya Nazimabad",
    members: 4,
    income: 20000,
  };
  const bilal: FamilyInput = {
    name: "Bilal Ahmed",
    cnic: "42101-2345678-2",
    phone: "03001234568",
    area: "Lyari",
    members: 4,
    income: 20000,
  };
  const missed: FamilyInput = {
    name: "Missed Eligible",
    cnic: "42101-3456789-3",
    phone: "03001234569",
    area: "Korangi",
    members: 4,
    income: 20000,
  };
  expect(desk.registerFamily(ayesha).ok).toBe(true);
  expect(desk.registerFamily(bilal).ok).toBe(true);
  expect(desk.registerFamily(missed).ok).toBe(true);
  expect(desk.distribute(ayesha.cnic, "2026-12-05").ok).toBe(true);
  expect(desk.distribute(bilal.cnic, "2026-12-20").ok).toBe(true);
  return { desk, ayesha, bilal, missed };
}

describe("R26: download report as CSV (helpers)", () => {
  it("R26-a: the CSV is named ration-report-2026-12.csv and holds that month's report", () => {
    const { desk } = makeDeskWithDecemberData();
    const report = desk.getMonthlyReport("2026-12");
    const rows = toMissedFamilyRows(report, desk);

    expect(reportFilename("2026-12")).toBe("ration-report-2026-12.csv");

    const csv = toCsv(report, rows, "2026-12");
    expect(csv).toContain("2026-12");
    expect(csv).toContain("2");
  });

  it("R26-b: the CSV includes summary, by-area, item-usage and missed-family values", () => {
    const { desk } = makeDeskWithDecemberData();
    const report = desk.getMonthlyReport("2026-12");
    const rows = toMissedFamilyRows(report, desk);
    const csv = toCsv(report, rows, "2026-12");

    // summary
    expect(csv).toContain("2026-12");
    expect(csv).toMatch(/families served/i);
    expect(csv).toContain("2");

    // by area (includes 0 areas too)
    expect(csv).toContain("Naya Nazimabad");
    expect(csv).toContain("Lyari");
    expect(csv).toContain("Orangi");
    expect(csv).toContain("Korangi");
    expect(csv).toContain("Malir");

    // items used (all 5) with units
    expect(csv).toMatch(/flour/i);
    expect(csv).toMatch(/rice/i);
    expect(csv).toMatch(/sugar/i);
    expect(csv).toMatch(/oil/i);
    expect(csv).toMatch(/daal/i);
    expect(csv).toMatch(/kg/i);
    expect(csv).toMatch(/litre|liter/i);
    expect(csv).toContain("20");
    expect(csv).toContain("10");
    expect(csv).toContain("4");

    // missed eligible family
    expect(csv).toContain("Missed Eligible");
    expect(csv).toContain("03001234569");
  });

  it("R26-c: the CSV masks the missed CNIC and omits the full CNIC", () => {
    const desk = createRationDesk();
    const ayesha: FamilyInput = {
      name: "Ayesha Khan",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Naya Nazimabad",
      members: 4,
      income: 20000,
    };
    expect(desk.registerFamily(ayesha).ok).toBe(true);

    const report = desk.getMonthlyReport("2026-12");
    const rows = toMissedFamilyRows(report, desk);
    const csv = toCsv(report, rows, "2026-12");

    expect(csv).toContain("42101-*******-1");
    expect(csv).not.toContain("42101-1234567-1");
  });

  it('R26-d: month "2026-00" is refused with a clear message and produces no CSV', () => {
    const desk = createRationDesk();
    // invalid month must not produce a CSV
    expect(() => desk.getMonthlyReport("2026-00")).toThrow(/.+/);
    expect(() => toCsv({ familiesServed: 0, byArea: {} as never, stockUsed: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 }, notServed: [] }, [], "2026-00")).toThrow(/.+/);

    try {
      toCsv({ familiesServed: 0, byArea: {} as never, stockUsed: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 }, notServed: [] }, [], "2026-00");
      throw new Error("Expected CSV generation to refuse month 2026-00");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message.trim().length).toBeGreaterThan(0);
      expect(message).not.toBe("Not built yet");
    }
  });
});
