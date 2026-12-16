import { maskCnic } from "@/lib/ration-desk";
import type { SafeFamily } from "@/app/api/desk-view";
import type { Family, Status } from "@/lib/ration-desk";

type FamilyLike = Family | SafeFamily;

/** What the Families list renders: the CNIC is masked and the phone is shown in full. */
export type FamilyView = {
  name: string;
  maskedCnic: string;
  phone: string;
  area: string;
  members: number;
  income: number;
  status: Status;
  familyRef?: string;
};

function maskedCnicFor(family: FamilyLike): string {
  return "maskedCnic" in family ? family.maskedCnic : maskCnic(family.cnic);
}

/** Turns a saved or browser-safe family into the list view. No full CNIC is returned. */
export function toFamilyView(family: FamilyLike): FamilyView {
  const view: FamilyView = {
    name: family.name,
    maskedCnic: maskedCnicFor(family),
    phone: family.phone,
    area: family.area,
    members: family.members,
    income: family.income,
    status: family.status,
  };

  if ("familyRef" in family) {
    view.familyRef = family.familyRef;
  }

  return view;
}
