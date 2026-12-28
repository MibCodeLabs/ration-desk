import { and, asc, eq } from "drizzle-orm";
import { getDb } from "./index";
import { areas, desks, distributions, families, stock } from "./schema";
import { AREAS, ITEMS, createRationDesk, type DeskData, type FamilyInput } from "@/lib/ration-desk";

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

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type DeskReader = Pick<Tx, "select">;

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

async function readDeskFrom(reader: DeskReader, deskId: string): Promise<StoredDesk> {
  const [deskRow] = await reader.select().from(desks).where(eq(desks.id, deskId));
  const areaRows = await reader.select().from(areas).where(eq(areas.deskId, deskId)).orderBy(asc(areas.position), asc(areas.id));
  const familyRows = await reader.select().from(families).where(eq(families.deskId, deskId)).orderBy(asc(families.id));
  const stockRows = await reader.select().from(stock).where(eq(stock.deskId, deskId));
  const distRows = await reader.select().from(distributions).where(eq(distributions.deskId, deskId)).orderBy(asc(distributions.id));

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

export async function loadDeskData(deskId = DEFAULT_DESK_ID): Promise<StoredDesk> {
  await ensureDesk(deskId);
  return readDeskFrom(db(), deskId);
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
    await tx.insert(stock).values(ITEMS.map((item) => ({ deskId, item, quantity: d.stock[item] ?? 0 }))).onConflictDoNothing();
    for (const item of ITEMS) {
      await tx.update(stock).set({ quantity: d.stock[item] ?? 0 }).where(and(eq(stock.deskId, deskId), eq(stock.item, item)));
    }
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

type DeskAction =
  | { type: "registerFamily"; input: FamilyInput }
  | { type: "correctFamily"; cnic: string; input: FamilyInput }
  | { type: "addArea"; name: string }
  | { type: "renameArea"; oldName: string; newName: string }
  | { type: "removeArea"; name: string }
  | { type: "addStock"; item: (typeof ITEMS)[number]; quantity: number }
  | { type: "distribute"; cnic: string; date: string };

async function upsertStockRows(tx: Tx, deskId: string, values: Record<(typeof ITEMS)[number], number>) {
  await tx.insert(stock).values(ITEMS.map((item) => ({ deskId, item, quantity: values[item] ?? 0 }))).onConflictDoNothing();
  for (const item of ITEMS) {
    await tx.update(stock).set({ quantity: values[item] ?? 0 }).where(and(eq(stock.deskId, deskId), eq(stock.item, item)));
  }
}

export async function applyDeskMutation(deskId = DEFAULT_DESK_ID, action: DeskAction): Promise<unknown> {
  await ensureDesk(deskId);
  return db().transaction(async (tx) => {
    // Hold a write lock on the desk for the whole read-modify-write so two
    // mutations for the same desk cannot overwrite each other or reuse a slip.
    await tx.select({ id: desks.id }).from(desks).where(eq(desks.id, deskId)).for("update");

    const before = await readDeskFrom(tx, deskId);
    const desk = createRationDesk(before as unknown as DeskData);

    let result: any;
    switch (action.type) {
      case "registerFamily": result = desk.registerFamily(action.input); break;
      case "correctFamily": result = desk.correctFamily(action.cnic, action.input); break;
      case "addArea": result = desk.addArea(action.name); break;
      case "renameArea": result = desk.renameArea(action.oldName, action.newName); break;
      case "removeArea": result = desk.removeArea(action.name); break;
      case "addStock": result = desk.addStock(action.item, action.quantity); break;
      case "distribute": result = desk.distribute(action.cnic, action.date); break;
    }
    if (!result?.ok) return result;

    const after = desk.getData() as StoredDesk;
    switch (action.type) {
      case "registerFamily": {
        const family = after.families.find((f) => f.cnic === action.input.cnic);
        if (family) await tx.insert(families).values({ deskId, ...family });
        break;
      }
      case "correctFamily": {
        const next = after.families.find((f) => f.cnic === action.input.cnic) || after.families.find((f) => f.cnic === action.cnic);
        if (next) {
          await tx.update(families).set({ name: next.name, cnic: next.cnic, phone: next.phone, area: next.area, members: next.members, income: next.income, status: next.status })
            .where(and(eq(families.deskId, deskId), eq(families.cnic, action.cnic)));
          // Only a changed CNIC needs the distribution snapshots kept in step.
          // Snapshot names, areas and members must stay as they were on the day.
          if (action.cnic !== next.cnic) {
            await tx.update(distributions).set({ cnic: next.cnic })
              .where(and(eq(distributions.deskId, deskId), eq(distributions.cnic, action.cnic)));
          }
        }
        break;
      }
      case "addArea": {
        const position = Math.max(-1, ...before.areas.length ? before.areas.map((_, i) => i) : [-1]) + 1;
        await tx.insert(areas).values({ deskId, name: action.name.trim(), position });
        break;
      }
      case "renameArea": {
        const from = action.oldName.trim();
        const to = action.newName.trim();
        await tx.update(areas).set({ name: to }).where(and(eq(areas.deskId, deskId), eq(areas.name, from)));
        await tx.update(families).set({ area: to }).where(and(eq(families.deskId, deskId), eq(families.area, from)));
        await tx.update(distributions).set({ area: to }).where(and(eq(distributions.deskId, deskId), eq(distributions.area, from)));
        break;
      }
      case "removeArea": {
        const name = action.name.trim();
        await tx.delete(areas).where(and(eq(areas.deskId, deskId), eq(areas.name, name)));
        break;
      }
      case "addStock": {
        await tx.insert(stock).values({ deskId, item: action.item, quantity: after.stock[action.item] }).onConflictDoNothing();
        await tx.update(stock).set({ quantity: after.stock[action.item] }).where(and(eq(stock.deskId, deskId), eq(stock.item, action.item)));
        break;
      }
      case "distribute": {
        const rec = after.distributions[after.distributions.length - 1];
        if (rec) {
          await tx.insert(distributions).values({ deskId, slip: rec.slip, cnic: rec.cnic, name: rec.name, area: rec.area, members: rec.members, date: rec.date, package: rec.package });
        }
        await upsertStockRows(tx, deskId, after.stock);
        await tx.update(desks).set({ nextSlip: after.nextSlip }).where(eq(desks.id, deskId));
        break;
      }
    }
    return result;
  });
}
