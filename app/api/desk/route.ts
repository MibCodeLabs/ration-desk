import { NextResponse } from "next/server";
import { createRationDesk, type DeskData, type FamilyInput } from "@/lib/ration-desk";
import { DEFAULT_DESK_ID, loadDeskData, saveDeskData } from "@/db/desk-db";

type Action =
  | { type: "registerFamily"; input: FamilyInput }
  | { type: "correctFamily"; cnic: string; input: FamilyInput }
  | { type: "addArea"; name: string }
  | { type: "renameArea"; oldName: string; newName: string }
  | { type: "addStock"; item: string; quantity: number }
  | { type: "distribute"; cnic: string; date: string };

export async function GET() {
  try {
    const data = await loadDeskData(DEFAULT_DESK_ID);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load desk data";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Action;
    const data = await loadDeskData(DEFAULT_DESK_ID);
    const desk = createRationDesk(data as DeskData);

    let result: unknown;
    switch (body.type) {
      case "registerFamily":
        result = desk.registerFamily(body.input);
        break;
      case "correctFamily":
        result = desk.correctFamily(body.cnic, body.input);
        break;
      case "addArea":
        result = desk.addArea(body.name);
        break;
      case "renameArea":
        result = desk.renameArea(body.oldName, body.newName);
        break;
      case "addStock":
        result = desk.addStock(body.item, body.quantity);
        break;
      case "distribute":
        result = desk.distribute(body.cnic, body.date);
        break;
      default:
        return NextResponse.json({ ok: false, error: "Unknown action" }, { status: 400 });
    }

    if ((result as { ok?: boolean }).ok) {
      await saveDeskData(desk.getData(), DEFAULT_DESK_ID);
    }

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save desk data";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
