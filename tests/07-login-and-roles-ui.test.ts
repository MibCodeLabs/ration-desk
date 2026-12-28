import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function read(...parts: string[]) {
  return readFileSync(path.resolve(process.cwd(), ...parts), "utf8");
}

describe("R50-R56 auth pages and access messages", () => {
  it("R50/R51 has register and login pages with password fields", () => {
    const register = read("app/register/page.tsx");
    const login = read("app/login/page.tsx");
    expect(register).toMatch(/register/i);
    expect(register).toMatch(/type=\"password\"/);
    expect(login).toMatch(/sign in/i);
    expect(login).toMatch(/type=\"password\"/);
  });

  it("R52/R56 has pending/no-access page and clear message", () => {
    const pending = read("app/pending/page.tsx");
    expect(pending).toMatch(/pending|no access|not verified/i);
  });

  it("R56-d layout shows signed-in user and sign out", () => {
    const layout = read("app/layout.tsx");
    expect(layout).toMatch(/sign out|logout/i);
    expect(layout).toMatch(/role|status/i);
  });
});

describe("R57-R60 admin users UI", () => {
  it("has users management page with verify/role actions", () => {
    const users = read("app/users/page.tsx");
    expect(users).toMatch(/verify/i);
    expect(users).toMatch(/unverified|unverify/i);
    expect(users).toMatch(/supervisor/i);
    expect(users).toMatch(/volunteer/i);
  });
});

describe("R68-R73 areas remove and slip reprint UI", () => {
  it("areas page includes remove action", () => {
    const areas = read("app/areas/page.tsx");
    expect(areas).toMatch(/remove/i);
  });

  it("distribution page includes print slip and past slips/history", () => {
    const dist = read("app/distribution/page.tsx");
    expect(dist).toMatch(/print/i);
    expect(dist).toMatch(/past slip|history|reprint/i);
    expect(dist).toMatch(/getDistributions|distributions/i);
  });

  it("R73 slip print keeps masked CNIC and no full CNIC display path", () => {
    const dist = read("app/distribution/page.tsx");
    expect(dist).toMatch(/maskCnic|maskedCnic/);
    expect(dist).not.toContain("CNIC: {cnic}");
  });
});
