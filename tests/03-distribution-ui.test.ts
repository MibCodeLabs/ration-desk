import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PACKAGES } from "@/lib/ration-desk";
import {
  formatCnicInput,
  toAllPackageSizes,
  toPackageRows,
} from "@/app/distribution/distribution-view";

const SMALL_AMOUNTS = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

const LARGE_AMOUNTS = {
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
};

function amounts(rows: { item: string; amount: number }[]) {
  return Object.fromEntries(rows.map((row) => [row.item, row.amount]));
}

describe("R22: the Distribution screen shows both package sizes", () => {
  it("R22-a: package reference rows come from the shared package table", () => {
    const sizes = toAllPackageSizes();

    expect(sizes.map((size) => size.size)).toEqual(["small", "large"]);
    expect(amounts(sizes[0].rows)).toEqual(SMALL_AMOUNTS);
    expect(amounts(sizes[1].rows)).toEqual(LARGE_AMOUNTS);
    expect(sizes[0].rows).toEqual(toPackageRows(PACKAGES.small));
    expect(sizes[1].rows).toEqual(toPackageRows(PACKAGES.large));
  });
});

describe("R23: the CNIC field formats typed digits", () => {
  it("R23-a: thirteen digits are split as 5-7-1", () => {
    expect(formatCnicInput("4210112345671")).toBe("42101-1234567-1");
    expect(formatCnicInput("4210112")).toBe("42101-12");
  });

  it("R23-b: non-digits are ignored", () => {
    expect(formatCnicInput("42a101-1234567-1x")).toBe("42101-1234567-1");
  });

  it("R23-c: only the first thirteen digits are kept", () => {
    expect(formatCnicInput("4210112345671999")).toBe("42101-1234567-1");
  });
});

describe("R24: the date field is a calendar picker", () => {
  it("R24-a: the Distribution screen uses a native date input", () => {
    const source = readFileSync(
      path.resolve(process.cwd(), "app/distribution/page.tsx"),
      "utf8",
    );

    expect(source).toContain('type="date"');
    expect(source).not.toContain('placeholder="2026-12-14"');
  });
});
