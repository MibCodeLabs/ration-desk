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

export type DistributionRecord = {
  slip: string;
  cnic: string;
  name: string;
  area: string;
  members: number;
  date: string;
  package: Record<Item, number>;
};

/**
 * A desk: the Feature 1 contract plus the methods for later features.
 *
 * Feature 1 owns registerFamily, getFamily, getFamilies, correctFamily,
 * getAreas and addArea. Feature 2 owns addStock, getStock and
 * getLowStockItems. Feature 3 owns distribute. Feature 4 owns
 * getMonthlyReport.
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
  renameArea(oldName: string, newName: string): Result;
  removeArea(name: string): Result;
  getAreas(): string[];
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getDistributions(): DistributionRecord[];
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

/** The status comes from income per person, using the exact quotient, never rounded. */
function statusFor(members: number, income: number): Status {
  const perPerson = income / members;

  if (perPerson <= 8000) {
    return "eligible";
  }
  if (perPerson <= 12000) {
    return "review";
  }
  return "not_eligible";
}

type DeskState = {
  areas: string[];
  families: Family[];
  /** Whole units per item. Always all five keys, never negative. */
  stock: Record<Item, number>;
  /** One snapshot per successful ration. Kept as given on the day (E3). */
  distributions: DistributionRecord[];
  /** Next slip number to assign on success. Whole number starting at 1. */
  nextSlip: number;
  /** Keys saved by later features, kept as they are so those features keep their data. */
  rest: Record<string, unknown>;
};

/** What a correction ignores when it looks for duplicates: the family's own values. */
type CheckOptions = { ownCnic?: string; ownPhone?: string };

/**
 * Every family rule in the order R10 requires: name, CNIC, phone, area, members,
 * income, duplicate CNIC, duplicate phone. The first failure is the message.
 */
function checkFamily(
  input: FamilyInput,
  state: DeskState,
  options: CheckOptions = {},
): { ok: true } | Fail {
  if (input.name.trim() === "") {
    return { ok: false, error: "Name is required" };
  }

  if (!/^\d{5}-\d{7}-\d$/.test(input.cnic)) {
    return {
      ok: false,
      error: "CNIC must be 5 digits, a dash, 7 digits, a dash and 1 digit",
    };
  }

  if (!/^03\d{9}$/.test(input.phone)) {
    return {
      ok: false,
      error: "Phone must be 11 digits and start with 03",
    };
  }

  const area = input.area.trim();
  if (!state.areas.includes(area)) {
    return { ok: false, error: "Area must be one of this desk's areas" };
  }

  if (!Number.isInteger(input.members) || input.members < 1 || input.members > 20) {
    return { ok: false, error: "Members must be a whole number from 1 to 20" };
  }

  if (!Number.isInteger(input.income) || input.income < 0) {
    return {
      ok: false,
      error: "Income must be a whole number of rupees, zero or more",
    };
  }

  const duplicateCnic = state.families.some(
    (family) => family.cnic === input.cnic && family.cnic !== options.ownCnic,
  );
  if (duplicateCnic) {
    return { ok: false, error: "This CNIC is already registered" };
  }

  const duplicatePhone = state.families.some(
    (family) => family.phone === input.phone && family.phone !== options.ownPhone,
  );
  if (duplicatePhone) {
    return { ok: false, error: "This phone number is already registered" };
  }

  return { ok: true };
}

/** Messages shared by the stock rules. */
const QUANTITY_ERROR = "Quantity must be a whole number above 0";
const ITEM_ERROR = "Item must be one of: flour, rice, sugar, oil, daal";

