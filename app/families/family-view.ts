import type { Family, Status } from "@/lib/ration-desk";

/** What the Families list renders: the CNIC is masked and the phone is shown in full. */
export type FamilyView = {
  name: string;
  maskedCnic: string;
  phone: string;
  area: string;
  members: number;
  income: number;
  status: Status;
};

/** Turns a saved family into the list view. The full CNIC never reaches the list. */
export function toFamilyView(family: Family): FamilyView {
  throw new Error("Not built yet");
}
