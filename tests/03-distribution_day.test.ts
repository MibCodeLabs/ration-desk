import { describe, expect, it } from "vitest";
import { createRationDesk, ITEMS } from "@/lib/ration-desk";
import type { FamilyInput, Item } from "@/lib/ration-desk";

/**
 * One test per acceptance criterion in specs/03-distribution_day/spec.md:
 * R16-a–g, R17-a–e, R18-a–o, R19-a–p, R20-a–e, R21-a–f, carried R13-a–f,
 * R14-g, R15-c–f and E3-a.
 *
 * Tests are named "<criterion>: <what is checked>". Every test starts from a
 * fresh desk and uses made-up CNICs, names, phones and numbers only.
 */

type Desk = ReturnType<typeof createRationDesk>;
type Package = Record<Item, number>;
type DistributeResult = ReturnType<Desk["distribute"]>;

type SavedDistribution = {
  slip: string;
  cnic?: string;
  name?: string;
  area?: string;
  members?: number;
  date?: string;
  package?: Package;
};

type SavedDesk = {
  stock: Package;
  distributions?: SavedDistribution[];
};

const EMPTY_STOCK: Package = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
const SMALL: Package = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };
const LARGE: Package = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

const REVIEW = "Family is under review; no ration yet";
const NOT_ELIGIBLE = "Family is not eligible for ration";
const NO_FAMILY = "No family is registered with this CNIC";
const ALREADY_THIS_MONTH = "This family already received ration this month";
const SHORT_STOCK = "Not enough stock for this family's package";
const SHORT_STOCK_DETAIL = /Not enough stock for this family's package/;
const BAD_DATE = "Date must be a real date in YYYY-MM-DD form";

let sequence = 0;

/** A fully valid family with made-up values; each call gets a unique CNIC and phone. */
function makeFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  sequence += 1;
  return {
    name: "Ali Raza",
    cnic: `42101-${String(1000000 + sequence).padStart(7, "0")}-1`,
    phone: `0${3000000000 + sequence}`,
    area: "Orangi",
    members: 4,
    income: 20000,
    ...overrides,
  };
}

function makeDesk(stock: Partial<Package> = {}): Desk {
  return createRationDesk({ stock: { ...EMPTY_STOCK, ...stock } });
}

function registerInput(desk: Desk, input: FamilyInput): FamilyInput {
  const result = desk.registerFamily(input);
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Could not register the test family: ${result.error}`);
  }
  return input;
}

function register(desk: Desk, overrides: Partial<FamilyInput> = {}): FamilyInput {
  return registerInput(desk, makeFamily(overrides));
}

function expectDistributed(result: DistributeResult) {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected an accepted ration, got: ${result.error}`);
  }
  return result;
}

function expectRefused(result: DistributeResult): string {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error(`Expected a refusal, got slip ${result.slip}`);
  }
  expect(result.error.trim().length).toBeGreaterThan(0);
  return result.error;
}

/** The five stock amounts after a ration. */
function expectStock(desk: Desk, expected: Package) {
  expect(desk.getStock()).toEqual(expected);
}

function saveSnapshot(desk: Desk): unknown {
  return desk.getData();
}

function expectNothingChanged(desk: Desk, before: unknown) {
  expect(desk.getData()).toEqual(before);
}

describe("R16: only an eligible family gets ration", () => {
  it("R16-a: an eligible family is accepted with the Small package and stock reaches 0", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, {
      cnic: "42101-1234567-1",
      members: 4,
      income: 20000,
      area: "Orangi",
    });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
    expectStock(desk, EMPTY_STOCK);
  });

  it("R16-b: a review family is refused before the stock check", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const family = register(desk, {
      cnic: "42101-1234567-1",
      members: 4,
      income: 48000,
    });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(REVIEW);
    expectNothingChanged(desk, before);
  });

  it("R16-c: a not-eligible family is refused before the stock check", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const family = register(desk, {
      cnic: "42101-1234567-1",
      members: 4,
      income: 48001,
    });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(NOT_ELIGIBLE);
    expectNothingChanged(desk, before);
  });

  it("R16-d: income 8000 for 1 member is eligible and accepted", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 8000 });

    expect(desk.getFamily(family.cnic)?.status).toBe("eligible");

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
  });

  it("R16-e: income 8001 for 1 member is review and refused", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 8001 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(REVIEW);
    expectNothingChanged(desk, before);
  });

  it("R16-f: income 12000 for 1 member is review at the upper limit and refused", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 12000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(REVIEW);
    expectNothingChanged(desk, before);
  });

  it("R16-g: income 12001 for 1 member is not eligible just above the limit", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 12001 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(NOT_ELIGIBLE);
    expectNothingChanged(desk, before);
  });
});