/** True only for the five exact names in R11, including case. */
function isItem(value: string): value is Item {
  return (ITEMS as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A fresh stock record in R11 order: all five items at 0. */
function zeroStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

/**
 * Reads saved stock without trusting it: a missing item is 0 and a value that
 * is not a non-negative whole number is 0. New input is validated by addStock.
 */
function readStock(value: unknown): Record<Item, number> {
  const stock = zeroStock();
  if (!isRecord(value)) {
    return stock;
  }

  for (const item of ITEMS) {
    const quantity = value[item];
    if (typeof quantity === "number" && Number.isInteger(quantity) && quantity >= 0) {
      stock[item] = quantity;
    }
  }

  return stock;
}

/** R13: the package handed out for a family size. Exported read-only for the screen. */
export const PACKAGES: Readonly<
  Record<"small" | "large", Readonly<Record<Item, number>>>
> = Object.freeze({
  small: Object.freeze({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }),
  large: Object.freeze({ flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }),
});

/** R14: an item is low at or below one Large package; one source, no second copy. */
const LOW_STOCK_AT = PACKAGES.large;

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function monthOf(date: string): string {
  return date.slice(0, 7);
}

const ITEM_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litre",
  daal: "kg",
};

function shortStockMessage(stock: Record<Item, number>, pkg: Record<Item, number>): string {
  const missing = ITEMS.flatMap((item) => {
    const shortBy = pkg[item] - stock[item];
    if (shortBy <= 0) return [];
    return [`${item} ${shortBy} ${ITEM_UNITS[item]}`];
  });
  if (missing.length === 0) return "Not enough stock for this family's package";
  return `Not enough stock for this family's package. Short: ${missing.join(", ")}.`;
}

/** Only a whole-number slip from 1 upward is usable, including after loading. */
function parseSlip(value: unknown): number | undefined {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return undefined;
  }
  const slip = Number(value);
  return Number.isSafeInteger(slip) && slip >= 1 ? slip : undefined;
}

/**
 * Reads saved rations without trusting them. Unusable records are ignored so a
 * damaged save cannot block the monthly check or reuse a slip (E3-a, R18, R21).
 */
function readDistributions(value: unknown): DistributionRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: DistributionRecord[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.slip !== "string") {
      continue;
    }
    const slip = entry.slip;
    if (parseSlip(slip) === undefined) {
      continue;
    }
    const cnic = typeof entry.cnic === "string" ? entry.cnic : undefined;
    if (!cnic || !/^\d{5}-\d{7}-\d$/.test(cnic)) {
      continue;
    }
    const name = typeof entry.name === "string" ? entry.name : undefined;
    if (!name || name.trim() === "") {
      continue;
    }
    const area = typeof entry.area === "string" ? entry.area : undefined;
    if (!area || area.trim() === "") {
      continue;
    }
    const members =
      typeof entry.members === "number" && Number.isSafeInteger(entry.members)
        ? entry.members
        : undefined;
    if (members === undefined || members < 1 || members > 20) {
      continue;
    }
    const date = typeof entry.date === "string" ? entry.date : undefined;
    if (!date || !isRealDate(date)) {
      continue;
    }
    const savedPackage = entry.package;
    if (!isRecord(savedPackage)) {
      continue;
    }
    const packageValues = ITEMS.map((item) => savedPackage[item]);
    if (
      !packageValues.every(
        (quantity) =>
          typeof quantity === "number" &&
          Number.isSafeInteger(quantity) &&
          quantity >= 0,
      )
    ) {
      continue;
    }
    const pkg = readStock(savedPackage);
    if (!ITEMS.some((item) => pkg[item] > 0)) {
      continue;
    }
    out.push({ slip, cnic, name, area, members, date, package: pkg });
  }
  return out;
}

