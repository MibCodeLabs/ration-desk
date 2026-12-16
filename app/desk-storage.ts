"use client";

import { createRationDesk, type RationDesk } from "@/lib/ration-desk";
import type { SafeDistributionRecord, SafeMonthlyReport } from "@/app/api/desk-view";

export type SessionUser = { id: number; email: string; role: "volunteer" | "supervisor" | "admin"; status: "verified" | "unverified" };

async function readJson<T>(response: Response): Promise<T> {
  const json = (await response.json()) as T & { error?: string; ok?: boolean };
  if (!response.ok) {
    throw new Error((json as { error?: string }).error || "Request failed.");
  }
  return json;
}

export async function loadDesk(): Promise<RationDesk> {
  const response = await fetch("/api/desk", { cache: "no-store" });
  const json = await readJson<{ ok: boolean; data?: unknown; error?: string }>(response);
  if (!json.ok) throw new Error(json.error || "Could not load desk data.");
  return createRationDesk(json.data);
}

export async function loadDistributions(): Promise<SafeDistributionRecord[]> {
  const response = await fetch("/api/desk?view=distributions", { cache: "no-store" });
  const json = await readJson<{ ok: boolean; distributions?: SafeDistributionRecord[]; error?: string }>(response);
  if (!json.ok) throw new Error(json.error || "Could not load distributions.");
  return json.distributions ?? [];
}

export async function loadReport(month: string) {
  const response = await fetch(`/api/desk?view=report&month=${encodeURIComponent(month)}`, { cache: "no-store" });
  return readJson<{ ok: boolean; report?: SafeMonthlyReport; error?: string }>(response);
}

export async function deskAction<T>(body: unknown): Promise<T> {
  const response = await fetch("/api/desk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson<T>(response);
}

export async function getMe(): Promise<SessionUser | null> {
  const response = await fetch("/api/auth/me", { cache: "no-store" });
  const json = await readJson<{ ok: boolean; user: SessionUser | null }>(response);
  return json.user;
}

export async function login(email: string, password: string) {
  const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  return readJson<{ ok: boolean; user?: SessionUser; error?: string }>(response);
}

export async function register(email: string, password: string) {
  const response = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  return readJson<{ ok: boolean; user?: SessionUser; error?: string }>(response);
}

export async function logout() {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  return readJson<{ ok: boolean }>(response);
}

export async function listUsers() {
  const response = await fetch("/api/users", { cache: "no-store" });
  return readJson<{ ok: boolean; users?: Array<{ id: number; email: string; role: SessionUser["role"]; status: SessionUser["status"] }>; error?: string }>(response);
}

export async function updateUser(body: { userId: number; role?: SessionUser["role"]; status?: SessionUser["status"] }) {
  const response = await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return readJson<{ ok: boolean; error?: string }>(response);
}
