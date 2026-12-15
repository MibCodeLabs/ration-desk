"use client";

import { createRationDesk, type RationDesk } from "@/lib/ration-desk";

export async function loadDesk(): Promise<RationDesk> {
  const response = await fetch("/api/desk", { cache: "no-store" });
  const json = (await response.json()) as { ok: boolean; data?: unknown; error?: string };
  if (!response.ok || !json.ok) {
    throw new Error(json.error || "Could not load desk data.");
  }
  return createRationDesk(json.data);
}

export async function deskAction<T>(body: unknown): Promise<T> {
  const response = await fetch("/api/desk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as T & { error?: string; ok?: boolean };
  if (!response.ok) {
    throw new Error((json as { error?: string }).error || "Could not save desk data.");
  }
  return json;
}
