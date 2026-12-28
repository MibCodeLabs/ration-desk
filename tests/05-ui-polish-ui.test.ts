import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function read(...parts: string[]) {
  return readFileSync(path.resolve(process.cwd(), ...parts), "utf8");
}

const layout = read("app/layout.tsx");
const home = read("app/page.tsx");
const families = read("app/families/page.tsx");
const areas = read("app/areas/page.tsx");
const stock = read("app/stock/page.tsx");
const distribution = read("app/distribution/page.tsx");
const report = read("app/monthly-report/page.tsx");
const css = read("app/globals.css");

const NAV_LINKS = [
  { href: "/families", label: "Families" },
  { href: "/areas", label: "Areas" },
  { href: "/stock", label: "Stock" },
  { href: "/distribution", label: "Distribution" },
  { href: "/monthly-report", label: "Monthly report" },
] as const;

describe("R27: shared navigation shell", () => {
  it("R27-a: home screen exposes app name and five navigation destinations", () => {
    expect(home).toContain("Ration Desk");
    for (const link of NAV_LINKS) {
      expect(home).toContain(`href: "${link.href}"`);
      expect(home).toContain(`title: "${link.label}"`);
    }
  });

  it("R27-b: layout shell exposes app name and five navigation destinations for every screen", () => {
    expect(layout).toContain("Ration Desk");
    for (const link of NAV_LINKS) {
      expect(layout).toContain(`href: "${link.href}"`);
      expect(layout).toContain(`label: "${link.label}"`);
    }
    expect(layout).toContain("<nav");
  });
});

describe("R28: readable grouped layout", () => {
  it("R28-a: form screens keep labeled controls and grouped sections", () => {
    for (const source of [families, areas, stock, distribution, report]) {
      expect(source).toContain("<form");
      expect(source).toContain("<label>");
      expect(source).toContain('className="card"');
    }
  });

  it("R28-b: data screens keep table structure and a table scroll container", () => {
    for (const source of [families, stock, distribution, report]) {
      expect(source).toContain("<table>");
      expect(source).toContain("<th>");
      expect(source).toContain('className="table-wrap"');
    }
  });
});

describe("R29: feedback and keyboard focus", () => {
  it("R29-a: success messages keep status role semantics", () => {
    for (const source of [families, areas, stock, distribution, report]) {
      expect(source).toContain('role={message.ok ? "status" : "alert"}');
    }
  });

  it("R29-b: error messages keep alert role semantics via the same role contract", () => {
    for (const source of [families, areas, stock, distribution, report]) {
      expect(source).toContain('"alert"');
    }
    // Existing refusal/error message patterns remain.
    expect(families).toContain("Not saved.");
    expect(areas).toContain("Not added.");
    expect(stock).toContain("Not added.");
    expect(distribution).toContain("Not given.");
    expect(report).toContain("Could not show report.");
  });

  it("R29-c: global styles define visible keyboard focus for interactive controls", () => {
    expect(css).toMatch(/:focus-visible\s*\{/);
    expect(css).toMatch(/outline\s*:/);
  });
});

describe("R30: narrow-screen usability", () => {
  it("R30-a: global styles define narrow-screen layout rules without sideways page scroll", () => {
    expect(css).toMatch(/@media\s*\(max-width:/);
    expect(css).toMatch(/overflow-x\s*:\s*hidden/);
  });

  it("R30-b: global styles allow table scrolling within a container", () => {
    expect(css).toMatch(/\.table-wrap\s*\{[\s\S]*overflow-x\s*:\s*auto/);
  });
});

describe("R31: presentation-only regression guards", () => {
  it("R31-a: distribution date input remains a native date picker", () => {
    expect(distribution).toContain('type="date"');
    expect(distribution).toContain('onChange={(event) => setDate(event.target.value)}');
  });

  it("R31-b: masked CNIC display paths remain in place", () => {
    expect(families).toContain("maskedCnic");
    expect(families).toContain("<td>{view.maskedCnic}</td>");
    expect(distribution).toContain("maskedCnic");
    expect(distribution).toContain("CNIC: {success.maskedCnic}");
    expect(report).toContain("toMissedFamilyRows");
    expect(families).not.toContain("<td>{family.cnic}</td>");
    expect(distribution).not.toContain("CNIC: {cnic}");
  });
});

describe("R32/R33: digit-only and CNIC formatting inputs", () => {
  it("R32-a: families CNIC input uses digit formatting handler", () => {
    expect(families).toContain("formatCnicInput");
    expect(families).toContain("replace(/\\D/g");
  });

  it("R33-a: families/stock numeric inputs use digit-only handling", () => {
    expect(families).toMatch(/phone[\s\S]*replace\(\/\\D\/g/);
    expect(families).toMatch(/members[\s\S]*replace\(\/\\D\/g/);
    expect(families).toMatch(/income[\s\S]*replace\(\/\\D\/g/);
    expect(stock).toMatch(/quantity[\s\S]*replace\(\/\\D\/g/);
  });
});

describe("R35/R37/R38/R39: UI refinements", () => {
  it("R35-a: low stock is shown as row label without Warning column", () => {
    expect(stock).not.toContain("<th>Warning</th>");
    expect(distribution).not.toContain("<th>Warning</th>");
    expect(stock).toContain("Running low");
    expect(css).toMatch(/\.low-stock-row|\.low-stock/);
  });

  it("R37-a: monthly report uses separate year and month selectors", () => {
    expect(report).not.toContain('type="month"');
    expect(report).toContain("<select");
    expect(report).toMatch(/Choose year/);
    expect(report).toMatch(/Choose month/);
  });

  it("R38-a: screens show short purpose descriptions", () => {
    expect(families).toMatch(/add or update family information/i);
    expect(areas).toMatch(/manage area names/i);
    expect(stock).toMatch(/low/i);
    expect(distribution).toContain("The full CNIC is never shown in the result.");
    expect(report).toMatch(/generate|download/i);
  });

  it("R39-a: distribution keeps CNIC privacy note and date picker", () => {
    expect(distribution).toContain("The full CNIC is never shown in the result.");
    expect(distribution).toContain('type="date"');
  });
});
