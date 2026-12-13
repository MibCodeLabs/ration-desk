"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadDesk, saveDesk } from "@/app/desk-storage";
import { STATUS_LABEL } from "@/app/families/status-label";
import { toFamilyView } from "@/app/families/family-view";
import type { FamilyInput, RationDesk } from "@/lib/ration-desk";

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
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [message, setMessage] = useState<Message | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    const loaded = loadDesk();
    setDesk(loaded);
    setValues((current) => ({ ...current, area: loaded.getAreas()[0] ?? "" }));
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Families</h1>
        <p>Loading…</p>
      </main>
    );
  }

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) {
      return;
    }

    const result = desk.registerFamily(toInput(values));

    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }

    saveDesk(desk);
    setValues({ ...EMPTY_FORM, area: values.area });
    setMessage({
      ok: true,
      text: `Family saved. Status: ${STATUS_LABEL[result.status]}`,
    });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Families</h1>

      <form onSubmit={submit}>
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
              placeholder="42101-1234567-1"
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
          <button type="submit">Save family</button>
        </p>
      </form>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not saved. ${message.text}`}
        </p>
      ) : null}

      <section>
        <h2>Registered families</h2>
        {desk.getFamilies().length === 0 ? (
          <p>No families yet.</p>
        ) : (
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
