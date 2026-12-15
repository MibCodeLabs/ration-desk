import { describe, expect, it } from "vitest";
import { createRationDesk } from "@/lib/ration-desk";
import type { FamilyInput } from "@/lib/ration-desk";

function makeFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  return {
    name: "Ali Raza",
    cnic: "42101-1234567-1",
    phone: "03001234567",
    area: "Orangi",
    members: 4,
    income: 20000,
    ...overrides,
  };
}

describe("R34: rename an area and keep references consistent (A1)", () => {
  it("R34-a: renameArea updates the desk areas list", () => {
    const desk = createRationDesk();

    const result = (desk as unknown as { renameArea: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea("Orangi", "Orangi Town");

    expect(result.ok).toBe(true);
    expect(desk.getAreas()).toContain("Orangi Town");
    expect(desk.getAreas()).not.toContain("Orangi");
  });

  it("R34-b: renameArea updates family and saved distribution area references", () => {
    const desk = createRationDesk({
      stock: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
    const family = makeFamily({ area: "Orangi" });
    expect(desk.registerFamily(family).ok).toBe(true);
    expect(desk.distribute(family.cnic, "2026-12-14").ok).toBe(true);

    const result = (desk as unknown as { renameArea: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea("Orangi", "Orangi Town");

    expect(result.ok).toBe(true);
    expect(desk.getFamily(family.cnic)?.area).toBe("Orangi Town");
    const data = desk.getData() as { distributions: Array<{ area: string }> };
    expect(data.distributions[0].area).toBe("Orangi Town");
  });

  it("R34-c: renameArea rejects empty or duplicate target and changes nothing", () => {
    const desk = createRationDesk();
    const before = desk.getAreas();

    const empty = (desk as unknown as { renameArea: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea("Korangi", "   ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect((empty.error ?? "").trim().length).toBeGreaterThan(0);
    expect(desk.getAreas()).toEqual(before);

    const duplicate = (desk as unknown as { renameArea: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea("Korangi", "Lyari");
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect((duplicate.error ?? "").trim().length).toBeGreaterThan(0);
    expect(desk.getAreas()).toEqual(before);
  });

  it("R34-d: renameArea same trimmed name is a no-op", () => {
    const desk = createRationDesk();
    const before = desk.getAreas();

    const result = (desk as unknown as { renameArea: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea("Lyari", "  Lyari  ");

    expect(result.ok).toBe(true);
    expect(desk.getAreas()).toEqual(before);
  });
});

describe("R36: short-stock refusal lists all short items and units", () => {
  it("R36-a: refusal includes item short by amount and unit", () => {
    const desk = createRationDesk({
      stock: { flour: 8, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
    const family = makeFamily({ members: 4, income: 20000 });
    expect(desk.registerFamily(family).ok).toBe(true);
    const before = desk.getStock();

    const result = desk.distribute(family.cnic, "2026-12-14");

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected refusal");
    expect(result.error).toContain("Not enough stock for this family's package");
    expect(result.error).toMatch(/flour/i);
    expect(result.error).toMatch(/2\s*kg/i);
    expect(desk.getStock()).toEqual(before);
  });

  it("R36-b: refusal lists every short item with amount and unit", () => {
    const desk = createRationDesk({
      stock: { flour: 8, rice: 4, sugar: 2, oil: 1, daal: 2 },
    });
    const family = makeFamily({ members: 4, income: 20000 });
    expect(desk.registerFamily(family).ok).toBe(true);
    const before = desk.getStock();
    const dataBefore = desk.getData();

    const result = desk.distribute(family.cnic, "2026-12-14");

    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected refusal");
    expect(result.error).toContain("Not enough stock for this family's package");
    expect(result.error).toMatch(/flour\D*2\D*kg/i);
    expect(result.error).toMatch(/rice\D*1\D*kg/i);
    expect(result.error).toMatch(/oil\D*1\D*litre/i);
    expect(desk.getStock()).toEqual(before);
    expect(desk.getData()).toEqual(dataBefore);
  });
});
