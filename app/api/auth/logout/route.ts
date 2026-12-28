import { NextResponse } from "next/server";
import { clearSession } from "@/lib/auth-server";

export async function POST() {
  try {
    await clearSession();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not sign out." }, { status: 500 });
  }
}
