import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/index";
import { users } from "@/db/schema";
import { DEFAULT_DESK_ID } from "@/db/desk-db";
import { getCurrentUser, requireVerifiedRole } from "@/lib/auth-server";

export async function GET() {
  try {
    const current = await getCurrentUser();
    const auth = requireVerifiedRole(current, ["admin"]);
    if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
    const db = getDb();
    const rows = await db.select({ id: users.id, email: users.email, role: users.role, status: users.status, createdAt: users.createdAt })
      .from(users).where(eq(users.deskId, DEFAULT_DESK_ID));
    return NextResponse.json({ ok: true, users: rows });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not load users." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const current = await getCurrentUser();
    const auth = requireVerifiedRole(current, ["admin"]);
    if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

    const body = await request.json() as { userId?: number; role?: "volunteer" | "supervisor" | "admin"; status?: "verified" | "unverified" };
    if (!body.userId) return NextResponse.json({ ok: false, error: "User is required." }, { status: 400 });
    if (body.role === "admin") {
      return NextResponse.json({ ok: false, error: "The admin role cannot be granted here." }, { status: 400 });
    }
    if (body.userId === current!.id) {
      if (body.role && body.role !== current!.role) {
        return NextResponse.json({ ok: false, error: "You cannot change your own role." }, { status: 400 });
      }
      if (body.status && body.status !== current!.status) {
        return NextResponse.json({ ok: false, error: "You cannot change your own verification status." }, { status: 400 });
      }
    }

    const patch: Record<string, string> = {};
    if (body.role) {
      if (!["volunteer", "supervisor", "admin"].includes(body.role)) return NextResponse.json({ ok: false, error: "Invalid role." }, { status: 400 });
      patch.role = body.role;
    }
    if (body.status) {
      if (!["verified", "unverified"].includes(body.status)) return NextResponse.json({ ok: false, error: "Invalid status." }, { status: 400 });
      patch.status = body.status;
    }
    if (Object.keys(patch).length === 0) return NextResponse.json({ ok: false, error: "No changes requested." }, { status: 400 });

    const db = getDb();
    const [updated] = await db.update(users).set(patch).where(and(eq(users.id, body.userId), eq(users.deskId, DEFAULT_DESK_ID)))
      .returning({ id: users.id, email: users.email, role: users.role, status: users.status });
    if (!updated) return NextResponse.json({ ok: false, error: "User not found." }, { status: 404 });
    return NextResponse.json({ ok: true, user: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not update user." }, { status: 500 });
  }
}
