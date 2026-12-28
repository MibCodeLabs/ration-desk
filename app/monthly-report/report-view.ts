import { maskCnic } from "@/lib/ration-desk";
import type { SafeFamily } from "@/app/api/desk-view";
import type { Family, Item, MonthlyReport } from "@/lib/ration-desk";

export type MissedFamilyRow = {
  name: string;
  cnic: string;
  area: string;
  phone: string;
};

export type ReportRows = {
  summary: { month: string; familiesServed: number };
  byArea: { area: string; familiesServed: number }[];
  itemsUsed: { item: Item; quantityUsed: number; unit: "kg" | "litres" }[];
};

type ReportFamily = Family | SafeFamily;

type FamilyLookup = {
  getFamily?: (cnic: string) => Family | undefined;
  getFamilies?: () => ReportFamily[];
};

const ITEM_ORDER: Item[] = ["flour", "rice", "sugar", "oil", "daal"];

function unitFor(item: Item): "kg" | "litres" {
  return item === "oil" ? "litres" : "kg";
}

function isValidMonth(month: string): boolean {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return false;
  }
  const monthNumber = Number(month.slice(5, 7));
  return monthNumber >= 1 && monthNumber <= 12;
}

export function reportFilename(month: string): string {
  return `ration-report-${month}.csv`;
}

/** Combines the year and month selectors into the YYYY-MM value the app uses. */
export function toReportMonth(year: string, month: string): string {
  if (!/^\d{4}$/.test(year.trim())) {
    throw new Error("Choose a four-digit year");
  }
  if (!/^\d{1,2}$/.test(month.trim())) {
    throw new Error("Choose a month from 1 to 12");
  }
  const number = Number(month);
  if (!Number.isInteger(number) || number < 1 || number > 12) {
    throw new Error("Choose a month from 1 to 12");
  }
  return `${year.trim()}-${String(number).padStart(2, "0")}`;
}

export function toReportRows(report: MonthlyReport, month: string): ReportRows {
  return {
    summary: { month, familiesServed: report.familiesServed },
    byArea: Object.entries(report.byArea).map(([area, familiesServed]) => ({
      area,
      familiesServed,
    })),
    itemsUsed: ITEM_ORDER.map((item) => ({
      item,
      quantityUsed: report.stockUsed[item],
      unit: unitFor(item),
    })),
  };
}

function maskedCnicFor(family: ReportFamily): string {
  return "maskedCnic" in family ? family.maskedCnic : maskCnic(family.cnic);
}

function findFamily(identifier: string, desk: FamilyLookup): ReportFamily | undefined {
  const families = desk.getFamilies?.() ?? [];
  const match = families.find((family) => {
    if ("cnic" in family && family.cnic === identifier) return true;
    return maskedCnicFor(family) === identifier;
  });
  if (match) return match;
  return desk.getFamily?.(identifier);
}

export function toMissedFamilyRows(
  report: MonthlyReport,
  desk: FamilyLookup,
): MissedFamilyRow[] {
  const rows: MissedFamilyRow[] = [];
  for (const identifier of report.notServed) {
    const family = findFamily(identifier, desk);
    if (!family) {
      continue;
    }
    rows.push({
      name: family.name,
      cnic: maskedCnicFor(family),
      area: family.area,
      phone: family.phone,
    });
  }
  return rows;
}

function csvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function line(values: (string | number)[]): string {
  return values.map(csvCell).join(",");
}

export function toCsv(
  report: MonthlyReport,
  missedRows: MissedFamilyRow[],
  month: string,
): string {
  if (!isValidMonth(month)) {
    throw new Error("Month must be a real month in YYYY-MM form");
  }

  const rows = toReportRows(report, month);
  const out: string[] = [];

  out.push(line(["Summary"]));
  out.push(line(["Month", "Families served"]));
  out.push(line([rows.summary.month, rows.summary.familiesServed]));
  out.push("");

  out.push(line(["Families served by area"]));
  out.push(line(["Area", "Families served"]));
  for (const row of rows.byArea) {
    out.push(line([row.area, row.familiesServed]));
  }
  out.push("");

  out.push(line(["Items used"]));
  out.push(line(["Item", "Quantity used", "Unit"]));
  for (const row of rows.itemsUsed) {
    out.push(line([row.item, row.quantityUsed, row.unit]));
  }
  out.push("");

  out.push(line(["Eligible families who did not get ration"]));
  out.push(line(["Name", "CNIC", "Area", "Phone"]));
  for (const row of missedRows) {
    out.push(line([row.name, row.cnic, row.area, row.phone]));
  }

  return out.join("\n");
}
