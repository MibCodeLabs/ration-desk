import { createRationDesk } from "@/lib/ration-desk";
import type { RationDesk } from "@/lib/ration-desk";

/**
 * Where the page keeps the desk between visits. This is the storage layer only:
 * the rules stay in lib/ration-desk.ts and this file never changes them.
 */
const STORAGE_KEY = "ration-desk";

/** Loads the saved desk, or a fresh one on the first visit. */
export function loadDesk(): RationDesk {
  if (typeof window === "undefined") {
    return createRationDesk();
  }

  let saved: unknown;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    saved = raw ? JSON.parse(raw) : undefined;
  } catch {
    saved = undefined;
  }

  return createRationDesk(saved);
}

/** Saves the desk so the next visit and the other screen see the same data. */
export function saveDesk(desk: RationDesk): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
  } catch {
    // Storage can be full or blocked; the desk still works for this visit.
  }
}
