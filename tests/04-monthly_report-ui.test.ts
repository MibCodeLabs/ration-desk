import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "@/lib/ration-desk";
import type { FamilyInput } from "@/lib/ration-desk";
import { toMissedFamilyRows } from "@/app/monthly-report/report-view";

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
