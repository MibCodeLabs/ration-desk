"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { deskAction, loadDesk, getMe, type SessionUser } from "@/app/desk-storage";
import { STATUS_LABEL } from "@/app/families/status-label";
import { toFamilyView } from "@/app/families/family-view";
import { formatCnicInput } from "@/app/distribution/distribution-view";
import type { Family, FamilyInput, RationDesk } from "@/lib/ration-desk";

type FormValues = {
  name: string;
  cnic: string;
  phone: string;
  area: string;
  members: string;
  income: string;
};

const EMPTY_FORM: FormValues = {
  name: "",
  cnic: "",
  phone: "",
  area: "",
  members: "",
  income: "",
};

type Message = { ok: boolean; text: string };

function numberOrNaN(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function digitsOnly(value: string, maxLength?: number): string {
  const digits = value.replace(/\D/g, "");
  return typeof maxLength === "number" ? digits.slice(0, maxLength) : digits;
}

function toInput(values: FormValues): FamilyInput {
  return {
    name: values.name,
    cnic: values.cnic,
    phone: values.phone,
    area: values.area,
    members: numberOrNaN(values.members),
    income: numberOrNaN(values.income),
  };
}

export default function FamiliesPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [me, setMe] = useState<SessionUser | null>(null);
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [correcting, setCorrecting] = useState<{
    familyRef?: string;
    cnic?: string;
    maskedCnic: string;
  } | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    void (async () => {
      try {
        const [loaded, user] = await Promise.all([loadDesk(), getMe().catch(() => null)]);
        setDesk(loaded);
        setMe(user);
        setValues((current) => ({ ...current, area: loaded.getAreas()[0] ?? "" }));
      } catch (e) {
        setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not load desk." });
      }
    })();
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Families</h1>
        {message ? <p role={message.ok ? "status" : "alert"}>{message.text}</p> : <p>Loading…</p>}
      </main>
    );
  }

  function update(field: keyof FormValues, value: string) {
    const next =
      field === "cnic"
        ? formatCnicInput(value)
        : field === "phone"
          ? digitsOnly(value, 11)
          : field === "members" || field === "income"
            ? digitsOnly(value)
            : value;
    setValues((current) => ({ ...current, [field]: next }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) {
      return;
    }

    const input: FamilyInput = {
      ...toInput(values),
      cnic:
        correcting && values.cnic.trim() === "" ? (correcting.cnic ?? "") : values.cnic,
    };

    type ActionResult = { ok: true; status: Family["status"] } | { ok: false; error: string };

    const result = correcting
      ? correcting.familyRef
        ? await deskAction<ActionResult>({
            type: "correctFamily",
            familyRef: correcting.familyRef,
            input,
          })
        : await deskAction<ActionResult>({
            type: "correctFamily",
            cnic: correcting.cnic,
            input,
          })
      : await deskAction<ActionResult>({
          type: "registerFamily",
          input,
        });

    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }

    const loaded = await loadDesk();
    setDesk(loaded);
    setCorrecting(null);
    setValues({ ...EMPTY_FORM, area: values.area || loaded.getAreas()[0] || "" });
    setMessage({
      ok: true,
      text: `${correcting ? "Family updated" : "Family saved"}. Status: ${
        STATUS_LABEL[result.status]
      }`,
    });
    refresh((count) => count + 1);
  }

  function startCorrection(family: Family) {
    const view = toFamilyView(family);
    setCorrecting({
      familyRef: view.familyRef,
      cnic: "cnic" in family ? family.cnic : undefined,
      maskedCnic: view.maskedCnic,
    });
    setValues({
      name: family.name,
      cnic: "",
      phone: family.phone,
      area: family.area,
      members: String(family.members),
      income: String(family.income),
    });
    setMessage(null);
  }

  function cancelCorrection() {
    setCorrecting(null);
    setValues({ ...EMPTY_FORM, area: desk?.getAreas()[0] ?? "" });
    setMessage(null);
  }

  return (
    <main>
      <h1>Families</h1>
      <p className="page-description">Add or update family information.</p>

      <section className="card">
      <form onSubmit={submit}>
        <h2>{correcting ? "Correct a family" : "Register a family"}</h2>
        {correcting ? (
          <p>
            Correcting {correcting.maskedCnic}. Leave the CNIC blank to keep it.
          </p>
        ) : null}
        <p>
          <label>
            Head of family
            <br />
            <input
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            CNIC
            <br />
            <input
              value={values.cnic}
              inputMode="numeric"
              maxLength={15}
              placeholder={
                correcting
                  ? `blank keeps ${correcting.maskedCnic}`
                  : "42101-1234567-1"
              }
              onChange={(event) => update("cnic", event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Phone
            <br />
            <input
              value={values.phone}
              placeholder="03001234567"
              inputMode="numeric"
              maxLength={11}
              onChange={(event) => update("phone", event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Area
            <br />
            <select
              value={values.area}
              onChange={(event) => update("area", event.target.value)}
            >
              {desk.getAreas().map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </label>
        </p>
        <p>
          <label>
            Family members
            <br />
            <input
              value={values.members}
              inputMode="numeric"
              onChange={(event) => update("members", event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Monthly income (rupees)
            <br />
            <input
              value={values.income}
              inputMode="numeric"
              onChange={(event) => update("income", event.target.value)}
            />
          </label>
        </p>
        <p>
          <button type="submit">
            {correcting ? "Save correction" : "Save family"}
          </button>
          {correcting ? (
            <button type="button" onClick={cancelCorrection}>
              Cancel
            </button>
          ) : null}
        </p>
      </form>
      </section>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not saved. ${message.text}`}
        </p>
      ) : null}

      <section className="card">
        <h2>Registered families</h2>
        {desk.getFamilies().length === 0 ? (
          <p>No families yet.</p>
        ) : (
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Head of family</th>
                <th>CNIC</th>
                <th>Phone</th>
                <th>Area</th>
                <th>Members</th>
                <th>Income</th>
                <th>Status</th>
                <th> </th>
              </tr>
            </thead>
            <tbody>
              {desk.getFamilies().map((family) => {
                const view = toFamilyView(family);

                return (
                  <tr key={family.phone}>
                    <td>{view.name}</td>
                    <td>{view.maskedCnic}</td>
                    <td>{view.phone}</td>
                    <td>{view.area}</td>
                    <td>{view.members}</td>
                    <td>{view.income}</td>
                    <td>{STATUS_LABEL[view.status]}</td>
                    <td>
                      <button type="button" onClick={() => startCorrection(family)}>
                        Correct
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </section>
    </main>
  );
}
