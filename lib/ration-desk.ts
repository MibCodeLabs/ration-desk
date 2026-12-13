/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

/**
 * A desk: the Feature 1 contract plus the methods for later features.
 *
 * Feature 1 owns registerFamily, getFamily, getFamilies, correctFamily,
 * getAreas and addArea. addStock, getStock, getLowStockItems, distribute and
 * getMonthlyReport belong to Features 2-4: until those features are built they
 * are explicit "Not built yet" stubs, so nothing pretends to work.
 *
 * Status values in code are "eligible", "review" and "not_eligible"; the
 * screens show "not eligible".
 */
export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  getFamilies(): Family[];
  correctFamily(cnic: string, input: FamilyInput): Result<{ status: Status }>;
  addArea(name: string): Result;
  getAreas(): string[];
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  const match = /^(\d{5})-\d{7}-(\d)$/.exec(cnic);
  if (match) {
    return `${match[1]}-*******-${match[2]}`;
  }
  // Only a valid CNIC is ever saved, so the shape above always matches there.
  // Anything else is hidden completely rather than shown.
  return "*******";
}

type DeskState = {
  areas: string[];
  families: Family[];
  /** Keys saved by later features, kept as they are so those features keep their data. */
  rest: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A copy of everything a desk keeps, so no two desks share an array. */
function readDeskState(saved: DeskData): DeskState {
  const source = isRecord(saved) ? { ...saved } : {};
  const areas = Array.isArray(source.areas)
    ? source.areas.filter((area): area is string => typeof area === "string")
    : [...AREAS];
  const families = Array.isArray(source.families)
    ? source.families
        .filter(isRecord)
        .map((family) => ({ ...family }) as unknown as Family)
    : [];

  delete source.areas;
  delete source.families;

  return { areas, families, rest: source };
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const state = readDeskState(saved);

  function notBuilt(): never {
    throw new Error("Not built yet");
  }

  return {
    registerFamily: notBuilt,
    getFamily: notBuilt,
    getFamilies: () => state.families.map((family) => ({ ...family })),
    correctFamily: notBuilt,
    addArea: notBuilt,
    getAreas: () => [...state.areas],
    addStock: notBuilt,
    getStock: notBuilt,
    getLowStockItems: notBuilt,
    distribute: notBuilt,
    getMonthlyReport: notBuilt,
    getData: () => ({
      ...state.rest,
      areas: [...state.areas],
      families: state.families.map((family) => ({ ...family })),
    }),
  };
}