function readNextSlip(value: unknown, distributions: DistributionRecord[]): number {
  const saved =
    typeof value === "number" && Number.isSafeInteger(value) && value >= 1
      ? value
      : 0;
  let max = 0;
  for (const record of distributions) {
    const n = parseSlip(record.slip);
    if (n !== undefined && n > max) {
      max = n;
    }
  }
  return Math.max(saved, max + 1);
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
  const stock = readStock(source.stock);
  const distributions = readDistributions(source.distributions);
  const nextSlip = readNextSlip(source.nextSlip, distributions);

  delete source.areas;
  delete source.families;
  delete source.stock;
  delete source.distributions;
  delete source.nextSlip;

  return { areas, families, stock, distributions, nextSlip, rest: source };
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const state = readDeskState(saved);

  function distribute(
    cnic: string,
    date: string,
  ): Result<{ slip: string; package: Record<Item, number> }> {
    // R18: date checked first
    if (!isRealDate(date)) {
      return { ok: false, error: "Date must be a real date in YYYY-MM-DD form" };
    }

    // R17: registered at this desk
    const family = state.families.find((savedFamily) => savedFamily.cnic === cnic);
    if (!family) {
      return { ok: false, error: "No family is registered with this CNIC" };
    }

    // R16: status check (before month/stock)
    if (family.status === "review") {
      return { ok: false, error: "Family is under review; no ration yet" };
    }
    if (family.status === "not_eligible") {
      return { ok: false, error: "Family is not eligible for ration" };
    }

    // R18: once per family per calendar month
    const month = monthOf(date);
    const already = state.distributions.some(
      (record) => record.cnic === cnic && monthOf(record.date) === month,
    );
    if (already) {
      return { ok: false, error: "This family already received ration this month" };
    }

    // R19: package by size, stock must be enough
    const pkg = family.members <= 4 ? { ...PACKAGES.small } : { ...PACKAGES.large };
    const short = ITEMS.some((item) => state.stock[item] < pkg[item]);
    if (short) {
      return { ok: false, error: shortStockMessage(state.stock, pkg) };
    }

    // R20/R21: subtract, assign slip, save snapshot
    for (const item of ITEMS) {
      state.stock[item] -= pkg[item];
    }
    const slip = String(state.nextSlip);
    state.nextSlip += 1;
    state.distributions.push({
      slip,
      cnic: family.cnic,
      name: family.name,
      area: family.area,
      members: family.members,
      date,
      package: { ...pkg },
    });

    return { ok: true, slip, package: { ...pkg } };
  }

  function registerFamily(input: FamilyInput): Result<{ status: Status }> {
    const check = checkFamily(input, state);
    if (!check.ok) {
      return check;
    }

    const family: Family = {
      name: input.name.trim(),
      cnic: input.cnic,
      phone: input.phone,
      area: input.area.trim(),
      members: input.members,
      income: input.income,
      status: statusFor(input.members, input.income),
    };

    state.families.push(family);

    return { ok: true, status: family.status };
  }

  function getFamily(cnic: string): Family | undefined {
    const family = state.families.find((saved) => saved.cnic === cnic);
    return family ? { ...family } : undefined;
  }

  function correctFamily(
    cnic: string,
    input: FamilyInput,
  ): Result<{ status: Status }> {
    const index = state.families.findIndex((family) => family.cnic === cnic);
    if (index === -1) {
      return { ok: false, error: "No family is registered with this CNIC" };
    }

    const check = checkFamily(input, state, {
      ownCnic: cnic,
      ownPhone: state.families[index].phone,
    });
    if (!check.ok) {
      return check;
    }

    const family: Family = {
      name: input.name.trim(),
      cnic: input.cnic,
      phone: input.phone,
      area: input.area.trim(),
      members: input.members,
      income: input.income,
      status: statusFor(input.members, input.income),
    };

    state.families[index] = family;

    return { ok: true, status: family.status };
  }

  function addArea(name: string): Result {
    const area = name.trim();

    if (area === "") {
      return { ok: false, error: "Area name is required" };
    }
    if (state.areas.includes(area)) {
      return { ok: false, error: "This area already exists" };
    }

    state.areas.push(area);

    return { ok: true };
  }

  function renameArea(oldName: string, newName: string): Result {
    const from = oldName.trim();
    const to = newName.trim();
    const index = state.areas.indexOf(from);
    if (index === -1) {
      return { ok: false, error: "Area not found" };
    }
    if (to === "") {
      return { ok: false, error: "Area name is required" };
    }
    if (to === from) {
      return { ok: true };
    }
    if (state.areas.includes(to)) {
      return { ok: false, error: "This area already exists" };
    }

    state.areas[index] = to;
    for (const family of state.families) {
      if (family.area === from) {
        family.area = to;
      }
    }
    for (const record of state.distributions) {
      if (record.area === from) {
        record.area = to;
      }
    }
    return { ok: true };
  }

  function removeArea(name: string): Result {
    const area = name.trim();
    const index = state.areas.indexOf(area);
    if (index === -1) {
      return { ok: false, error: "Area not found" };
    }
    const usedByFamily = state.families.some((family) => family.area === area);
    const usedByDistribution = state.distributions.some((record) => record.area === area);
    if (usedByFamily || usedByDistribution) {
      return { ok: false, error: "Area cannot be removed while families or distributions are associated with it" };
    }
    state.areas.splice(index, 1);
    return { ok: true };
  }

  function addStock(item: string, quantity: number): Result {
    if (!isItem(item)) {
      return { ok: false, error: ITEM_ERROR };
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return { ok: false, error: QUANTITY_ERROR };
    }

    state.stock[item] += quantity;

    return { ok: true };
  }

  function getLowStockItems(): Item[] {
    return ITEMS.filter((item) => state.stock[item] <= LOW_STOCK_AT[item]);
  }

  function isValidMonth(month: string): boolean {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return false;
    }
    const monthNumber = Number(month.slice(5, 7));
    return monthNumber >= 1 && monthNumber <= 12;
  }

  function getMonthlyReport(month: string): MonthlyReport {
    if (!isValidMonth(month)) {
      throw new Error("Month must be a real month in YYYY-MM form");
    }

    const monthRations = state.distributions.filter(
      (record) => monthOf(record.date) === month,
    );

    const served = new Set<string>();
    for (const record of monthRations) {
      served.add(record.cnic);
    }

    const byArea: Record<string, number> = {};
    for (const area of state.areas) {
      byArea[area] = 0;
    }
    const seenByArea = new Set<string>();
    for (const record of monthRations) {
      const key = record.cnic + "\0" + record.area;
      if (seenByArea.has(key)) {
        continue;
      }
      seenByArea.add(key);
      if (!(record.area in byArea)) {
        byArea[record.area] = 0;
      }
      byArea[record.area] += 1;
    }

    const stockUsed = zeroStock();
    for (const record of monthRations) {
      for (const item of ITEMS) {
        stockUsed[item] += record.package[item];
      }
    }

    const notServed: string[] = [];
    for (const family of state.families) {
      if (family.status === "eligible" && !served.has(family.cnic)) {
        notServed.push(family.cnic);
      }
    }

    return {
      familiesServed: served.size,
      byArea: byArea as Record<Area, number>,
      stockUsed,
      notServed,
    };
  }

  return {
    registerFamily,
    getFamily,
    getFamilies: () => state.families.map((family) => ({ ...family })),
    correctFamily,
    addArea,
    renameArea,
    removeArea,
    getAreas: () => [...state.areas],
    addStock,
    getStock: () => ({ ...state.stock }),
    getLowStockItems,
    distribute,
    getDistributions: () =>
      state.distributions.map((record) => ({
        ...record,
        package: { ...record.package },
      })),
    getMonthlyReport,
    getData: () => ({
      ...state.rest,
      areas: [...state.areas],
      families: state.families.map((family) => ({ ...family })),
      stock: { ...state.stock },
      distributions: state.distributions.map((record) => ({
        ...record,
        package: { ...record.package },
      })),
      nextSlip: state.nextSlip,
    }),
  };
}
