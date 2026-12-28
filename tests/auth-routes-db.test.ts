import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { NextRequest } from "next/server";
import * as schema from "@/db/schema";

// Route handlers use next/headers cookies(); in direct route tests we provide a
// simple request-scoped jar so auth routes can be exercised end-to-end.
const jarStore = new Map<string, string>();
let currentCookieHeader = "";
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get(name: string) {
      // Prefer explicitly set cookies, then fall back to request cookie header.
      if (jarStore.has(name)) {
        const v = jarStore.get(name)!;
        return v ? { name, value: v } : undefined;
      }
      const m = currentCookieHeader.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
      return m ? { name, value: decodeURIComponent(m[1]) } : undefined;
    },
    set(name: string, value: string) {
      jarStore.set(name, value);
      // keep cookie header in sync for subsequent requests in same flow
      const rest = currentCookieHeader
        .split(/;\s*/)
        .filter(Boolean)
        .filter((p) => !p.startsWith(name + "="));
      if (value) rest.push(`${name}=${encodeURIComponent(value)}`);
      currentCookieHeader = rest.join("; ");
    },
  }),
}));

const TEST_DB = "ration_test";
const TEST_PORT = 55432;
const TEST_URL = `postgres://postgres@127.0.0.1:${TEST_PORT}/${TEST_DB}`;
const PG_VERSIONS = fs.existsSync("/usr/lib/postgresql")
  ? fs.readdirSync("/usr/lib/postgresql").sort((a, b) => Number(b) - Number(a))
  : [];
const PG_BIN = `/usr/lib/postgresql/${PG_VERSIONS[0] ?? "14"}/bin`;
const TMP = "/tmp/opencode/pgtest-auth-routes";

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
  // Clean any previous leftover from a crashed run.
  spawnSync(`${PG_BIN}/pg_ctl`, ["-D", `${TMP}/data`, "-m", "fast", "stop"], { encoding: "utf8" });
  run("rm", ["-rf", TMP]);
  run("mkdir", ["-p", `${TMP}/data`, `${TMP}/log`]);
  run(`${PG_BIN}/initdb`, ["-D", `${TMP}/data`, "-A", "trust", "--username=postgres"]);
  const conf = `\nlisten_addresses='127.0.0.1'\nport=${TEST_PORT}\nunix_socket_directories='${TMP}'\n`;
  fs.appendFileSync(`${TMP}/data/postgresql.conf`, conf);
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

async function resetDb() {
  psql(`TRUNCATE TABLE sessions, users, distributions, families, stock, areas, desks RESTART IDENTITY CASCADE;`);
}

async function loadAuthRoutes() {
  // Ensure modules use test DB
  process.env.DATABASE_URL = TEST_URL;
  process.env.DESK_ID = "default";
  const register = await import("@/app/api/auth/register/route");
  const login = await import("@/app/api/auth/login/route");
  const me = await import("@/app/api/auth/me/route");
  const logout = await import("@/app/api/auth/logout/route");
  const usersRoute = await import("@/app/api/users/route");
  const deskRoute = await import("@/app/api/desk/route");
  return { register, login, me, logout, usersRoute, deskRoute };
}

