import { asc, eq } from "drizzle-orm";
import { getDb } from "./index";
import { areas, desks, distributions, families, stock } from "./schema";
import { AREAS, ITEMS, type DeskData } from "@/lib/ration-desk";

export const DEFAULT_DESK_ID = process.env.DESK_ID?.trim() || "default";

export type StoredDesk = {
  areas: string[];
  families: Array<{
    name: string;
    cnic: string;
    phone: string;
    area: string;
    members: number;
    income: number;
    status: "eligible" | "review" | "not_eligible";
  }>;
  stock: Record<(typeof ITEMS)[number], number>;
  distributions: Array<{
    slip: string;
    cnic: string;
    name: string;
    area: string;
    members: number;
    date: string;
    package: Record<(typeof ITEMS)[number], number>;
  }>;
  nextSlip: number;
};

function db(){ return getDb(); }

export async function ensureDesk(deskId = DEFAULT_DESK_ID) {
  await db().insert(desks).values({ id: deskId, nextSlip: 1 }).onConflictDoNothing();
  const existingAreas = await db().select().from(areas).where(eq(areas.deskId, deskId));
  if (existingAreas.length === 0) {
    await db().insert(areas).values(
      AREAS.map((name, position) => ({ deskId, name, position })),
    );
  }
  const existingStock = await db().select().from(stock).where(eq(stock.deskId, deskId));
  const have = new Set(existingStock.map((s) => s.item));
  const missing = ITEMS.filter((item) => !have.has(item));
  if (missing.length > 0) {
    await db().insert(stock).values(missing.map((item) => ({ deskId, item, quantity: 0 }))).onConflictDoNothing();
  }
}

export async function loadDeskData(deskId = DEFAULT_DESK_ID): Promise<StoredDesk> {
  await ensureDesk(deskId);
  const [deskRow] = await db().select().from(desks).where(eq(desks.id, deskId));
  const areaRows = await db().select().from(areas).where(eq(areas.deskId, deskId)).orderBy(asc(areas.position), asc(areas.id));
  const familyRows = await db().select().from(families).where(eq(families.deskId, deskId)).orderBy(asc(families.id));
  const stockRows = await db().select().from(stock).where(eq(stock.deskId, deskId));
  const distRows = await db().select().from(distributions).where(eq(distributions.deskId, deskId)).orderBy(asc(distributions.id));

  const stockRecord = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 } as Record<(typeof ITEMS)[number], number>;
  for (const row of stockRows) {
    if ((ITEMS as readonly string[]).includes(row.item)) {
      stockRecord[row.item as (typeof ITEMS)[number]] = row.quantity;
    }
  }

  return {
    areas: areaRows.map((r) => r.name),
    families: familyRows.map((r) => ({
      name: r.name,
      cnic: r.cnic,
      phone: r.phone,
      area: r.area,
      members: r.members,
      income: r.income,
      status: r.status as "eligible" | "review" | "not_eligible",
    })),
    stock: stockRecord,
    distributions: distRows.map((r) => ({
      slip: r.slip,
      cnic: r.cnic,
      name: r.name,
      area: r.area,
      members: r.members,
      date: r.date,
      package: r.package as Record<(typeof ITEMS)[number], number>,
    })),
    nextSlip: deskRow?.nextSlip ?? 1,
  };
}

export async function saveDeskData(data: DeskData, deskId = DEFAULT_DESK_ID) {
  const d = data as StoredDesk;
  await ensureDesk(deskId);
  await db().transaction(async (tx) => {
    await tx.delete(distributions).where(eq(distributions.deskId, deskId));
    await tx.delete(families).where(eq(families.deskId, deskId));
    await tx.delete(stock).where(eq(stock.deskId, deskId));
    await tx.delete(areas).where(eq(areas.deskId, deskId));

    if (d.areas.length > 0) {
      await tx.insert(areas).values(d.areas.map((name, position) => ({ deskId, name, position })));
    }
    if (d.families.length > 0) {
      await tx.insert(families).values(d.families.map((f) => ({
        deskId,
        name: f.name,
        cnic: f.cnic,
        phone: f.phone,
        area: f.area,
        members: f.members,
        income: f.income,
        status: f.status,
      })));
    }
    await tx.insert(stock).values(ITEMS.map((item) => ({ deskId, item, quantity: d.stock[item] ?? 0 })));
    if (d.distributions.length > 0) {
      await tx.insert(distributions).values(d.distributions.map((r) => ({
        deskId,
        slip: r.slip,
        cnic: r.cnic,
        name: r.name,
        area: r.area,
        members: r.members,
        date: r.date,
        package: r.package,
      })));
    }
    await tx.update(desks).set({ nextSlip: d.nextSlip ?? 1 }).where(eq(desks.id, deskId));
  });
}
