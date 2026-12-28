import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "@/lib/ration-desk";
import {
  canAddArea,
  canAddStock,
  canCorrectFamily,
  canDistribute,
  canDownloadReport,
  canManageUsers,
  canPrintSlip,
  canRegisterFamily,
  canRemoveArea,
  canRenameArea,
  canViewReport,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";

const ELIGIBLE_FAMILY = {
  name: "Ali Raza",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 20000,
};

describe("Feature 7: Login and roles", () => {
  it("R62-R66 role helpers: volunteer/supervisor/admin permissions", () => {
    expect(canRegisterFamily("volunteer")).toBe(true);
    expect(canAddArea("volunteer")).toBe(true);
    expect(canAddStock("volunteer")).toBe(true);
    expect(canDistribute("volunteer")).toBe(true);
    expect(canPrintSlip("volunteer")).toBe(true);
    expect(canCorrectFamily("volunteer")).toBe(false);
    expect(canRenameArea("volunteer")).toBe(false);
    expect(canRemoveArea("volunteer")).toBe(false);
    expect(canViewReport("volunteer")).toBe(false);
    expect(canDownloadReport("volunteer")).toBe(false);
    expect(canManageUsers("volunteer")).toBe(false);

    expect(canCorrectFamily("supervisor")).toBe(true);
    expect(canRenameArea("supervisor")).toBe(true);
    expect(canRemoveArea("supervisor")).toBe(true);
    expect(canViewReport("supervisor")).toBe(true);
    expect(canDownloadReport("supervisor")).toBe(true);
    expect(canManageUsers("supervisor")).toBe(false);
    expect(canRegisterFamily("supervisor")).toBe(true);

    expect(canManageUsers("admin")).toBe(true);
    expect(canCorrectFamily("admin")).toBe(true);
    expect(canViewReport("admin")).toBe(true);
  });

  it("R50-d,R51 password helper hashes and verifies without plain-text equality", () => {
    const hash = hashPassword("secret-123");
    expect(hash).not.toBe("secret-123");
    expect(hash.includes("secret-123")).toBe(false);
    expect(verifyPassword("secret-123", hash)).toBe(true);
    expect(verifyPassword("wrong-pass", hash)).toBe(false);
  });

  it("R68-a,R69 removeArea removes an unused area", () => {
    const desk = createRationDesk();
    desk.addArea("Baldia");
    const result = desk.removeArea("Baldia");
    expect(result).toEqual({ ok: true });
    expect(desk.getAreas()).not.toContain("Baldia");
  });

  it("R68-b removeArea refuses when a family references the area and changes nothing", () => {
    const desk = createRationDesk();
    desk.registerFamily({ ...ELIGIBLE_FAMILY, area: "Orangi" });
    const result = desk.removeArea("Orangi");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/associated|used|family|distribution/i);
    expect(desk.getAreas()).toContain("Orangi");
  });

  it("R68-c removeArea refuses when a saved distribution references the area and changes nothing", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);
    desk.registerFamily({ ...ELIGIBLE_FAMILY, area: "Orangi" });
    const given = desk.distribute(ELIGIBLE_FAMILY.cnic, "2026-12-14");
    expect(given.ok).toBe(true);
    // remove family reference by renaming area usage? no; distribution still references Orangi
    desk.renameArea("Orangi", "Orangi Town");
    // now old name is gone, but Orangi Town is referenced by family+distribution
    const result = desk.removeArea("Orangi Town");
    expect(result.ok).toBe(false);
    expect(desk.getAreas()).toContain("Orangi Town");
  });

  it("R69-a removeArea refuses unknown area with clear message", () => {
    const desk = createRationDesk();
    const result = desk.removeArea("Unknown");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/not found|exist/i);
  });

  it("R71-R73 getDistributions returns saved snapshots (masked CNIC display ready) and is read-only", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);
    desk.registerFamily({ ...ELIGIBLE_FAMILY });

    const given = desk.distribute(ELIGIBLE_FAMILY.cnic, "2026-12-14");
    expect(given.ok).toBe(true);

    const before = desk.getData();
    const records = desk.getDistributions();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      slip: "1",
      date: "2026-12-14",
      name: "Ali Raza",
      area: "Orangi",
      members: 4,
    });
    expect(records[0].cnic).toBe(ELIGIBLE_FAMILY.cnic);
    expect(maskCnic(records[0].cnic)).toBe("42101-*******-1");
    expect(records[0].package).toEqual({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 });

    // R72-a/R71-b read-only snapshot: mutating returned record does not mutate desk
    records[0].area = "Changed";
    records[0].package.flour = 999;
    const records2 = desk.getDistributions();
    expect(records2[0].area).toBe("Orangi");
    expect(records2[0].package.flour).toBe(10);
    expect(desk.getData()).toEqual(before);
  });

  it("R71-b reprint source stays snapshot after family correction (E3)", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 10);
    desk.addStock("rice", 5);
    desk.addStock("sugar", 2);
    desk.addStock("oil", 2);
    desk.addStock("daal", 2);
    desk.registerFamily({ ...ELIGIBLE_FAMILY });
    desk.distribute(ELIGIBLE_FAMILY.cnic, "2026-12-14");

    desk.correctFamily(ELIGIBLE_FAMILY.cnic, {
      ...ELIGIBLE_FAMILY,
      name: "Sara Khan",
      area: "Lyari",
      members: 6,
      income: 30000,
    });

    const [slip] = desk.getDistributions();
    expect(slip.name).toBe("Ali Raza");
    expect(slip.area).toBe("Orangi");
    expect(slip.members).toBe(4);
    expect(slip.package.flour).toBe(10);
  });
});
