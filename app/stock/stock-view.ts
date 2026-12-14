import { ITEMS } from "@/lib/ration-desk";
import type { Item } from "@/lib/ration-desk";

/** Screen labels and units for the five stock items, in R11 order. */
const LABELS: Record<Item, { label: string; unit: string }> = {
  flour: { label: "Flour", unit: "kg" },
  rice: { label: "Rice", unit: "kg" },
  sugar: { label: "Sugar", unit: "kg" },
  oil: { label: "Oil", unit: "litres" },
  daal: { label: "Daal", unit: "kg" },
};

export type StockRow = {
  item: Item;
  label: string;
  unit: string;
  quantity: number;
  low: boolean;
};

/** Display-only rows: the input record and low list are never changed. */
export function toStockRows(
  stock: Record<Item, number>,
  lowItems: Item[],
): StockRow[] {
  return ITEMS.map((item) => ({
    item,
    label: LABELS[item].label,
    unit: LABELS[item].unit,
    quantity: stock[item],
    low: lowItems.includes(item),
  }));
}
