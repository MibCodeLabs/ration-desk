import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "@/lib/auth-server";
import type { UserRole } from "@/lib/auth";

/**
 * Server-side page guard. API routes remain the source of truth for data and
 * actions; this guard only stops protected page content from rendering.
 */
export async function requirePageAccess(
  allowedRoles: readonly UserRole[],
): Promise<SessionUser> {
  const user = await getCurrentUser();

  if (!user) redirect("/login");
  if (user.status !== "verified") redirect("/pending");
  if (!allowedRoles.includes(user.role)) redirect("/no-access");

  return user;
}