describe("R17: a CNIC must be registered at this desk", () => {
  it("R17-a: an unregistered CNIC is refused before the stock check", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute("42101-7654321-2", "2026-12-14"));

    expect(error).toBe(NO_FAMILY);
    expectNothingChanged(desk, before);
  });

  it("R17-b: a registered eligible CNIC is accepted", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, {
      cnic: "42101-1234567-1",
      members: 4,
      income: 20000,
    });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
    expectStock(desk, EMPTY_STOCK);
  });

  it("R17-c: a family registered only on another desk is unregistered here", () => {
    const otherDesk = makeDesk(SMALL);
    const family = register(otherDesk, {
      cnic: "42101-1234567-1",
      members: 4,
      income: 20000,
    });
    const desk = makeDesk(EMPTY_STOCK);
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toBe(NO_FAMILY);
    expectNothingChanged(desk, before);
  });

  it("R17-d: the unregistered refusal message contains no CNIC", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const cnic = "42101-7654321-2";

    const error = expectRefused(desk.distribute(cnic, "2026-12-14"));

    expect(error).toBe(NO_FAMILY);
    expect(error).not.toContain(cnic);
    expect(error).not.toContain("4210176543212");
    expect(error).not.toMatch(/\d{5}-\d{7}-\d/);
  });

  it("R17-e: a malformed CNIC that matches no saved family is refused as unregistered", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute("42101-1234567", "2026-12-14"));

    expect(error).toBe(NO_FAMILY);
    expectNothingChanged(desk, before);
  });
});

describe("R18: once per family per calendar month", () => {
  it("R18-a: the first ration in December gets slip \"1\"", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-01"));

    expect(result.slip).toBe("1");
  });

  it("R18-b: a second ration in the same month is refused before the stock check", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-01"));
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-02"));

    expect(error).toBe(ALREADY_THIS_MONTH);
    expectNothingChanged(desk, before);
  });

  it("R18-c: December and January rations are both accepted with slips \"1\" and \"2\"", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    const december = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));
    const january = expectDistributed(desk.distribute(family.cnic, "2027-01-01"));

    expect(december.slip).toBe("1");
    expect(january.slip).toBe("2");
  });

  it("R18-d: 1 December and 31 December are the same month", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-01"));
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-31"));

    expect(error).toBe(ALREADY_THIS_MONTH);
    expectNothingChanged(desk, before);
  });

  it("R18-e: 31 December and 1 January are different months", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    const december = expectDistributed(desk.distribute(family.cnic, "2026-12-31"));
    const january = expectDistributed(desk.distribute(family.cnic, "2027-01-01"));

    expect(december.slip).toBe("1");
    expect(january.slip).toBe("2");
  });

  it("R18-f: two eligible families may collect on the same day", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    const firstResult = expectDistributed(desk.distribute(first.cnic, "2026-12-14"));
    const secondResult = expectDistributed(desk.distribute(second.cnic, "2026-12-14"));

    expect(firstResult.slip).toBe("1");
    expect(secondResult.slip).toBe("2");
  });

  it("R18-g: December 2026 and December 2027 are different months", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    const first = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));
    const second = expectDistributed(desk.distribute(family.cnic, "2027-12-14"));

    expect(first.slip).toBe("1");
    expect(second.slip).toBe("2");
  });

  it("R18-h: a correction does not reset the month", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, {
      members: 4,
      income: 20000,
      area: "Orangi",
      name: "Ali Raza",
    });

    expectDistributed(desk.distribute(family.cnic, "2026-12-01"));

    const corrected = desk.correctFamily(family.cnic, {
      ...family,
      name: "Sara Khan",
      area: "Lyari",
      members: 6,
      income: 30000,
    });
    expect(corrected.ok).toBe(true);

    const before = saveSnapshot(desk);
    const error = expectRefused(desk.distribute(family.cnic, "2026-12-20"));

    expect(error).toBe(ALREADY_THIS_MONTH);
    expectNothingChanged(desk, before);
  });


  it("R18-i: a review refusal does not use up the month", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 8001 });

    const refusal = expectRefused(desk.distribute(family.cnic, "2026-12-03"));
    expect(refusal).toBe(REVIEW);

    const corrected = desk.correctFamily(family.cnic, {
      ...family,
      income: 8000,
    });
    expect(corrected.ok).toBe(true);

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-04"));

    expect(result.slip).toBe("1");
  });

  it("R18-j: the monthly limit is per desk", () => {
    const family = makeFamily({ members: 4, income: 20000 });
    const deskA = makeDesk(SMALL);
    const deskB = makeDesk(SMALL);
    registerInput(deskA, family);
    registerInput(deskB, family);

    const resultA = expectDistributed(deskA.distribute(family.cnic, "2026-12-14"));
    const resultB = expectDistributed(deskB.distribute(family.cnic, "2026-12-14"));

    expect(resultA.slip).toBe("1");
    expect(resultB.slip).toBe("1");
  });

  it("R18-k: 30 February is refused as an invalid date", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-02-30"));

    expect(error).toBe(BAD_DATE);
    expectNothingChanged(desk, before);
  });

  it("R18-l: an empty date is refused", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, ""));

    expect(error).toBe(BAD_DATE);
    expectNothingChanged(desk, before);
  });

  it("R18-m: 29 February 2028 is a real leap day and is accepted", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2028-02-29"));

    expect(result.slip).toBe("1");
  });

  it("R18-n: the date is checked before the CNIC", () => {
    const desk = makeDesk(EMPTY_STOCK);

    const error = expectRefused(desk.distribute("42101-7654321-2", "2026-02-30"));

    expect(error).toBe(BAD_DATE);
    expect(error).not.toBe(NO_FAMILY);
  });

  it("R18-o: a short-stock refusal does not use up the month", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 });
    const family = register(desk, { members: 4, income: 20000 });

    const refusal = expectRefused(desk.distribute(family.cnic, "2026-12-05"));
    expect(refusal).toContain(SHORT_STOCK);

    const added = desk.addStock("flour", 1);
    expect(added.ok).toBe(true);

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-06"));

    expect(result.slip).toBe("1");
  });
});

