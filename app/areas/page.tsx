"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadDesk, saveDesk } from "@/app/desk-storage";
import type { RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

export default function AreasPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    setDesk(loadDesk());
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Areas</h1>
        <p>Loading…</p>
      </main>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) {
      return;
    }

    const result = desk.addArea(name);

    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }

    saveDesk(desk);
    setName("");
    setMessage({ ok: true, text: "Area added." });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Areas</h1>

      <form onSubmit={submit}>
        <p>
          <label>
            New area
            <br />
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="submit">Add area</button>
        </p>
      </form>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not added. ${message.text}`}
        </p>
      ) : null}

      <section>
        <h2>Areas in use</h2>
        <ol>
          {desk.getAreas().map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
