import { ITEMS, maskCnic } from "@/lib/ration-desk";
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

export function toPackageRows(pkg: Record<Item, number>): PackageRow[] {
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
  throw new Error("Not built yet");
}

export function formatCnicInput(value: string): string {
  throw new Error("Not built yet");
}