describe("R19: the package must be fully in stock", () => {
  it("R19-a: a 4-member family with exactly Small stock is accepted and stock reaches 0", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
    expectStock(desk, EMPTY_STOCK);
  });

  it("R19-b: flour one below Small refuses the whole ration", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 });
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-c: flour one above Small is accepted and leaves flour 1", () => {
    const desk = makeDesk({ ...SMALL, flour: 11 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, flour: 1 });
  });

  it("R19-d: rice one below Small refuses the whole ration", () => {
    const desk = makeDesk({ ...SMALL, rice: 4 });
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-e: rice one above Small is accepted and leaves rice 1", () => {
    const desk = makeDesk({ ...SMALL, rice: 6 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, rice: 1 });
  });

  it("R19-f: sugar one below Small refuses the whole ration", () => {
    const desk = makeDesk({ ...SMALL, sugar: 1 });
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-g: sugar one above Small is accepted and leaves sugar 1", () => {
    const desk = makeDesk({ ...SMALL, sugar: 3 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, sugar: 1 });
  });

  it("R19-h: oil one below Small refuses the whole ration", () => {
    const desk = makeDesk({ ...SMALL, oil: 1 });
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-i: oil one above Small is accepted and leaves oil 1", () => {
    const desk = makeDesk({ ...SMALL, oil: 3 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, oil: 1 });
  });

  it("R19-j: daal one below Small refuses the whole ration", () => {
    const desk = makeDesk({ ...SMALL, daal: 1 });
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-k: daal one above Small is accepted and leaves daal 1", () => {
    const desk = makeDesk({ ...SMALL, daal: 3 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, daal: 1 });
  });

  it("R19-l: a 5-member family with exactly Large stock is accepted and stock reaches 0", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 5, income: 40000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(LARGE);
    expectStock(desk, EMPTY_STOCK);
  });

  it("R19-m: daal one below Large refuses the whole ration", () => {
    const desk = makeDesk({ ...LARGE, daal: 3 });
    const family = register(desk, { members: 5, income: 40000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });

  it("R19-n: daal one above Large is accepted and leaves daal 1", () => {
    const desk = makeDesk({ ...LARGE, daal: 5 });
    const family = register(desk, { members: 5, income: 40000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, daal: 1 });
  });

  it("R19-o: a 4-member family is checked against Small, not Large", () => {
    const desk = makeDesk({ flour: 19, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
    expectStock(desk, { flour: 9, rice: 5, sugar: 2, oil: 2, daal: 2 });
  });

  it("R19-p: all stock at 0 refuses the ration", () => {
    const desk = makeDesk(EMPTY_STOCK);
    const family = register(desk, { members: 4, income: 20000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectNothingChanged(desk, before);
  });
});

describe("R20: a successful ration subtracts exactly one package", () => {
  it("R20-a: a Small ration subtracts the Small amounts", () => {
    const desk = makeDesk({ flour: 15, rice: 10, sugar: 5, oil: 5, daal: 5 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { flour: 5, rice: 5, sugar: 3, oil: 3, daal: 3 });
  });

  it("R20-b: a Large ration subtracts the Large amounts", () => {
    const desk = makeDesk({ flour: 25, rice: 15, sugar: 6, oil: 6, daal: 6 });
    const family = register(desk, { members: 5, income: 40000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { flour: 5, rice: 5, sugar: 2, oil: 2, daal: 2 });
  });

  it("R20-c: two Small rations subtract two packages and leave every item at 0", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(first.cnic, "2026-12-14"));
    expectDistributed(desk.distribute(second.cnic, "2026-12-14"));

    expectStock(desk, EMPTY_STOCK);
  });

  it("R20-d: a refused Large ration deducts nothing", () => {
    const stock = { flour: 0, rice: 10, sugar: 4, oil: 4, daal: 4 };
    const desk = makeDesk(stock);
    const family = register(desk, { members: 5, income: 40000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expectStock(desk, stock);
    expectNothingChanged(desk, before);
  });

  it("R20-e: a Small ration subtracts exactly one package, not more", () => {
    const desk = makeDesk({ flour: 21, rice: 11, sugar: 5, oil: 5, daal: 5 });
    const family = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { flour: 11, rice: 6, sugar: 3, oil: 3, daal: 3 });
  });
});

describe("R21: slip numbers", () => {
  it("R21-a: the first ration on a fresh desk gets slip \"1\"", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.slip).toBe("1");
  });

  it("R21-b: the second ration on the desk gets slip \"2\"", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    const firstResult = expectDistributed(desk.distribute(first.cnic, "2026-12-14"));
    const secondResult = expectDistributed(desk.distribute(second.cnic, "2026-12-14"));

    expect(firstResult.slip).toBe("1");
    expect(secondResult.slip).toBe("2");
  });

  it("R21-c: a refusal does not use a slip number", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(first.cnic, "2026-12-14"));

    const refusal = desk.distribute("42101-7654321-2", "2026-12-14");
    expect(refusal.ok).toBe(false);
    expect(refusal).not.toHaveProperty("slip");

    const secondResult = expectDistributed(desk.distribute(second.cnic, "2026-12-14"));

    expect(secondResult.slip).toBe("2");
  });

  it("R21-d: two desks each start their own slip sequence at \"1\"", () => {
    const family = makeFamily({ members: 4, income: 20000 });
    const deskA = makeDesk(SMALL);
    const deskB = makeDesk(SMALL);
    registerInput(deskA, family);
    registerInput(deskB, family);

    const resultA = expectDistributed(deskA.distribute(family.cnic, "2026-12-14"));
    const resultB = expectDistributed(deskB.distribute(family.cnic, "2026-12-14"));

    expect(resultA.slip).toBe("1");
    expect(resultB.slip).toBe("1");
  });

  it("R21-e: slips do not reset each month", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const family = register(desk, { members: 4, income: 20000 });

    const december = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));
    const january = expectDistributed(desk.distribute(family.cnic, "2027-01-01"));

    expect(december.slip).toBe("1");
    expect(january.slip).toBe("2");
  });

  it("R21-f: slip numbers survive saving and reopening the desk", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    const firstResult = expectDistributed(desk.distribute(first.cnic, "2026-12-14"));
    expect(firstResult.slip).toBe("1");

    const reopened = createRationDesk(desk.getData());
    const secondResult = expectDistributed(
      reopened.distribute(second.cnic, "2026-12-14"),
    );

    expect(secondResult.slip).toBe("2");
  });
});

