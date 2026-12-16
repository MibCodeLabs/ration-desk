import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic, type FamilyInput } from "@/lib/ration-desk";
import {
  resolveFamilyCnic,
  toSafeDeskData,
  toSafeDistributions,
  toSafeMonthlyReport,
} from "@/app/api/desk-view";
import { toFamilyView } from "@/app/families/family-view";
import { toCsv, toMissedFamilyRows } from "@/app/monthly-report/report-view";

const FAMILY: FamilyInput = {
  name: "Sample Family",
  cnic: "42101-1234567-1",
  phone: "03000000001",
  area: "Orangi",
  members: 4,
  income: 20000,
};

function addSmallPackageStock(desk: ReturnType<typeof createRationDesk>) {
  desk.addStock("flour", 10);
  desk.addStock("rice", 5);
  desk.addStock("sugar", 2);
  desk.addStock("oil", 2);
  desk.addStock("daal", 2);
}

describe("R77,R81 safe desk views", () => {
  it("R77-a,R81-a safe desk families expose masked CNIC and opaque reference only", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY).ok).toBe(true);

    const safe = toSafeDeskData(desk);
    const safeFamily = safe.families[0];

    expect(safeFamily).toMatchObject({
      name: FAMILY.name,
      maskedCnic: "42101-*******-1",
      familyRef: "f1",
    });
    expect(safeFamily).not.toHaveProperty("cnic");
    expect(JSON.stringify(safe)).not.toContain(FAMILY.cnic);
    expect(maskCnic(FAMILY.cnic)).toBe("42101-*******-1");

    const view = toFamilyView(safeFamily);
    expect(view).toMatchObject({
      maskedCnic: "42101-*******-1",
      familyRef: "f1",
    });
    expect(view).not.toHaveProperty("cnic");
  });

  it("R77-b safe distribution history exposes masked CNIC and keeps the saved package", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY).ok).toBe(true);
    addSmallPackageStock(desk);
    expect(desk.distribute(FAMILY.cnic, "2026-12-14").ok).toBe(true);

    const history = toSafeDistributions(desk);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      slip: "1",
      name: FAMILY.name,
      area: FAMILY.area,
      members: FAMILY.members,
      date: "2026-12-14",
      maskedCnic: "42101-*******-1",
      package: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
    expect(history[0]).not.toHaveProperty("cnic");
    expect(JSON.stringify(history)).not.toContain(FAMILY.cnic);
  });
});

describe("R78 safe correction references", () => {
  it("R78-a,R78-c resolves current, invalid, and direct family identifiers", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY).ok).toBe(true);

    expect(resolveFamilyCnic(desk, "f1")).toBe(FAMILY.cnic);
    expect(resolveFamilyCnic(desk, "f2")).toBeUndefined();
    expect(resolveFamilyCnic(desk, undefined, FAMILY.cnic)).toBe(FAMILY.cnic);

    const changedCnic = "42101-9999999-9";
    expect(desk.correctFamily(FAMILY.cnic, { ...FAMILY, cnic: changedCnic }).ok).toBe(true);
    expect(resolveFamilyCnic(desk, "f1")).toBe(changedCnic);
  });
});

describe("R79 safe report rows", () => {
  it("R79-a missed-family rows and CSV use masked CNICs from safe data", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY).ok).toBe(true);

    const safeReport = toSafeMonthlyReport(desk.getMonthlyReport("2026-12"));
    expect(safeReport.notServed).toEqual(["42101-*******-1"]);
    expect(JSON.stringify(safeReport)).not.toContain(FAMILY.cnic);

    const safeDesk = createRationDesk(toSafeDeskData(desk));
    const rows = toMissedFamilyRows(safeReport, safeDesk);
    expect(rows).toEqual([
      {
        name: FAMILY.name,
        cnic: "42101-*******-1",
        area: FAMILY.area,
        phone: FAMILY.phone,
      },
    ]);

    const csv = toCsv(safeReport, rows, "2026-12");
    expect(csv).not.toContain(FAMILY.cnic);
    expect(csv).toContain("42101-*******-1");
  });
});

describe("R80 preserved pure contract", () => {
  it("R80-a the pure desk keeps full CNIC internally for business rules", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(FAMILY).ok).toBe(true);

    const saved = desk.getData() as { families: Array<{ cnic: string }> };
    expect(saved.families[0].cnic).toBe(FAMILY.cnic);
    expect(desk.getFamily(FAMILY.cnic)).toMatchObject({ cnic: FAMILY.cnic });
  });
});
