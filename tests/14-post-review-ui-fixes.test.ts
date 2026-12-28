import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  packageSizeForMembers,
  todayIso,
} from "@/app/distribution/distribution-view";

function source(file: string): string {
  return readFileSync(path.resolve(process.cwd(), file), "utf8");
}

describe("R114: distribution date defaults to today", () => {
  it("R114-a: todayIso formats a local date as YYYY-MM-DD", () => {
    expect(todayIso(new Date(2026, 11, 28))).toBe("2026-12-28");
    expect(todayIso(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("R114-b: the date default is set inside useEffect", () => {
    const page = source("app/distribution/page.tsx");
    expect(page).toMatch(/useEffect\(\(\) => \{[\s\S]*?setDate\(todayIso\(\)\)/);
  });
});

describe("R115: slip display and HTML escaping", () => {
  it("R115-a: escapeHtml escapes user text and printSlip uses it", () => {
    expect(escapeHtml(`<img src="x" onerror='a&b'>`)).toBe(
      "&lt;img src=&quot;x&quot; onerror=&#39;a&amp;b&#39;&gt;",
    );
    const page = source("app/distribution/page.tsx");
    expect(page).toContain("escapeHtml(slip.name)");
    expect(page).toContain("escapeHtml(slip.area)");
    expect(page).toContain("escapeHtml(slip.date)");
  });

  it("R115-b: slip card shows date and package size, CNIC placeholder is dashed", () => {
    const page = source("app/distribution/page.tsx");
    expect(page).toContain("Date: {success.date}");
    expect(page).toContain("Package: {");
    expect(page).toContain('placeholder="42101-1234567-1"');
  });

  it("R115-c: package size boundary is 4 vs 5 members", () => {
    expect(packageSizeForMembers(1)).toBe("small");
    expect(packageSizeForMembers(4)).toBe("small");
    expect(packageSizeForMembers(5)).toBe("large");
    expect(packageSizeForMembers(20)).toBe("large");
  });
});

describe("R116: home cards follow role permissions", () => {
  it("R116-a: Monthly report home card is only shown to supervisor or admin", () => {
    const home = source("app/page.tsx");
    expect(home).toContain('roles: ["supervisor", "admin"]');
    expect(home).toMatch(/SECTIONS\.filter/);
  });
});

describe("R117: auth errors are shown as received", () => {
  it("R117-a: login and register pages do not prefix server errors", () => {
    for (const file of ["app/login/page.tsx", "app/register/page.tsx"]) {
      const page = source(file);
      expect(page).not.toContain("Not signed in. ");
      expect(page).not.toContain("Not registered. ");
      expect(page).toContain("{message}");
    }
  });
});