function jsonReq(url: string, method: string, body?: unknown, cookie?: string) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (cookie) headers.cookie = cookie;
  // Make the cookie visible to the mocked next/headers cookies() jar.
  currentCookieHeader = cookie ?? "";
  // Start each request with only the incoming cookies; route may set new ones.
  jarStore.clear();
  if (cookie) {
    for (const part of cookie.split(/;\s*/).filter(Boolean)) {
      const idx = part.indexOf("=");
      if (idx > 0) jarStore.set(part.slice(0, idx), decodeURIComponent(part.slice(idx + 1)));
    }
  }
  return new NextRequest(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

async function readJson(res: Response) {
  return { status: res.status, body: await res.json() as any, headers: res.headers, cookies: (res as any).cookies };
}

function cookieFrom(_res?: unknown) {
  // Route handlers set cookies via next/headers() in this app; our mock captures them.
  const v = jarStore.get("rd_session");
  if (v) return `rd_session=${encodeURIComponent(v)}`;
  const m = currentCookieHeader.match(/(?:^|;\s*)rd_session=([^;]*)/);
  return m && m[1] ? `rd_session=${decodeURIComponent(m[1])}` : "";
}

async function seedUser(email: string, password: string, role: "volunteer"|"supervisor"|"admin", status: "verified"|"unverified") {
  const { hashPassword } = await import("@/lib/auth");
  const [row] = await db.insert(schema.users).values({
    deskId: "default",
    email,
    passwordHash: hashPassword(password),
    role,
    status,
    createdAt: new Date().toISOString(),
  }).returning();
  return row;
}

describe("DB-backed auth route integration", () => {
  let routes: Awaited<ReturnType<typeof loadAuthRoutes>>;

  beforeAll(async () => {
    startTempPostgres();
    process.env.DATABASE_URL = TEST_URL;
    process.env.DESK_ID = "default";
    pool = new Pool({ connectionString: TEST_URL });
    db = drizzle(pool, { schema });
    // Apply migration on a fresh database.
    const migrationSql = fs.readFileSync("drizzle/0000_plain_wrecking_crew.sql", "utf8");
    const statements = migrationSql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      await pool.query(stmt);
    }
    routes = await loadAuthRoutes();
  }, 30000);

  beforeEach(async () => {
    await resetDb();
    // ensure desk exists for actions that need it
    const { ensureDesk } = await import("@/db/desk-db");
    await ensureDesk("default");
  });

  afterAll(async () => {
    await pool?.end();
    // Close the app's singleton pool so it doesn't try to use the stopped DB.
    const { closeDb } = await import("@/db/index");
    await closeDb();
    stopTempPostgres();
  });

  it("R50/R51 register creates unverified volunteer, hashes password, sets session; duplicate refused", async () => {
    const res = await routes.register.POST(jsonReq("http://local/api/auth/register", "POST", { email: "v1@example.com", password: "secret-123" }) as any);
    const out = await readJson(res);
    expect(out.status).toBe(200);
    expect(out.body.ok).toBe(true);
    expect(out.body.user).toMatchObject({ email: "v1@example.com", role: "volunteer", status: "unverified" });
    expect(cookieFrom(out)).toContain("rd_session=");

    const [row] = await db.select().from(schema.users);
    expect(row.email).toBe("v1@example.com");
    expect(row.passwordHash).not.toBe("secret-123");
    expect(row.passwordHash).toMatch(/^scrypt\$/);

    const dup = await routes.register.POST(jsonReq("http://local/api/auth/register", "POST", { email: "v1@example.com", password: "secret-123" }) as any);
    const dupOut = await readJson(dup);
    expect(dupOut.status).toBe(400);
    expect(dupOut.body.ok).toBe(false);
    expect(String(dupOut.body.error)).toMatch(/exist/i);
    const rows = await db.select().from(schema.users);
    expect(rows).toHaveLength(1);
  });

  it("R51 login/logout/me work; wrong password and unknown user refused", async () => {
    await seedUser("admin@example.com", "secret-123", "admin", "verified");

    const bad = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "admin@example.com", password: "wrong" }) as any);
    const badOut = await readJson(bad);
    expect(badOut.status).toBe(401);
    expect(badOut.body.error).toMatch(/incorrect|invalid/i);

    const unknown = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "nobody@example.com", password: "secret-123" }) as any);
    const unknownOut = await readJson(unknown);
    expect(unknownOut.status).toBe(401);

    const ok = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "admin@example.com", password: "secret-123" }) as any);
    const okOut = await readJson(ok);
    expect(okOut.status).toBe(200);
    expect(okOut.body.user).toMatchObject({ email: "admin@example.com", role: "admin", status: "verified" });
    const cookie = cookieFrom(okOut);
    expect(cookie).toContain("rd_session=");

    // set request cookie jar for no-arg handlers
    jsonReq("http://local/api/auth/me", "GET", undefined, cookie);
    const meRes = await routes.me.GET();
    const meOut = await readJson(meRes);
    expect(meOut.status).toBe(200);
    expect(meOut.body.user.email).toBe("admin@example.com");

    jsonReq("http://local/api/auth/logout", "POST", undefined, cookie);
    const outRes = await routes.logout.POST();
    const outOut = await readJson(outRes);
    expect(outOut.status).toBe(200);
    // logout clears cookie in jar; confirm session is gone
    jsonReq("http://local/api/auth/me", "GET", undefined, cookieFrom(outOut));
    const meAfter = await routes.me.GET();
    const meAfterOut = await readJson(meAfter);
    expect(meAfterOut.body.user).toBeNull();
  });

  it("R52/R61 unverified user is blocked from desk actions and admin routes", async () => {
    await seedUser("uv@example.com", "secret-123", "volunteer", "unverified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "uv@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));

    const desk = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "addArea", name: "Test" }, cookie) as any);
    const deskOut = await readJson(desk);
    expect(deskOut.status).toBe(403);
    expect(deskOut.body.error).toMatch(/pending|verif/i);

    jsonReq("http://local/api/users", "GET", undefined, cookie);
    const usersRes = await routes.usersRoute.GET();
    const usersOut = await readJson(usersRes);
    expect(usersOut.status).toBe(403);
  });

  it("R62-R66/R61 role enforcement on desk actions and report", async () => {
    await seedUser("vol@example.com", "secret-123", "volunteer", "verified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "vol@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));

    const addArea = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "addArea", name: "Baldia" }, cookie) as any);
    expect((await readJson(addArea)).status).toBe(200);

    const rename = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "renameArea", oldName: "Baldia", newName: "Baldia Town" }, cookie) as any);
    const renameOut = await readJson(rename);
    expect(renameOut.status).toBe(403);
    expect(renameOut.body.error).toMatch(/access|permission|not allowed|do not have/i);

    const report = await routes.deskRoute.GET(jsonReq("http://local/api/desk?view=report&month=2026-12", "GET", undefined, cookie) as any);
    const reportOut = await readJson(report);
    expect(reportOut.status).toBe(403);
  });

  it("R57-R60 admin can verify/change roles but cannot change own role/status", async () => {
    const admin = await seedUser("admin2@example.com", "secret-123", "admin", "verified");
    const target = await seedUser("user2@example.com", "secret-123", "volunteer", "unverified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "admin2@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));

    jsonReq("http://local/api/users", "GET", undefined, cookie);
    const list = await routes.usersRoute.GET();
    const listOut = await readJson(list);
    expect(listOut.status).toBe(200);
    expect(listOut.body.users.length).toBeGreaterThanOrEqual(2);

    const verify = await routes.usersRoute.POST(jsonReq("http://local/api/users", "POST", { userId: target.id, status: "verified", role: "supervisor" }, cookie) as any);
    const verifyOut = await readJson(verify);
    expect(verifyOut.status).toBe(200);
    expect(verifyOut.body.user).toMatchObject({ id: target.id, status: "verified", role: "supervisor" });

    const selfRole = await routes.usersRoute.POST(jsonReq("http://local/api/users", "POST", { userId: admin.id, role: "volunteer" }, cookie) as any);
    const selfRoleOut = await readJson(selfRole);
    expect(selfRoleOut.status).toBe(400);
    expect(String(selfRoleOut.body.error)).toMatch(/own role/i);

    const selfStatus = await routes.usersRoute.POST(jsonReq("http://local/api/users", "POST", { userId: admin.id, status: "unverified" }, cookie) as any);
    const selfStatusOut = await readJson(selfStatus);
    expect(selfStatusOut.status).toBe(400);
    expect(String(selfStatusOut.body.error)).toMatch(/own|verification/i);
  });

  it("R76,R78,R82 protected desk reads omit full CNICs and opaque correction resolves server-side", async () => {
    const admin = await seedUser("cnic-admin@example.com", "secret-123", "admin", "verified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: admin.email, password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));
    expect(cookie).toContain("rd_session=");

    const servedCnic = "42101-1234567-1";
    const missedCnic = "42101-7654321-2";
    const baseFamily = {
      name: "Sample One",
      phone: "03000000001",
      area: "Orangi",
      members: 4,
      income: 20000,
    };
    const missedFamily = {
      name: "Sample Two",
      phone: "03000000002",
      area: "Lyari",
      members: 4,
      income: 20000,
    };

    const registerServed = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "registerFamily",
      input: { ...baseFamily, cnic: servedCnic },
    }, cookie) as any);
    expect((await readJson(registerServed)).status).toBe(200);

    const registerMissed = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "registerFamily",
      input: { ...missedFamily, cnic: missedCnic },
    }, cookie) as any);
    expect((await readJson(registerMissed)).status).toBe(200);

    for (const item of ["flour", "rice", "sugar", "oil", "daal"] as const) {
      const quantity = item === "flour" ? 10 : item === "rice" ? 5 : 2;
      const stockRes = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "addStock", item, quantity }, cookie) as any);
      expect((await readJson(stockRes)).status).toBe(200);
    }

    const distribute = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "distribute",
      cnic: servedCnic,
      date: "2026-12-14",
    }, cookie) as any);
    expect((await readJson(distribute)).status).toBe(200);

    const dataRes = await routes.deskRoute.GET(jsonReq("http://local/api/desk", "GET", undefined, cookie) as any);
    const dataOut = await readJson(dataRes);
    expect(dataOut.status).toBe(200);
    expect(JSON.stringify(dataOut.body)).not.toContain(servedCnic);
    expect(JSON.stringify(dataOut.body)).not.toContain(missedCnic);
    const safeFamily = dataOut.body.data?.families?.[0];
    expect(safeFamily).toMatchObject({ maskedCnic: "42101-*******-1" });
    expect(typeof safeFamily?.familyRef).toBe("string");

    const historyRes = await routes.deskRoute.GET(jsonReq("http://local/api/desk?view=distributions", "GET", undefined, cookie) as any);
    const historyOut = await readJson(historyRes);
    expect(historyOut.status).toBe(200);
    expect(JSON.stringify(historyOut.body)).not.toContain(servedCnic);
    expect(historyOut.body.distributions[0]).toMatchObject({ maskedCnic: "42101-*******-1" });

    const reportRes = await routes.deskRoute.GET(jsonReq("http://local/api/desk?view=report&month=2026-12", "GET", undefined, cookie) as any);
    const reportOut = await readJson(reportRes);
    expect(reportOut.status).toBe(200);
    expect(JSON.stringify(reportOut.body)).not.toContain(servedCnic);
    expect(JSON.stringify(reportOut.body)).not.toContain(missedCnic);
    expect(reportOut.body.report.notServed).toContain("42101-*******-2");

    const corrected = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "correctFamily",
      familyRef: safeFamily.familyRef,
      input: { ...baseFamily, cnic: "", name: "Sample One Corrected" },
    }, cookie) as any);
    const correctedOut = await readJson(corrected);
    expect(correctedOut.status).toBe(200);
    expect(correctedOut.body.ok).toBe(true);

    const badRef = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "correctFamily",
      familyRef: "f999",
      input: { ...baseFamily, cnic: "", name: "Should Not Save" },
    }, cookie) as any);
    const badRefOut = await readJson(badRef);
    expect(badRefOut.status).toBe(404);
    expect(badRefOut.body.ok).toBe(false);
    expect(String(badRefOut.body.error)).toMatch(/family|found/i);

    const directCnic = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "correctFamily",
      cnic: servedCnic,
      input: { ...baseFamily, cnic: servedCnic, name: "Sample One Direct" },
    }, cookie) as any);
    expect((await readJson(directCnic)).status).toBe(200);
  });

  it("R106-a distribute returns a safe family snapshot and no full CNIC", async () => {
    await seedUser("slip-admin@example.com", "secret-123", "admin", "verified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "slip-admin@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));
    const cnic = "42101-1234567-1";

    const register = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", {
      type: "registerFamily",
      input: { name: "Slip Family", cnic, phone: "03000000001", area: "Orangi", members: 4, income: 20000 },
    }, cookie) as any);
    expect((await readJson(register)).status).toBe(200);

    for (const [item, quantity] of [["flour", 10], ["rice", 5], ["sugar", 2], ["oil", 2], ["daal", 2]] as const) {
      const stockRes = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "addStock", item, quantity }, cookie) as any);
      expect((await readJson(stockRes)).status).toBe(200);
    }

    const distribute = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", { type: "distribute", cnic, date: "2026-12-14" }, cookie) as any);
    const out = await readJson(distribute);
    expect(out.status).toBe(200);
    expect(out.body.ok).toBe(true);
    expect(out.body.family).toMatchObject({
      name: "Slip Family",
      area: "Orangi",
      members: 4,
      maskedCnic: "42101-*******-1",
    });
    expect(JSON.stringify(out.body)).not.toContain(cnic);
  });

  it("R110-a the API refuses to grant the admin role to anyone", async () => {
    await seedUser("grant-admin@example.com", "secret-123", "admin", "verified");
    const target = await seedUser("target@example.com", "secret-123", "volunteer", "verified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "grant-admin@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));

    const promote = await routes.usersRoute.POST(jsonReq("http://local/api/users", "POST", { userId: target.id, role: "admin" }, cookie) as any);
    const out = await readJson(promote);
    expect(out.status).toBe(400);
    expect(out.body.ok).toBe(false);
    const rows = await db.select().from(schema.users);
    expect(rows.find((u) => u.email === "target@example.com")?.role).toBe("volunteer");

    const self = await routes.usersRoute.POST(jsonReq("http://local/api/users", "POST", { userId: (await db.select().from(schema.users)).find((u) => u.email === "grant-admin@example.com")!.id, role: "admin" }, cookie) as any);
    expect((await readJson(self)).status).toBe(400);
  });

  it("R111-a a verified supervisor can add, rename and remove an unused area", async () => {
    await seedUser("supervisor@example.com", "secret-123", "supervisor", "verified");
    const login = await routes.login.POST(jsonReq("http://local/api/auth/login", "POST", { email: "supervisor@example.com", password: "secret-123" }) as any);
    const cookie = cookieFrom(await readJson(login));

    for (const action of [
      { type: "addArea", name: "Test Zone" },
      { type: "renameArea", oldName: "Test Zone", newName: "Test Ward" },
      { type: "removeArea", name: "Test Ward" },
    ]) {
      const res = await routes.deskRoute.POST(jsonReq("http://local/api/desk", "POST", action, cookie) as any);
      const out = await readJson(res);
      expect(out.status).toBe(200);
      expect(out.body.ok).toBe(true);
    }

    const dataRes = await routes.deskRoute.GET(jsonReq("http://local/api/desk", "GET", undefined, cookie) as any);
    const dataOut = await readJson(dataRes);
    expect(dataOut.body.data.areas).not.toContain("Test Ward");
  });
});
