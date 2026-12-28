import {
  maskCnic,
  type DeskData,
  type DistributionRecord,
  type Family,
  type Item,
  type MonthlyReport,
  type RationDesk,
} from "@/lib/ration-desk";

/** A family record that is safe to send to a browser. */
export type SafeFamily = Omit<Family, "cnic"> & {
  familyRef: string;
  maskedCnic: string;
};

/** A distribution record that is safe to send to a browser. */
export type SafeDistributionRecord = Omit<DistributionRecord, "cnic"> & {
  maskedCnic: string;
};

/** Desk read payload for browser screens. It contains no full CNIC. */
export type SafeDeskData = {
  areas: string[];
  families: SafeFamily[];
  stock: Record<Item, number>;
  distributions: SafeDistributionRecord[];
  nextSlip: number;
};

/** Report read payload. Counts are unchanged; CNIC identifiers are masked. */
export type SafeMonthlyReport = MonthlyReport;

const MASKED_CNIC = /^\d{5}-\*{7}-\d$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readNextSlip(data: DeskData, distributions: DistributionRecord[]): number {
  const source = isRecord(data) ? data : {};
  const saved =
    typeof source.nextSlip === "number" &&
    Number.isSafeInteger(source.nextSlip) &&
    source.nextSlip >= 1
      ? source.nextSlip
      : 0;
  const highestSlip = distributions.reduce((highest, record) => {
    const value = Number(record.slip);
    return Number.isSafeInteger(value) && value > highest ? value : highest;
  }, 0);
  return Math.max(saved, highestSlip + 1);
}

export function toSafeDistributionRecord(
  record: DistributionRecord,
): SafeDistributionRecord {
  const { cnic, ...rest } = record;
  return {
    ...rest,
    package: { ...record.package },
    maskedCnic: maskCnic(cnic),
  };
}

/**
 * Converts desk state into a browser-safe read payload. Full CNICs remain in
 * the server-side desk; only masked identifiers and stable references leave it.
 */
export function toSafeDeskData(
  desk: Pick<
    RationDesk,
    "getAreas" | "getFamilies" | "getStock" | "getDistributions" | "getData"
  >,
): SafeDeskData {
  const families = desk.getFamilies().map((family, index) => {
    const { cnic, ...rest } = family;
    return {
      ...rest,
      familyRef: `f${index + 1}`,
      maskedCnic: maskCnic(cnic),
    };
  });
  const distributions = desk.getDistributions().map(toSafeDistributionRecord);

  return {
    areas: desk.getAreas(),
    families,
    stock: { ...desk.getStock() },
    distributions,
    nextSlip: readNextSlip(desk.getData(), desk.getDistributions()),
  };
}

export function toSafeDistributions(
  desk: Pick<RationDesk, "getDistributions">,
): SafeDistributionRecord[] {
  return desk.getDistributions().map(toSafeDistributionRecord);
}

/** Masks the report's not-served identifiers without changing report counts. */
export function toSafeMonthlyReport(report: MonthlyReport): SafeMonthlyReport {
  return {
    ...report,
    byArea: { ...report.byArea },
    stockUsed: { ...report.stockUsed },
    notServed: report.notServed.map((cnic) =>
      MASKED_CNIC.test(cnic) ? cnic : maskCnic(cnic),
    ),
  };
}

function referenceIndex(familyRef: string): number | undefined {
  const match = /^f([1-9]\d*)$/.exec(familyRef.trim());
  if (!match) return undefined;
  const index = Number(match[1]) - 1;
  return Number.isSafeInteger(index) && index >= 0 ? index : undefined;
}

/**
 * Resolves an opaque browser reference to the stored CNIC. Direct CNIC callers
 * remain supported. The resolved value is used only on the server.
 */
export function resolveFamilyCnic(
  desk: Pick<RationDesk, "getFamilies">,
  familyRef?: string,
  cnic?: string,
): string | undefined {
  if (typeof familyRef === "string" && familyRef.trim() !== "") {
    const index = referenceIndex(familyRef);
    if (index === undefined) return undefined;
    return desk.getFamilies()[index]?.cnic;
  }

  if (typeof cnic === "string" && cnic.trim() !== "") {
    return cnic;
  }

  return undefined;
}
