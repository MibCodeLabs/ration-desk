import { NextResponse } from "next/server";
import { createSession, createUser, findUserByEmail, normalizeEmail } from "@/lib/auth-server";
import { DEFAULT_DESK_ID } from "@/db/desk-db";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: string; password?: string };
    const email = normalizeEmail(body.email ?? "");
    const password = body.password ?? "";
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ ok: false, error: "Password must be at least 6 characters." }, { status: 400 });
    }
    const existing = await findUserByEmail(email, DEFAULT_DESK_ID);
    if (existing) {
      return NextResponse.json({ ok: false, error: "An account with this email already exists." }, { status: 400 });
    }
    const user = await createUser({ email, password, role: "volunteer", status: "unverified", deskId: DEFAULT_DESK_ID });
    await createSession(user.id, DEFAULT_DESK_ID);
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, role: user.role, status: user.status } });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not register account." }, { status: 500 });
  }
}
