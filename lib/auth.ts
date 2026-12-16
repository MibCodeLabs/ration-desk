import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export type UserRole = "volunteer" | "supervisor" | "admin";
export type UserStatus = "unverified" | "verified";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  const actual = Buffer.from(hashHex, "hex");
  const expected = scryptSync(password, salt, 64);
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function canRegisterFamily(role: UserRole): boolean {
  return role === "volunteer" || role === "supervisor" || role === "admin";
}

export function canAddArea(role: UserRole): boolean {
  return role === "volunteer" || role === "supervisor" || role === "admin";
}

export function canAddStock(role: UserRole): boolean {
  return role === "volunteer" || role === "supervisor" || role === "admin";
}

export function canDistribute(role: UserRole): boolean {
  return role === "volunteer" || role === "supervisor" || role === "admin";
}

export function canPrintSlip(role: UserRole): boolean {
  return role === "volunteer" || role === "supervisor" || role === "admin";
}

export function canCorrectFamily(role: UserRole): boolean {
  return role === "supervisor" || role === "admin";
}

export function canRenameArea(role: UserRole): boolean {
  return role === "supervisor" || role === "admin";
}

export function canRemoveArea(role: UserRole): boolean {
  return role === "supervisor" || role === "admin";
}

export function canViewReport(role: UserRole): boolean {
  return role === "supervisor" || role === "admin";
}

export function canDownloadReport(role: UserRole): boolean {
  return role === "supervisor" || role === "admin";
}

export function canManageUsers(role: UserRole): boolean {
  return role === "admin";
}
