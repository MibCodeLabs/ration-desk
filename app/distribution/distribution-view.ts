import { ITEMS, PACKAGES, maskCnic } from "@/lib/ration-desk";
import type { Item } from "@/lib/ration-desk";

const LABELS: Record<Item, string> = {
  flour: "Flour",
  rice: "Rice",
  sugar: "Sugar",
  oil: "Oil",
  daal: "Daal",
};

export type PackageRow = {
  item: Item;
  label: string;
  amount: number;
};

export function toPackageRows(pkg: Readonly<Record<Item, number>>): PackageRow[] {
  return ITEMS.map((item) => ({
    item,
    label: LABELS[item],
    amount: pkg[item],
  }));
}

export function maskFamilyCnic(cnic: string): string {
  return maskCnic(cnic);
}

export type PackageSize = "small" | "large";

export type PackageSizeRows = {
  size: PackageSize;
  label: string;
  rows: PackageRow[];
};

export function toAllPackageSizes(): PackageSizeRows[] {
  return [
    {
      size: "small",
      label: "Small (1 to 4 members)",
      rows: toPackageRows(PACKAGES.small),
    },
    {
      size: "large",
      label: "Large (5 to 20 members)",
      rows: toPackageRows(PACKAGES.large),
    },
  ];
}

export function formatCnicInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 13);
  if (digits.length <= 5) {
    return digits;
  }
  if (digits.length <= 12) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

/** Local calendar date in YYYY-MM-DD form, for the date field default (R114). */
export function todayIso(now = new Date()): string {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** R13: package size from the member count only. */
export function packageSizeForMembers(members: number): PackageSize {
  return members <= 4 ? "small" : "large";
}

/** Escapes user-supplied text before it is written into the printed slip HTML (R115). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
