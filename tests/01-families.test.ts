import { describe, expect, it } from "vitest";
import { createRationDesk, maskCnic } from "@/lib/ration-desk";
import { toFamilyView } from "@/app/families/family-view";
import type { Family, FamilyInput, Result, Status } from "@/lib/ration-desk";

/**
 * One test per acceptance criterion in specs/01-families/spec.md.
 *
 * E3-a (a correction after collecting ration keeps the ration and slip) is
 * checked in Feature 3, as recorded in the spec and plan.
 *
 * Tests are named "<criterion>: <what is checked>" so the criterion covered by
 * a failure is clear. Every test uses a fresh desk and made-up sample data.
 */

/** The Feature 1 methods proposed in the plan that are not in the contract yet. */
type TestDesk = ReturnType<typeof createRationDesk> & {
  getFamilies(): Family[];
  correctFamily(cnic: string, input: FamilyInput): Result<{ status: Status }>;
  addArea(name: string): Result;
  getAreas(): string[];
};

function makeDesk(): TestDesk {
  return createRationDesk() as TestDesk;
}

let sequence = 0;

/**
 * A fully valid family with made-up values. Each call gets a unique CNIC and
 * phone so one test's saved family cannot collide with another rule's family.
 */
function makeFamily(overrides: Partial<FamilyInput> = {}): FamilyInput {
  sequence += 1;
  return {
    name: "Ali Raza",
    cnic: `42101-${String(1000000 + sequence).padStart(7, "0")}-1`,
    phone: `0${3000000000 + sequence}`,
    area: "Orangi",
    members: 4,
    income: 20000,
    ...overrides,
  };
}