describe("R13 carried into distribution: package by family size", () => {
  it("R13-a: a 1-member family gets the Small package and stock reaches 0", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 1, income: 8000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
    expectStock(desk, EMPTY_STOCK);
  });

  it("R13-b: a 4-member family gets the Small package at the upper edge", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(SMALL);
  });

  it("R13-c: a 5-member family gets the Large package at the lower edge", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 5, income: 40000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(LARGE);
  });

  it("R13-d: a 20-member family gets Large, not a larger package", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 20, income: 160000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(LARGE);
  });

  it("R13-e: a 4-member and a 5-member family on the same day get Small then Large", () => {
    const desk = makeDesk({ flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6 });
    const smallFamily = register(desk, { members: 4, income: 20000 });
    const largeFamily = register(desk, { members: 5, income: 40000 });

    const smallResult = expectDistributed(
      desk.distribute(smallFamily.cnic, "2026-12-14"),
    );
    const largeResult = expectDistributed(
      desk.distribute(largeFamily.cnic, "2026-12-14"),
    );

    expect(smallResult.package).toEqual(SMALL);
    expect(smallResult.slip).toBe("1");
    expect(largeResult.package).toEqual(LARGE);
    expect(largeResult.slip).toBe("2");
  });

  it("R13-f: a 6-member family gets the Large package", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 6, income: 48000 });

    const result = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(result.package).toEqual(LARGE);
  });
});

