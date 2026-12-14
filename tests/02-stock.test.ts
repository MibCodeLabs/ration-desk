import { describe, expect, it } from "vitest";
import { createRationDesk, AREAS, ITEMS } from "@/lib/ration-desk";
import { toStockRows } from "@/app/stock/stock-view";
import type { Item, Result } from "@/lib/ration-desk";

/**
 * One test per acceptance criterion in specs/02-stock/spec.md.
 *
 * R13-a–e, R14-g and R15-c–e are checked in Feature 3, as recorded in the
 * spec and plan, because they need distribution.
 *
 * Tests are named "<criterion>: <what is checked>" so the criterion covered by
 * a failure is clear. Every test uses a fresh desk and made-up numbers only.
 */

function makeDesk() {
  return createRationDesk();
}

function expectSuccess<T extends object>(result: Result<T>): { ok: true } & T {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected success, got: ${result.error}`);
  }
  return result;
}

function expectFailure(result: Result): string {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected the action to be refused");
  }
  expect(result.error.trim().length).toBeGreaterThan(0);
  return result.error;
}

function stockOf(desk: ReturnType<typeof createRationDesk>): Record<Item, number> {
  return desk.getStock();
}

function deskWithStock(
  stock: Partial<Record<Item, number>> = {},
): ReturnType<typeof createRationDesk> {
  return createRationDesk({
    stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0, ...stock },
  });
}

describe("R11: five items and per-desk stock", () => {
  it("R11-a: a fresh desk has exactly five items, all 0", () => {
    const desk = makeDesk();

    const stock = stockOf(desk);

    expect(Object.keys(stock)).toEqual([...ITEMS]);
    expect(stock).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  });

  it("R11-b: adding 10 flour leaves the other four items at 0", () => {
    const desk = makeDesk();

    expectSuccess(desk.addStock("flour", 10));

    expect(desk.getStock()).toEqual({
      flour: 10,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R11-c: two desks keep separate stock", () => {
    const deskA = createRationDesk({
      stock: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });
    const deskB = createRationDesk({ areas: [...AREAS], families: [] });

    expect(deskA.getStock().flour).toBe(10);
    expect(deskB.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R11-d: a saved desk reopens with the same five quantities", () => {
    const desk = createRationDesk({
      stock: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
    });

    const reopened = createRationDesk(desk.getData());

    expect(reopened.getStock()).toEqual({
      flour: 10,
      rice: 5,
      sugar: 2,
      oil: 2,
      daal: 2,
    });
  });
});

describe("R12: adding stock", () => {
  it("R12-a: 1 flour is accepted", () => {
    const desk = makeDesk();

    expectSuccess(desk.addStock("flour", 1));

    expect(desk.getStock().flour).toBe(1);
  });

  it("R12-b: 0 flour is refused and flour stays 0", () => {
    const desk = makeDesk();

    const error = expectFailure(desk.addStock("flour", 0));

    expect(error).toBe("Quantity must be a whole number above 0");
    expect(desk.getStock().flour).toBe(0);
  });

  it("R12-c: 2 flour is accepted", () => {
    const desk = makeDesk();

    expectSuccess(desk.addStock("flour", 2));

    expect(desk.getStock().flour).toBe(2);
  });

  it("R12-d: adding 5 to 10 flour gives 15", () => {
    const desk = makeDesk();
    expectSuccess(desk.addStock("flour", 10));

    expectSuccess(desk.addStock("flour", 5));

    expect(desk.getStock().flour).toBe(15);
  });

  it("R12-e: 2.5 flour is refused", () => {
    const desk = deskWithStock({ flour: 10 });

    const error = expectFailure(desk.addStock("flour", 2.5));

    expect(error).toBe("Quantity must be a whole number above 0");
    expect(desk.getStock().flour).toBe(10);
  });

  it("R12-f: -1 flour is refused", () => {
    const desk = deskWithStock({ flour: 10 });

    const error = expectFailure(desk.addStock("flour", -1));

    expect(error).toBe("Quantity must be a whole number above 0");
    expect(desk.getStock().flour).toBe(10);
  });

  it("R12-k: adding 2 sugar changes only sugar", () => {
    const desk = deskWithStock({ flour: 10, rice: 5, sugar: 3, oil: 2, daal: 2 });

    expectSuccess(desk.addStock("sugar", 2));

    expect(desk.getStock()).toEqual({
      flour: 10,
      rice: 5,
      sugar: 5,
      oil: 2,
      daal: 2,
    });
  });

  it("R12-g: 1000000 rice is accepted", () => {
    const desk = makeDesk();

    expectSuccess(desk.addStock("rice", 1000000));

    expect(desk.getStock().rice).toBe(1000000);
  });

  it("R12-h: ghee is refused with the item message", () => {
    const desk = makeDesk();

    const error = expectFailure(desk.addStock("ghee", 5));

    expect(error).toBe("Item must be one of: flour, rice, sugar, oil, daal");
    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R12-i: \"Flour\" is refused (exact names only)", () => {
    const desk = makeDesk();

    const error = expectFailure(desk.addStock("Flour", 5));

    expect(error).toBe("Item must be one of: flour, rice, sugar, oil, daal");
    expect(desk.getStock().flour).toBe(0);
  });

  it("R12-j: 0 ghee reports the item before the quantity", () => {
    const desk = makeDesk();

    const error = expectFailure(desk.addStock("ghee", 0));

    expect(error).toBe("Item must be one of: flour, rice, sugar, oil, daal");
  });
});

describe("R14: low-stock warning", () => {
  it("R14-a: at the threshold all five are low in R11 order", () => {
    const desk = deskWithStock({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });

    expect(desk.getLowStockItems()).toEqual([...ITEMS]);
  });

  it("R14-b: one above every threshold gives an empty list", () => {
    const desk = deskWithStock({ flour: 21, rice: 11, sugar: 5, oil: 5, daal: 5 });

    expect(desk.getLowStockItems()).toEqual([]);
  });

  it("R14-c: one below every threshold makes all five low", () => {
    const desk = deskWithStock({ flour: 19, rice: 9, sugar: 3, oil: 3, daal: 3 });

    expect(desk.getLowStockItems()).toEqual([...ITEMS]);
  });

  it("R14-d: a mixed desk lists low items in R11 order", () => {
    const desk = deskWithStock({ flour: 10, rice: 21, sugar: 4, oil: 5, daal: 0 });

    expect(desk.getLowStockItems()).toEqual(["flour", "sugar", "daal"]);
  });

  it("R14-e: a fresh desk lists all five as low", () => {
    const desk = makeDesk();

    expect(desk.getLowStockItems()).toEqual([...ITEMS]);
  });

  it("R14-f: adding stock at the threshold is accepted", () => {
    const desk = deskWithStock({ flour: 20 });

    expectSuccess(desk.addStock("flour", 1));

    expect(desk.getStock().flour).toBe(21);
    expect(desk.getLowStockItems()).not.toContain("flour");
  });
});

describe("R11 and R14: stock display rows", () => {
  it("R11/R14: five rows in order, with units and low flags", () => {
    const desk = deskWithStock({ flour: 20, rice: 21, sugar: 4, oil: 5, daal: 0 });

    const rows = toStockRows(desk.getStock(), desk.getLowStockItems());

    expect(rows.map((row) => row.item)).toEqual([...ITEMS]);
    expect(rows.map((row) => `${row.label} ${row.unit}`)).toEqual([
      "Flour kg",
      "Rice kg",
      "Sugar kg",
      "Oil litres",
      "Daal kg",
    ]);
    expect(rows.filter((row) => row.low).map((row) => row.item)).toEqual([
      "flour",
      "sugar",
      "daal",
    ]);
    expect(rows.find((row) => row.item === "flour")?.quantity).toBe(20);
    expect(rows.find((row) => row.item === "rice")?.low).toBe(false);
  });
});

describe("R15: stock never goes below 0", () => {
  it("R15-a: a refused addition leaves the quantity unchanged", () => {
    const desk = deskWithStock({ flour: 12 });

    expectFailure(desk.addStock("flour", 0));

    expect(desk.getStock()).toEqual({
      flour: 12,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R15-b: five refused additions keep every item at 0", () => {
    const desk = makeDesk();

    expectFailure(desk.addStock("flour", 0));
    expectFailure(desk.addStock("flour", -1));
    expectFailure(desk.addStock("flour", 2.5));
    expectFailure(desk.addStock("ghee", 5));
    expectFailure(desk.addStock("Flour", 5));

    expect(desk.getStock()).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });
});