function expectSuccess<T extends object>(result: Result<T>): { ok: true } & T {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected success, got: ${result.error}`);
  }
  return result;
}

function expectFailure(result: Result): string {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected the action to be refused");
  }
  expect(result.error.trim().length).toBeGreaterThan(0);
  return result.error;
}

function save(desk: TestDesk, input: FamilyInput) {
  return expectSuccess(desk.registerFamily(input));
}

/** The display shape the Families list renders: no full CNIC, full phone. */
function familyList(desk: TestDesk) {
  return desk.getFamilies().map((family) => ({
    name: family.name,
    maskedCnic: maskCnic(family.cnic),
    phone: family.phone,
    area: family.area,
    members: family.members,
    income: family.income,
    status: family.status,
  }));
}

describe("R1: head of family name", () => {
  it("R1-a: a valid family is accepted with status eligible", () => {
    const desk = makeDesk();
    const input: FamilyInput = {
      name: "Ali Raza",
      cnic: "42101-1234567-1",
      phone: "03001234567",
      area: "Orangi",
      members: 4,
      income: 20000,
    };

    const result = save(desk, input);

    expect(result.status).toBe("eligible");
    expect(desk.getFamily(input.cnic)).toMatchObject({
      ...input,
      status: "eligible",
    });
  });

  it("R1-b: a blank name is refused and nothing is saved", () => {
    const desk = makeDesk();
    const input = makeFamily({ name: "   " });

    expectFailure(desk.registerFamily(input));

    expect(desk.getFamilies()).toHaveLength(0);
    expect(desk.getFamily(input.cnic)).toBeUndefined();
  });

  it("R1-c: the name is trimmed before saving", () => {
    const desk = makeDesk();
    const input = makeFamily({ name: "  Ali Raza  " });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.name).toBe("Ali Raza");
  });
});

describe("R2: CNIC format", () => {
  it("R2-a: CNIC 42101-1234567-1 is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-1234567-1" });

    save(desk, input);

    expect(desk.getFamily("42101-1234567-1")).toBeDefined();
  });

  it("R2-b: a CNIC with 4 digits before the first dash is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "4210-1234567-1" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-c: a CNIC with 6 digits before the first dash is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "421011-1234567-1" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-d: a CNIC with 6 digits in the middle is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-123456-1" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-e: a CNIC with 8 digits in the middle is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-12345678-1" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-f: a CNIC with 2 digits at the end is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-1234567-12" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-g: a CNIC without dashes is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "4210112345671" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R2-h: a CNIC with slashes instead of dashes is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101/1234567/1" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });
});

describe("R3: phone format and unique phone", () => {
  it("R3-a: phone 03001234567 is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "03001234567" });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.phone).toBe("03001234567");
  });

  it("R3-b: a 10-digit phone is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "0300123456" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R3-c: a 12-digit phone is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "030012345678" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R3-d: a phone not starting with 03 is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "04001234567" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R3-e: a phone with a dash is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "0300-1234567" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R3-f: a phone already registered to another family is refused", () => {
    const desk = makeDesk();
    const first = makeFamily({ phone: "03001234567" });
    const second = makeFamily({ phone: "03001234567" });
    save(desk, first);

    const error = expectFailure(desk.registerFamily(second));

    expect(error).toBe("This phone number is already registered");
    expect(desk.getFamilies()).toHaveLength(1);
    expect(desk.getFamily(second.cnic)).toBeUndefined();
  });

  it("R3-g: a different phone is accepted", () => {
    const desk = makeDesk();
    const first = makeFamily({ phone: "03001234567" });
    const second = makeFamily({ phone: "03001234568" });
    save(desk, first);

    save(desk, second);

    expect(desk.getFamilies()).toHaveLength(2);
  });
});

describe("R4: area must be one of the desk's areas", () => {
  it("R4-a: area Orangi is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ area: "Orangi" });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.area).toBe("Orangi");
  });

  it("R4-b: area Saddar is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ area: "Saddar" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R4-c: all five pre-loaded areas are accepted", () => {
    const desk = makeDesk();

    for (const area of ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"]) {
      const input = makeFamily({ area });
      save(desk, input);
      expect(desk.getFamily(input.cnic)?.area).toBe(area);
    }
  });

  it("R4-d: area orangi is refused on a fresh desk", () => {
    const desk = makeDesk();
    const input = makeFamily({ area: "orangi" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R4-e: a newly added area is accepted for registration", () => {
    const desk = makeDesk();
    expectSuccess(desk.addArea("Baldia"));
    const input = makeFamily({ area: "Baldia" });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.area).toBe("Baldia");
  });

  it("R4-f: an area that was not added is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ area: "Baldia" });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });
});

describe("R5: family members", () => {
  it("R5-a: 1 member is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 1 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.members).toBe(1);
  });

  it("R5-b: 0 members is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 0 });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R5-c: 2 members is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 2 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.members).toBe(2);
  });

  it("R5-d: 20 members is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 20 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.members).toBe(20);
  });

  it("R5-e: 19 members is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 19 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.members).toBe(19);
  });

  it("R5-f: 21 members is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 21 });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R5-g: 4.5 members is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 4.5 });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });
});

describe("R6: monthly income", () => {
  it("R6-a: income 0 is accepted and gives eligible status", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 4, income: 0 });

    const result = save(desk, input);

    expect(result.status).toBe("eligible");
    expect(desk.getFamily(input.cnic)?.income).toBe(0);
  });

  it("R6-b: income 1 is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ income: 1 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.income).toBe(1);
  });

  it("R6-c: income 25000 is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ income: 25000 });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.income).toBe(25000);
  });

  it("R6-d: income 25000.5 is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ income: 25000.5 });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R6-e: income -1 is refused", () => {
    const desk = makeDesk();
    const input = makeFamily({ income: -1 });

    expectFailure(desk.registerFamily(input));
    expect(desk.getFamilies()).toHaveLength(0);
  });
});

describe("R7: duplicate CNIC", () => {
  it("R7-a: a duplicate CNIC is refused and the first family is unchanged", () => {
    const desk = makeDesk();
    const first = makeFamily({ cnic: "42101-1234567-1", name: "Ali Raza" });
    const second = makeFamily({ cnic: "42101-1234567-1", name: "Sara Khan" });
    save(desk, first);

    expectFailure(desk.registerFamily(second));

    expect(desk.getFamilies()).toHaveLength(1);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ali Raza");
  });

  it("R7-b: a different CNIC is accepted", () => {
    const desk = makeDesk();
    const first = makeFamily({ cnic: "42101-1234567-1" });
    const second = makeFamily({ cnic: "42101-1234567-2" });
    save(desk, first);

    save(desk, second);

    expect(desk.getFamilies()).toHaveLength(2);
  });

  it("R7: two desks keep separate families", () => {
    const firstDesk = makeDesk();
    const secondDesk = makeDesk();
    const input = makeFamily();

    save(firstDesk, input);

    expect(secondDesk.getFamilies()).toHaveLength(0);
    expect(secondDesk.getFamily(input.cnic)).toBeUndefined();
    save(secondDesk, input);
    expect(secondDesk.getFamilies()).toHaveLength(1);
  });
});

describe("R8: status from income per person", () => {
  function statusFor(members: number, income: number): Status {
    const desk = makeDesk();
    const input = makeFamily({ members, income });
    return save(desk, input).status;
  }

  it("R8-a: 1 member, income 8000 is eligible", () => {
    expect(statusFor(1, 8000)).toBe("eligible");
  });

  it("R8-b: 1 member, income 8001 is review", () => {
    expect(statusFor(1, 8001)).toBe("review");
  });

  it("R8-c: 1 member, income 7999 is eligible", () => {
    expect(statusFor(1, 7999)).toBe("eligible");
  });

  it("R8-d: 4 members, income 32000 is eligible", () => {
    expect(statusFor(4, 32000)).toBe("eligible");
  });

  it("R8-e: 4 members, income 32001 is review", () => {
    expect(statusFor(4, 32001)).toBe("review");
  });

  it("R8-f: 4 members, income 48000 is review", () => {
    expect(statusFor(4, 48000)).toBe("review");
  });

  it("R8-g: 4 members, income 48001 is not eligible", () => {
    expect(statusFor(4, 48001)).toBe("not_eligible");
  });

  it("R8-h: 4 members, income 47999 is review", () => {
    expect(statusFor(4, 47999)).toBe("review");
  });

  it("R8-i: 3 members, income 20000 is eligible without rounding", () => {
    expect(statusFor(3, 20000)).toBe("eligible");
  });

  it("R8-j: 3 members, income 24001 is review", () => {
    expect(statusFor(3, 24001)).toBe("review");
  });

  it("R8-k: 20 members, income 240000 is review", () => {
    expect(statusFor(20, 240000)).toBe("review");
  });

  it("R8-l: 20 members, income 240001 is not eligible", () => {
    expect(statusFor(20, 240001)).toBe("not_eligible");
  });
});

describe("R9: CNIC is hidden, phone is shown", () => {
  it("R9-a: maskCnic shows 42101-*******-1", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });

  it("R9-b: the family list view does not contain the full CNIC", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-1234567-1" });
    save(desk, input);

    const list = familyList(desk);

    expect(list).toHaveLength(1);
    expect(JSON.stringify(list)).not.toContain("42101-1234567-1");
    expect(list[0].maskedCnic).toBe("42101-*******-1");
  });

  it("R9-c: the duplicate CNIC message contains no CNIC", () => {
    const desk = makeDesk();
    const first = makeFamily({ cnic: "42101-1234567-1" });
    const second = makeFamily({ cnic: "42101-1234567-1" });
    save(desk, first);

    const error = expectFailure(desk.registerFamily(second));

    expect(error).not.toContain("42101-1234567-1");
    expect(error).not.toContain("4210112345671");
    expect(error).not.toMatch(/\d{5}-\d{7}-\d/);
  });

  it("R9-d: the family list view shows the phone in full", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "03001234567" });
    save(desk, input);

    const list = familyList(desk);

    expect(list).toHaveLength(1);
    expect(list[0].phone).toBe("03001234567");
    expect(JSON.stringify(list)).toContain("03001234567");
  });
});

describe("R10: save nothing and show the first clear message", () => {
  it("R10-a: an invalid phone shows one message and saves nothing", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "0300123456" });

    const error = expectFailure(desk.registerFamily(input));

    expect(error).not.toBe("");
    expect(desk.getFamilies()).toHaveLength(0);
    expect(desk.getFamily(input.cnic)).toBeUndefined();
  });

  it("R10-b: a blank name and 21 members reports the name first", () => {
    const desk = makeDesk();
    const input = makeFamily({ name: "   ", members: 21 });

    const error = expectFailure(desk.registerFamily(input));

    expect(error).toMatch(/name/i);
    expect(desk.getFamilies()).toHaveLength(0);
  });

  it("R10-c: area Saddar and a duplicate phone reports the area first", () => {
    const desk = makeDesk();
    const first = makeFamily({ phone: "03001234567" });
    const second = makeFamily({ area: "Saddar", phone: "03001234567" });
    save(desk, first);

    const error = expectFailure(desk.registerFamily(second));

    expect(error).toMatch(/area/i);
    expect(error).not.toBe("This phone number is already registered");
    expect(desk.getFamilies()).toHaveLength(1);
  });

  it("R10-d: a valid family is saved exactly once and returns its status", () => {
    const desk = makeDesk();
    const input = makeFamily();

    const result = save(desk, input);

    expect(desk.getFamilies()).toHaveLength(1);
    expect(desk.getFamily(input.cnic)?.status).toBe(result.status);
  });

  it("R10: duplicate CNIC is reported before duplicate phone", () => {
    const desk = makeDesk();
    const first = makeFamily({ phone: "03001234567" });
    const second = makeFamily({
      cnic: first.cnic,
      phone: "03001234567",
    });
    save(desk, first);

    const error = expectFailure(desk.registerFamily(second));

    expect(error).not.toBe("This phone number is already registered");
    expect(desk.getFamilies()).toHaveLength(1);
  });
});

describe("E1: corrections recalculate the status", () => {
  it("E1-a: a correction to income 48001 changes the status to not eligible", () => {
    const desk = makeDesk();
    const input = makeFamily({ members: 4, income: 32000 });
    expect(save(desk, input).status).toBe("eligible");

    const corrected = expectSuccess(
      desk.correctFamily(input.cnic, { ...input, income: 48001 }),
    );

    expect(corrected.status).toBe("not_eligible");
    expect(desk.getFamily(input.cnic)?.status).toBe("not_eligible");
    expect(desk.getFamily(input.cnic)?.income).toBe(48001);
  });

  it("E1-b: two corrections keep one family with the last values", () => {
    const desk = makeDesk();
    const input = makeFamily({
      name: "Ali Raza",
      area: "Orangi",
      members: 4,
      income: 20000,
    });
    save(desk, input);

    expectSuccess(
      desk.correctFamily(input.cnic, {
        ...input,
        name: "Ali Raza Khan",
        area: "Lyari",
      }),
    );
    const last = {
      ...input,
      name: "Ali Raza Ahmed",
      area: "Malir",
      members: 8,
      income: 80000,
    };
    expectSuccess(desk.correctFamily(input.cnic, last));

    expect(desk.getFamilies()).toHaveLength(1);
    expect(desk.getFamily(input.cnic)).toMatchObject(last);
    expect(desk.getFamily(input.cnic)?.status).toBe("review");
  });
});

describe("E2: corrections run the same checks", () => {
  it("E2-a: a correction to another family's CNIC is refused", () => {
    const desk = makeDesk();
    const first = makeFamily({ cnic: "42101-1234567-1" });
    const second = makeFamily({ cnic: "42101-7654321-2" });
    save(desk, first);
    save(desk, second);

    expectFailure(
      desk.correctFamily(first.cnic, { ...first, cnic: second.cnic }),
    );

    expect(desk.getFamilies()).toHaveLength(2);
    expect(desk.getFamily(first.cnic)?.cnic).toBe("42101-1234567-1");
    expect(desk.getFamily(second.cnic)?.cnic).toBe("42101-7654321-2");
  });

  it("E2-b: a correction that keeps the family's own CNIC is accepted", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-1234567-1", name: "Ali Raza" });
    save(desk, input);

    expectSuccess(
      desk.correctFamily(input.cnic, { ...input, name: "Sara Khan" }),
    );

    expect(desk.getFamilies()).toHaveLength(1);
    expect(desk.getFamily(input.cnic)?.name).toBe("Sara Khan");
    expect(desk.getFamily(input.cnic)?.cnic).toBe("42101-1234567-1");
  });

  it("E2-c: a correction to another family's phone is refused", () => {
    const desk = makeDesk();
    const first = makeFamily({ phone: "03001234567" });
    const second = makeFamily({ phone: "03001234568" });
    save(desk, first);
    save(desk, second);

    expectFailure(
      desk.correctFamily(second.cnic, { ...second, phone: first.phone }),
    );

    expect(desk.getFamilies()).toHaveLength(2);
    expect(desk.getFamily(second.cnic)?.phone).toBe("03001234568");
  });
});

describe("A1-A2: areas are pre-loaded and can be added", () => {
  it("A1-a: a fresh desk lists the five areas in order", () => {
    const desk = makeDesk();

    expect(desk.getAreas()).toEqual([
      "Naya Nazimabad",
      "Orangi",
      "Korangi",
      "Lyari",
      "Malir",
    ]);
  });

  it("A2-a: adding Baldia appends it to the area list", () => {
    const desk = makeDesk();

    expectSuccess(desk.addArea("Baldia"));

    expect(desk.getAreas()).toEqual([
      "Naya Nazimabad",
      "Orangi",
      "Korangi",
      "Lyari",
      "Malir",
      "Baldia",
    ]);
  });
});

describe("A3: area name rules", () => {
  it("A3-a: adding a blank area is refused", () => {
    const desk = makeDesk();

    expectFailure(desk.addArea("   "));

    expect(desk.getAreas()).toHaveLength(5);
  });

  it("A3-b: adding Orangi is refused", () => {
    const desk = makeDesk();

    expectFailure(desk.addArea("Orangi"));

    expect(desk.getAreas()).toHaveLength(5);
  });

  it("A3-c: adding ' Orangi ' is refused after trimming", () => {
    const desk = makeDesk();

    expectFailure(desk.addArea(" Orangi "));

    expect(desk.getAreas()).toHaveLength(5);
  });

  it("A3-d: adding Orangii is accepted", () => {
    const desk = makeDesk();

    expectSuccess(desk.addArea("Orangii"));

    expect(desk.getAreas()).toHaveLength(6);
    expect(desk.getAreas().at(-1)).toBe("Orangii");
  });
});

describe("A4: added areas are usable", () => {
  it("A4-a: a newly added area works for registration", () => {
    const desk = makeDesk();
    expectSuccess(desk.addArea("Baldia"));
    const input = makeFamily({ area: "Baldia" });

    save(desk, input);

    expect(desk.getFamily(input.cnic)?.area).toBe("Baldia");
  });

  it("A4-b: adding an area does not change a saved family's area", () => {
    const desk = makeDesk();
    const input = makeFamily({ area: "Orangi" });
    save(desk, input);

    expectSuccess(desk.addArea("Baldia"));

    expect(desk.getFamily(input.cnic)?.area).toBe("Orangi");
  });
});

describe("R9: the list view from toFamilyView", () => {
  it("R9-b: toFamilyView masks the CNIC and never contains the full one", () => {
    const desk = makeDesk();
    const input = makeFamily({ cnic: "42101-1234567-1" });
    save(desk, input);

    const view = toFamilyView(desk.getFamilies()[0]);

    expect(view.maskedCnic).toBe("42101-*******-1");
    expect(JSON.stringify(view)).not.toContain("42101-1234567-1");
    expect(view).not.toHaveProperty("cnic");
  });

  it("R9-d: toFamilyView keeps the phone in full", () => {
    const desk = makeDesk();
    const input = makeFamily({ phone: "03001234567" });
    save(desk, input);

    const view = toFamilyView(desk.getFamilies()[0]);

    expect(view.phone).toBe("03001234567");
    expect(JSON.stringify(view)).toContain("03001234567");
  });
});
