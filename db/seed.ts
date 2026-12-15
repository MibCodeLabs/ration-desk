import "dotenv/config";
import { createRationDesk, type FamilyInput } from "../lib/ration-desk";
import { DEFAULT_DESK_ID, ensureDesk, saveDeskData } from "./desk-db";

const SAMPLE_FAMILIES: FamilyInput[] = [
  { name: "Sample Family One", cnic: "10000-0000001-1", phone: "03000000001", area: "Naya Nazimabad", members: 4, income: 20000 },
  { name: "Sample Family Two", cnic: "10000-0000002-2", phone: "03000000002", area: "Orangi", members: 6, income: 30000 },
  { name: "Sample Review Family", cnic: "10000-0000003-3", phone: "03000000003", area: "Korangi", members: 2, income: 22000 },
];

async function main() {
  const deskId = process.env.DESK_ID?.trim() || DEFAULT_DESK_ID;
  await ensureDesk(deskId);

  const desk = createRationDesk({
    areas: ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"],
    stock: { flour: 50, rice: 30, sugar: 10, oil: 10, daal: 10 },
    families: [],
    distributions: [],
    nextSlip: 1,
  });

  for (const family of SAMPLE_FAMILIES) {
    const result = desk.registerFamily(family);
    if (!result.ok) {
      throw new Error(`Seed family failed: ${result.error}`);
    }
  }

  // Clearly identified made-up sample distribution
  desk.distribute("10000-0000001-1", "2026-12-05");

  await saveDeskData(desk.getData(), deskId);
  console.log(`Seeded desk "${deskId}" with baseline + sample/demo data (made-up values).`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
