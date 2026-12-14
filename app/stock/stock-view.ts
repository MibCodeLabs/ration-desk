import type { Item } from "@/lib/ration-desk";

export type StockRow = {
  item: Item;
  label: string;
  unit: string;
  quantity: number;
  low: boolean;
};

/** Not built yet: the display rows are added in Task 4. */
export function toStockRows(
  _stock: Record<Item, number>,
  _lowItems: Item[],
): StockRow[] {
  throw new Error("Not built yet");
}
