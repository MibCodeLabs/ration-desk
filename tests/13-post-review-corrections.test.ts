import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { canAddArea, canRemoveArea, canRenameArea } from "@/lib/auth";
import { toReportMonth } from "@/app/monthly-report/report-view";

function read(...parts: string[]) {
  return readFileSync(path.resolve(process.cwd(), ...parts));
}

function readFileSync(file: string) {
  return fs.readFileSync(file, "utf8");
}

function markdownFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.resolve(process.cwd(), dir), { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(full));
    else if (entry.name.endsWith(".md")) out.push(full);
  }
  return out;
}

describe("R106: safe family snapshot on distribution", () => {
  it("R106-b: the distribution screen reads the slip family from the server response", () => {
    const page = read("app/distribution/page.tsx");
    expect(page).toMatch(/result\.family/);
    expect(page).not.toMatch(/loaded\.getFamily\(cnic\)/);
  });
});

describe("R109: month selection", () => {
  it("R109-a: report screen uses separate year and month selectors", () => {
    const page = read("app/monthly-report/page.tsx");
    expect(page).not.toMatch(/type="month"/);
    expect(page).toMatch(/<select/);
    expect(page).toMatch(/year/i);
    expect(page).toMatch(/month/i);
  });

  it("R109-b: incomplete or invalid selections are refused and valid ones produce YYYY-MM", () => {
    expect(toReportMonth("2026", "12")).toBe("2026-12");
    expect(toReportMonth("2026", "3")).toBe("2026-03");
    expect(() => toReportMonth("", "12")).toThrow(/year/i);
    expect(() => toReportMonth("2026", "")).toThrow(/month/i);
    expect(() => toReportMonth("2026", "0")).toThrow(/month/i);
    expect(() => toReportMonth("2026", "13")).toThrow(/month/i);
    expect(() => toReportMonth("abcd", "12")).toThrow(/year/i);
  });
});

describe("R110: admin promotion is unavailable", () => {
  it("R110-a: the users screen offers no admin-promotion control", () => {
    const page = read("app/users/page.tsx");
    expect(page).not.toMatch(/make admin/i);
    expect(page).not.toMatch(/role:\s*["']admin["']/);
    expect(page).toMatch(/make supervisor/i);
    expect(page).toMatch(/make volunteer/i);
    expect(page).toMatch(/verify/i);
  });
});

describe("R111: supervisor area permissions", () => {
  it("R111-a: supervisor can add, rename and remove areas under the existing rule", () => {
    expect(canAddArea("supervisor")).toBe(true);
    expect(canRenameArea("supervisor")).toBe(true);
    expect(canRemoveArea("supervisor")).toBe(true);
  });

  it("R111-a: the areas screen shows rename and remove controls to supervisors", () => {
    const page = read("app/areas/page.tsx");
    expect(page).toMatch(/me\.role === "supervisor"/);
    expect(page).toMatch(/Rename/);
    expect(page).toMatch(/Remove/);
  });
});

describe("R112: no credentials in tracked documentation", () => {
  it("R112-a: no spec, plan or task contains a literal database password or embedded credentials", () => {
    for (const file of markdownFiles("specs")) {
      const text = read(file);
      expect(text, file).not.toMatch(/postgresql:\/\/[^:\s]+:[^@\s]+@/);
      expect(text, file).not.toMatch(/password\s*"first"/i);
    }
    expect(fs.existsSync(path.resolve(process.cwd(), "specs/10-post-review-db-smoke"))).toBe(false);
  });
});
