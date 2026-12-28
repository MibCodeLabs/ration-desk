import { NextResponse } from "next/server";
import { createRationDesk, maskCnic, type DeskData, type FamilyInput } from "@/lib/ration-desk";
import {
  resolveFamilyCnic,
  toSafeDeskData,
  toSafeDistributions,
  toSafeMonthlyReport,
} from "@/app/api/desk-view";
import { DEFAULT_DESK_ID, applyDeskMutation, loadDeskData } from "@/db/desk-db";
import { getCurrentUser, requireVerifiedRole } from "@/lib/auth-server";
import { canAddArea, canAddStock, canCorrectFamily, canDistribute, canRegisterFamily, canRemoveArea, canRenameArea, canViewReport } from "@/lib/auth";

type Action =
  | { type: "registerFamily"; input: FamilyInput }
  | { type: "correctFamily"; familyRef?: string; cnic?: string; input: FamilyInput }
  | { type: "addArea"; name: string }
  | { type: "renameArea"; oldName: string; newName: string }
  | { type: "removeArea"; name: string }
  | { type: "addStock"; item: string; quantity: number }
  | { type: "distribute"; cnic: string; date: string };

type SlipFamily = {
  name: string;
  area: string;
  members: number;
  maskedCnic: string;
};

function authError(auth: { ok: false; status: number; error: string }) {
  return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
}

export async function GET(request: Request) {
  try {
    const current = await getCurrentUser();
    const url = new URL(request.url);
    const view = url.searchParams.get("view");

    // read access for verified users; distribution history also verified
    const auth = requireVerifiedRole(current, ["volunteer", "supervisor", "admin"]);
    if (!auth.ok) return authError(auth);

    const data = await loadDeskData(DEFAULT_DESK_ID);
    const desk = createRationDesk(data as DeskData);

    if (view === "distributions") {
      return NextResponse.json({ ok: true, distributions: toSafeDistributions(desk) });
    }
    if (view === "report") {
      const month = url.searchParams.get("month") || "";
      if (!canViewReport(current!.role)) return NextResponse.json({ ok: false, error: "You do not have access to this action." }, { status: 403 });
      try {
        return NextResponse.json({ ok: true, report: toSafeMonthlyReport(desk.getMonthlyReport(month)) });
      } catch (e) {
        return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Could not generate report" }, { status: 400 });
      }
    }
    return NextResponse.json({ ok: true, data: toSafeDeskData(desk) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load desk data";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Action;
    const current = await getCurrentUser();
    const baseAuth = requireVerifiedRole(current, ["volunteer", "supervisor", "admin"]);
    if (!baseAuth.ok) return authError(baseAuth);

    const role = current!.role;
    const allowed =
      (body.type === "registerFamily" && canRegisterFamily(role)) ||
      (body.type === "correctFamily" && canCorrectFamily(role)) ||
      (body.type === "addArea" && canAddArea(role)) ||
      (body.type === "renameArea" && canRenameArea(role)) ||
      (body.type === "removeArea" && canRemoveArea(role)) ||
      (body.type === "addStock" && canAddStock(role)) ||
      (body.type === "distribute" && canDistribute(role));
    if (!allowed) return NextResponse.json({ ok: false, error: "You do not have access to this action." }, { status: 403 });

    const data = await loadDeskData(DEFAULT_DESK_ID);
    const desk = createRationDesk(data as DeskData);

    let result: unknown;
    switch (body.type) {
      case "registerFamily":
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "registerFamily", input: body.input });
        break;
      case "correctFamily": {
        const familyCnic = resolveFamilyCnic(desk, body.familyRef, body.cnic);
        if (!familyCnic) {
          return NextResponse.json({ ok: false, error: "Family not found" }, { status: 404 });
        }
        const inputCnic =
          typeof body.input.cnic === "string" && body.input.cnic.trim() !== ""
            ? body.input.cnic
            : familyCnic;
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "correctFamily", cnic: familyCnic, input: { ...body.input, cnic: inputCnic } });
        break;
      }
      case "addArea":
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "addArea", name: body.name });
        break;
      case "renameArea":
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "renameArea", oldName: body.oldName, newName: body.newName });
        break;
      case "removeArea":
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "removeArea", name: body.name });
        break;
      case "addStock":
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "addStock", item: body.item as any, quantity: body.quantity });
        break;
      case "distribute": {
        result = await applyDeskMutation(DEFAULT_DESK_ID, { type: "distribute", cnic: body.cnic, date: body.date });
        if ((result as { ok?: boolean }).ok) {
          const family = desk.getFamilies().find((saved) => saved.cnic === body.cnic);
          (result as { family?: SlipFamily }).family = family
            ? {
                name: family.name,
                area: family.area,
                members: family.members,
                maskedCnic: maskCnic(family.cnic),
              }
            : undefined;
        }
        break;
      }
      default:
        return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save desk data";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
