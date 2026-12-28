import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserRole, UserStatus } from "@/lib/auth";

const guardState = vi.hoisted(() => ({
  currentUser: null as {
    id: number;
    deskId: string;
    email: string;
    role: "volunteer" | "supervisor" | "admin";
    status: "unverified" | "verified";
  } | null,
  redirect: vi.fn((target: string): never => {
    throw new Error(`REDIRECT:${target}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect: guardState.redirect }));
vi.mock("@/lib/auth-server", () => ({
  getCurrentUser: vi.fn(async () => guardState.currentUser),
}));

import { requirePageAccess } from "@/app/auth-guard";

const DESK_ROLES = ["volunteer", "supervisor", "admin"] as const;
const REPORT_ROLES = ["supervisor", "admin"] as const;
const ADMIN_ROLES = ["admin"] as const;

function read(...parts: string[]) {
  return readFileSync(path.resolve(process.cwd(), ...parts), "utf8");
}

function compact(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function makeUser(role: UserRole, status: UserStatus = "verified") {
  return {
    id: 1,
    deskId: "default",
    email: "page-guard@example.com",
    role,
    status,
  };
}

beforeEach(() => {
  guardState.currentUser = null;
  guardState.redirect.mockClear();
});

describe("R83-R88 page guard decisions", () => {
  it("R83-a: a missing session redirects to sign-in", async () => {
    await expect(requirePageAccess(DESK_ROLES)).rejects.toThrow("REDIRECT:/login");
    expect(guardState.redirect).toHaveBeenCalledWith("/login");
  });

  it("R84-a: an unverified session redirects to pending before role checks", async () => {
    guardState.currentUser = makeUser("supervisor", "unverified");

    await expect(requirePageAccess(REPORT_ROLES)).rejects.toThrow("REDIRECT:/pending");
    expect(guardState.redirect).toHaveBeenCalledWith("/pending");
    expect(guardState.redirect).not.toHaveBeenCalledWith("/no-access");
  });

  it("R85-a: a verified volunteer cannot open the monthly report page", async () => {
    guardState.currentUser = makeUser("volunteer");

    await expect(requirePageAccess(REPORT_ROLES)).rejects.toThrow("REDIRECT:/no-access");
    expect(guardState.redirect).toHaveBeenCalledWith("/no-access");
  });

  it("R85-b: a verified supervisor cannot open the user-management page", async () => {
    guardState.currentUser = makeUser("supervisor");

    await expect(requirePageAccess(ADMIN_ROLES)).rejects.toThrow("REDIRECT:/no-access");
    expect(guardState.redirect).toHaveBeenCalledWith("/no-access");
  });

  it("R86-a: verified desk roles are allowed on ordinary desk pages", async () => {
    for (const role of DESK_ROLES) {
      const user = makeUser(role);
      guardState.currentUser = user;
      await expect(requirePageAccess(DESK_ROLES)).resolves.toEqual(user);
    }
    expect(guardState.redirect).not.toHaveBeenCalled();
  });

  it("R87-a: verified supervisors and admins are allowed on the report page", async () => {
    for (const role of REPORT_ROLES) {
      const user = makeUser(role);
      guardState.currentUser = user;
      await expect(requirePageAccess(REPORT_ROLES)).resolves.toEqual(user);
    }
    expect(guardState.redirect).not.toHaveBeenCalled();
  });

  it("R88-a: a verified admin is allowed on the user-management page", async () => {
    const user = makeUser("admin");
    guardState.currentUser = user;

    await expect(requirePageAccess(ADMIN_ROLES)).resolves.toEqual(user);
    expect(guardState.redirect).not.toHaveBeenCalled();
  });
});

describe("R85-R88 protected route wiring", () => {
  it("R86-a: desk route layouts use the verified desk role guard", () => {
    for (const file of [
      "app/families/layout.tsx",
      "app/areas/layout.tsx",
      "app/stock/layout.tsx",
      "app/distribution/layout.tsx",
    ]) {
      expect(compact(read(file))).toMatch(
        /await requirePageAccess\(\["volunteer", "supervisor", "admin"\]\)/,
      );
    }
  });

  it("R86-a: the home page uses the verified desk role guard", () => {
    expect(compact(read("app/page.tsx"))).toMatch(
      /await requirePageAccess\(\["volunteer", "supervisor", "admin"\]\)/,
    );
  });

  it("R87-a: the report route layout uses the supervisor/admin guard", () => {
    expect(compact(read("app/monthly-report/layout.tsx"))).toMatch(
      /await requirePageAccess\(\["supervisor", "admin"\]\)/,
    );
  });

  it("R88-a: the users route layout uses the admin-only guard", () => {
    expect(compact(read("app/users/layout.tsx"))).toMatch(
      /await requirePageAccess\(\["admin"\]\)/,
    );
  });
});

describe("R89-R91 preserved enforcement and recovery", () => {
  it("R89-a: protected API routes keep their server-side auth checks", () => {
    const deskRoute = read("app/api/desk/route.ts");
    const usersRoute = read("app/api/users/route.ts");

    expect(deskRoute).toContain("requireVerifiedRole(");
    expect(deskRoute).toContain("canViewReport(");
    expect(usersRoute).toContain('requireVerifiedRole(current, ["admin"])');
  });

  it("R90-a: the no-access page gives a clear message without desk data", () => {
    const source = read("app/no-access/page.tsx");

    expect(source).toContain("You do not have access to this page.");
    expect(source).not.toMatch(/getFamilies|getDistributions|getMonthlyReport|listUsers/);
    expect(source).not.toContain("cnic:");
  });

  it("R91-a: proxy leaves access-flow pages reachable", () => {
    const proxySource = read("proxy.ts");

    for (const publicPath of ["/login", "/register", "/pending", "/no-access"]) {
      expect(proxySource).toContain(`"${publicPath}"`);
    }
  });
});
