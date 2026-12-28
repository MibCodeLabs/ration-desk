import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq } from "drizzle-orm";
import * as schema from "@/db/schema";

const TEST_DB = "ration_targeted";
const TEST_PORT = 55433;
const TEST_URL = `postgres://postgres@127.0.0.1:${TEST_PORT}/${TEST_DB}`;
const PG_VERSIONS = fs.existsSync("/usr/lib/postgresql")
  ? fs.readdirSync("/usr/lib/postgresql").sort((a, b) => Number(b) - Number(a))
  : [];
const PG_BIN = `/usr/lib/postgresql/${PG_VERSIONS[0] ?? "14"}/bin`;
const TMP = "/tmp/opencode/pgtest-targeted";

let pool: Pool;
let db: ReturnType<typeof drizzle<typeof schema>>;
let pgStarted = false;

function run(bin: string, args: string[], env?: NodeJS.ProcessEnv) {
  const r = spawnSync(bin, args, { encoding: "utf8", env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(r.error?.message || [r.stdout, r.stderr].filter(Boolean).join("\n") || `${bin} failed`);
  return r.stdout;
}
function psql(sql: string, dbName = TEST_DB) {
  return run(`${PG_BIN}/psql`, ["-h", "127.0.0.1", "-p", String(TEST_PORT), "-U", "postgres", "-d", dbName, "-v", "ON_ERROR_STOP=1", "-c", sql]);
}
function startTempPostgres() {
  spawnSync(`${PG_BIN}/pg_ctl`, ["-D", `${TMP}/data`, "-m", "fast", "stop"], { encoding: "utf8" });
  run("rm", ["-rf", TMP]);
  run("mkdir", ["-p", `${TMP}/data`, `${TMP}/log`]);
  run(`${PG_BIN}/initdb`, ["-D", `${TMP}/data`, "-A", "trust", "--username=postgres"]);
  fs.appendFileSync(`${TMP}/data/postgresql.conf`, `\nlisten_addresses='127.0.0.1'\nport=${TEST_PORT}\nunix_socket_directories='${TMP}'\n`);
  run(`${PG_BIN}/pg_ctl`, ["-D", `${TMP}/data`, "-l", `${TMP}/log/postgres.log`, "-w", "start"]);
  psql(`CREATE DATABASE ${TEST_DB};`, "postgres");
  pgStarted = true;
}
function stopTempPostgres() {
  if (!pgStarted) return;
  spawnSync(`${PG_BIN}/pg_ctl`, ["-D", `${TMP}/data`, "-m", "fast", "stop"], { encoding: "utf8" });
  spawnSync("rm", ["-rf", TMP], { encoding: "utf8" });
  pgStarted = false;
}
async function resetDb() { psql(`TRUNCATE TABLE sessions, users, distributions, families, stock, areas, desks RESTART IDENTITY CASCADE;`); }

beforeAll(async () => {
  startTempPostgres();
  process.env.DATABASE_URL = TEST_URL;
  process.env.DESK_ID = "default";
  pool = new Pool({ connectionString: TEST_URL });
  db = drizzle(pool, { schema });
  const migrationSql = fs.readFileSync("drizzle/0000_plain_wrecking_crew.sql", "utf8");
  await pool.query(migrationSql);
});
afterAll(async () => {
  const { closeDb } = await import("@/db/index");
  await closeDb().catch(() => {});
  await pool?.end();
  stopTempPostgres();
});
beforeEach(async () => { await resetDb(); });

describe("R101-R104 targeted DB writes", () => {
  it("R102 distribute persists stock/distribution/nextSlip without rewriting unrelated families", async () => {
    const mod = await import("@/db/desk-db");
    await mod.ensureDesk("default");
    // seed via targeted helpers
    await mod.applyDeskMutation("default", { type: "addArea", name: "Korangi" });
    await mod.applyDeskMutation("default", { type: "registerFamily", input: { name: "A", cnic: "42101-1234567-1", phone: "03000000001", area: "Korangi", members: 4, income: 20000 } });
    await mod.applyDeskMutation("default", { type: "addStock", item: "flour", quantity: 10 });
    await mod.applyDeskMutation("default", { type: "addStock", item: "rice", quantity: 5 });
    await mod.applyDeskMutation("default", { type: "addStock", item: "sugar", quantity: 2 });
    await mod.applyDeskMutation("default", { type: "addStock", item: "oil", quantity: 2 });
    await mod.applyDeskMutation("default", { type: "addStock", item: "daal", quantity: 2 });

    const beforeFamilies = await db.select({ name: schema.families.name, cnic: schema.families.cnic, phone: schema.families.phone, area: schema.families.area, members: schema.families.members, income: schema.families.income, status: schema.families.status }).from(schema.families);
    const res = await mod.applyDeskMutation("default", { type: "distribute", cnic: "42101-1234567-1", date: "2026-12-14" });
    expect((res as any).ok).toBe(true);

    const afterFamilies = await db.select({ name: schema.families.name, cnic: schema.families.cnic, phone: schema.families.phone, area: schema.families.area, members: schema.families.members, income: schema.families.income, status: schema.families.status }).from(schema.families);
    expect(afterFamilies).toEqual(beforeFamilies);
    const dists = await db.select().from(schema.distributions);
    expect(dists).toHaveLength(1);
    expect(dists[0].cnic).toBe("42101-1234567-1");
    const desk = await db.select().from(schema.desks).where(eq(schema.desks.id, "default"));
    expect(desk[0].nextSlip).toBe(2);
    const stockRows = await db.select().from(schema.stock).where(eq(schema.stock.deskId, "default"));
    const flour = stockRows.find((r) => r.item === "flour");
    expect(flour?.quantity).toBe(0);
  });

  it("R103 correcting CNIC updates related distribution CNICs", async () => {
    const mod = await import("@/db/desk-db");
    await mod.ensureDesk("default");
    await mod.applyDeskMutation("default", { type: "addArea", name: "Korangi" });
    await mod.applyDeskMutation("default", { type: "registerFamily", input: { name: "A", cnic: "42101-1234567-1", phone: "03000000001", area: "Korangi", members: 4, income: 20000 } });
    for (const [item, quantity] of [["flour",10],["rice",5],["sugar",2],["oil",2],["daal",2]] as const) {
      await mod.applyDeskMutation("default", { type: "addStock", item, quantity });
    }
    await mod.applyDeskMutation("default", { type: "distribute", cnic: "42101-1234567-1", date: "2026-12-14" });
    const corrected = await mod.applyDeskMutation("default", { type: "correctFamily", cnic: "42101-1234567-1", input: { name: "A2", cnic: "42101-9999999-9", phone: "03000000001", area: "Korangi", members: 4, income: 20000 } });
    expect((corrected as any).ok).toBe(true);
    const dists = await db.select().from(schema.distributions);
    expect(dists[0].cnic).toBe("42101-9999999-9");
  });

  async function seedDistributedFamily(mod: typeof import("@/db/desk-db")) {
    await mod.ensureDesk("default");
    await mod.applyDeskMutation("default", { type: "addArea", name: "Korangi" });
    await mod.applyDeskMutation("default", {
      type: "registerFamily",
      input: { name: "Original Name", cnic: "42101-1234567-1", phone: "03000000001", area: "Korangi", members: 4, income: 20000 },
    });
    for (const [item, quantity] of [["flour", 20], ["rice", 10], ["sugar", 4], ["oil", 4], ["daal", 4]] as const) {
      await mod.applyDeskMutation("default", { type: "addStock", item, quantity });
    }
    await mod.applyDeskMutation("default", { type: "distribute", cnic: "42101-1234567-1", date: "2026-12-14" });
  }

  it("R108-a a name-only correction leaves the distribution snapshot unchanged", async () => {
    const mod = await import("@/db/desk-db");
    await seedDistributedFamily(mod);
    const corrected = await mod.applyDeskMutation("default", {
      type: "correctFamily",
      cnic: "42101-1234567-1",
      input: { name: "New Name", cnic: "42101-1234567-1", phone: "03000000001", area: "Korangi", members: 4, income: 20000 },
    });
    expect((corrected as any).ok).toBe(true);
    const dists = await db.select().from(schema.distributions);
    expect(dists).toHaveLength(1);
    expect(dists[0].name).toBe("Original Name");
    const families = await db.select().from(schema.families);
    expect(families[0].name).toBe("New Name");
  });

  it("R108-b a CNIC change updates only the CNIC on the distribution snapshot", async () => {
    const mod = await import("@/db/desk-db");
    await seedDistributedFamily(mod);
    const corrected = await mod.applyDeskMutation("default", {
      type: "correctFamily",
      cnic: "42101-1234567-1",
      input: { name: "Still Original", cnic: "42101-9999999-9", phone: "03000000001", area: "Korangi", members: 4, income: 20000 },
    });
    expect((corrected as any).ok).toBe(true);
    const dists = await db.select().from(schema.distributions);
    expect(dists[0].cnic).toBe("42101-9999999-9");
    expect(dists[0].name).toBe("Original Name");
    expect(dists[0].area).toBe("Korangi");
  });

  it("R107-a concurrent stock additions for one desk both take effect", async () => {
    const mod = await import("@/db/desk-db");
    await mod.ensureDesk("default");
    await Promise.all([
      mod.applyDeskMutation("default", { type: "addStock", item: "flour", quantity: 10 }),
      mod.applyDeskMutation("default", { type: "addStock", item: "flour", quantity: 5 }),
    ]);
    const rows = await db.select().from(schema.stock);
    expect(rows.find((r) => r.item === "flour")?.quantity).toBe(15);
  });

  it("R107-b concurrent distributions for one desk cannot share a slip", async () => {
    const mod = await import("@/db/desk-db");
    await mod.ensureDesk("default");
    await mod.applyDeskMutation("default", { type: "addArea", name: "Korangi" });
    for (const cnic of ["42101-1234567-1", "42101-7654321-2"]) {
      await mod.applyDeskMutation("default", {
        type: "registerFamily",
        input: { name: "Family", cnic, phone: cnic === "42101-1234567-1" ? "03000000001" : "03000000002", area: "Korangi", members: 4, income: 20000 },
      });
    }
    for (const [item, quantity] of [["flour", 20], ["rice", 10], ["sugar", 4], ["oil", 4], ["daal", 4]] as const) {
      await mod.applyDeskMutation("default", { type: "addStock", item, quantity });
    }
    const settled = await Promise.allSettled([
      mod.applyDeskMutation("default", { type: "distribute", cnic: "42101-1234567-1", date: "2026-12-14" }),
      mod.applyDeskMutation("default", { type: "distribute", cnic: "42101-7654321-2", date: "2026-12-14" }),
    ]);
    expect(settled.every((s) => s.status === "fulfilled")).toBe(true);
    const dists = await db.select().from(schema.distributions);
    expect(dists).toHaveLength(2);
    expect(new Set(dists.map((d) => d.slip)).size).toBe(2);
  });
});