describe("R14 carried into distribution: the low warning never refuses", () => {
  it("R14-g: all five items are low, the warning is information only, and the ration is accepted", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 5, income: 40000 });

    expect(desk.getLowStockItems()).toEqual([...ITEMS]);

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(desk.getStock().flour).toBe(0);
  });
});

describe("R15 carried into distribution: stock never goes below 0", () => {
  it("R15-c: exact Large stock leaves flour 0, not a negative number", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 5, income: 40000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expect(desk.getStock().flour).toBe(0);
    expect(desk.getStock().flour).toBeGreaterThanOrEqual(0);
  });

  it("R15-d: flour 19 refuses the Large ration and leaves flour 19", () => {
    const desk = makeDesk({ ...LARGE, flour: 19 });
    const family = register(desk, { members: 5, income: 40000 });
    const before = saveSnapshot(desk);

    const error = expectRefused(desk.distribute(family.cnic, "2026-12-14"));

    expect(error).toContain(SHORT_STOCK);
    expect(desk.getStock().flour).toBe(19);
    expectNothingChanged(desk, before);
  });

  it("R15-e: exact Large stock leaves every item at exactly 0", () => {
    const desk = makeDesk(LARGE);
    const family = register(desk, { members: 5, income: 40000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, EMPTY_STOCK);
  });

  it("R15-f: flour 21 leaves flour 1 after a Large ration", () => {
    const desk = makeDesk({ ...LARGE, flour: 21 });
    const family = register(desk, { members: 5, income: 40000 });

    expectDistributed(desk.distribute(family.cnic, "2026-12-14"));

    expectStock(desk, { ...EMPTY_STOCK, flour: 1 });
  });
});

describe("E3 carried into distribution: a correction changes no ration already given", () => {
  it("E3-a: a correction after collection keeps the saved package, area, date and slip", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, {
      cnic: "42101-1234567-1",
      name: "Ali Raza",
      members: 4,
      income: 20000,
      area: "Orangi",
    });

    const ration = expectDistributed(desk.distribute(family.cnic, "2026-12-14"));
    expect(ration.slip).toBe("1");
    expect(ration.package).toEqual(SMALL);

    const corrected = desk.correctFamily(family.cnic, {
      ...family,
      name: "Sara Khan",
      area: "Lyari",
      members: 6,
      income: 30000,
    });
    expect(corrected.ok).toBe(true);

    const saved = desk.getData() as SavedDesk;

    expect(saved.stock).toEqual(EMPTY_STOCK);
    expect(saved.distributions).toHaveLength(1);
    expect(saved.distributions?.[0]).toMatchObject({
      slip: "1",
      area: "Orangi",
      date: "2026-12-14",
    });
    expect(saved.distributions?.[0]?.package).toEqual(SMALL);
  });
});

describe("saved-data protection carried into distribution", () => {
  it("R21-f: a stale saved slip counter does not reuse a saved slip after reopening", () => {
    const desk = makeDesk({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 });
    const first = register(desk, { members: 4, income: 20000 });
    const second = register(desk, { members: 4, income: 20000 });

    expectDistributed(desk.distribute(first.cnic, "2026-12-14"));

    const saved = desk.getData() as SavedDesk & { nextSlip?: number };
    saved.nextSlip = 1;
    const reopened = createRationDesk(saved);

    const result = expectDistributed(
      reopened.distribute(second.cnic, "2026-12-14"),
    );

    expect(result.slip).toBe("2");
  });

  it("R18-a: an unusable saved ration record does not block a first ration after reopening", () => {
    const desk = makeDesk(SMALL);
    const family = register(desk, { members: 4, income: 20000 });
    const saved = desk.getData() as SavedDesk & {
      families: unknown[];
      distributions?: SavedDistribution[];
    };

    saved.distributions = [
      {
        slip: "1",
        cnic: family.cnic,
        name: "Ali Raza",
        members: 4,
        area: "Orangi",
        date: "2026-12-99",
        package: SMALL,
      },
    ];

    const reopened = createRationDesk(saved);

    const result = expectDistributed(
      reopened.distribute(family.cnic, "2026-12-14"),
    );

    expect(result.slip).toBe("1");
    expect(result.package).toEqual(SMALL);
    expectStock(reopened, EMPTY_STOCK);
  });
});
