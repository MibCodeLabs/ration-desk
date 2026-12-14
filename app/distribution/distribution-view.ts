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
