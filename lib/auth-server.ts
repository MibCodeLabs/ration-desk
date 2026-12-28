import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/index";
import { sessions, users } from "@/db/schema";
import { DEFAULT_DESK_ID } from "@/db/desk-db";
import { hashPassword, verifyPassword, type UserRole, type UserStatus } from "@/lib/auth";

export type SessionUser = {
  id: number;
  deskId: string;
  email: string;
  role: UserRole;
  status: UserStatus;
};

const SESSION_COOKIE = "rd_session";
const SESSION_DAYS = 7;

function nowIso() { return new Date().toISOString(); }
function expiresIso() { return new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(); }

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export async function createUser(input: { email: string; password: string; role: UserRole; status: UserStatus; deskId?: string }) {
  const db = getDb();
  const email = normalizeEmail(input.email);
  const passwordHash = hashPassword(input.password);
  const deskId = input.deskId ?? DEFAULT_DESK_ID;
  const [row] = await db.insert(users).values({
    deskId,
    email,
    passwordHash,
    role: input.role,
    status: input.status,
    createdAt: nowIso(),
  }).returning({ id: users.id, deskId: users.deskId, email: users.email, role: users.role, status: users.status });
  return row as SessionUser;
}

export async function findUserByEmail(email: string, deskId = DEFAULT_DESK_ID) {
  const db = getDb();
  const [row] = await db.select().from(users).where(and(eq(users.deskId, deskId), eq(users.email, normalizeEmail(email))));
  return row ?? null;
}

export async function authenticate(email: string, password: string, deskId = DEFAULT_DESK_ID) {
  const row = await findUserByEmail(email, deskId);
  if (!row) return null;
  if (!verifyPassword(password, row.passwordHash)) return null;
  return { id: row.id, deskId: row.deskId, email: row.email, role: row.role as UserRole, status: row.status as UserStatus } satisfies SessionUser;
}

export async function createSession(userId: number, deskId = DEFAULT_DESK_ID) {
  const db = getDb();
  const id = randomBytes(32).toString("hex");
  await db.insert(sessions).values({ id, deskId, userId, expiresAt: expiresIso() });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", expires: new Date(expiresIso()) });
  return id;
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", expires: new Date(0) });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const db = getDb();
    const [row] = await db
      .select({
        id: users.id,
        deskId: users.deskId,
        email: users.email,
        role: users.role,
        status: users.status,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.id, token));
    if (!row) return null;
    if (new Date(row.expiresAt).getTime() < Date.now()) {
      await db.delete(sessions).where(eq(sessions.id, token));
      return null;
    }
    return { id: row.id, deskId: row.deskId, email: row.email, role: row.role as UserRole, status: row.status as UserStatus };
  } catch {
    return null;
  }
}

export function requireVerifiedRole(user: SessionUser | null, allowed: UserRole[]) {
  if (!user) return { ok: false as const, status: 401, error: "Please sign in to continue." };
  if (user.status !== "verified") return { ok: false as const, status: 403, error: "Your account is pending verification. Please contact an admin." };
  if (!allowed.includes(user.role)) return { ok: false as const, status: 403, error: "You do not have access to this action." };
  return { ok: true as const };
}
