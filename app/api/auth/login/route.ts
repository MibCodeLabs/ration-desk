import { NextResponse } from "next/server";
import { authenticate, createSession, normalizeEmail } from "@/lib/auth-server";
import { DEFAULT_DESK_ID } from "@/db/desk-db";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: string; password?: string };
    const email = normalizeEmail(body.email ?? "");
    const password = body.password ?? "";
    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 400 });
    }
    const user = await authenticate(email, password, DEFAULT_DESK_ID);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Incorrect email or password." }, { status: 401 });
    }
    await createSession(user.id, DEFAULT_DESK_ID);
    return NextResponse.json({ ok: true, user: { id: user.id, email: user.email, role: user.role, status: user.status } });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not sign in." }, { status: 500 });
  }
}
