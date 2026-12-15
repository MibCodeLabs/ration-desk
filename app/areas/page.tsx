"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadDesk, saveDesk } from "@/app/desk-storage";
import type { RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

export default function AreasPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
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

  function startRename(area: string) {
    setRenaming(area);
    setRenameValue(area);
    setMessage(null);
  }

  function submitRename(event: FormEvent<HTMLFormElement>, oldName: string) {
    event.preventDefault();
    if (!desk) return;
    const fn = (desk as unknown as { renameArea?: (oldName: string, newName: string) => { ok: boolean; error?: string } }).renameArea;
    if (!fn) {
      setMessage({ ok: false, text: "Rename is not available." });
      return;
    }
    const result = fn(oldName, renameValue);
    if (!result.ok) {
      setMessage({ ok: false, text: result.error || "Could not rename area." });
      return;
    }
    saveDesk(desk);
    setRenaming(null);
    setRenameValue("");
    setMessage({ ok: true, text: "Area updated." });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Areas</h1>
      <p className="page-description">Manage area names used for family registration.</p>

      <section className="card">
      <form onSubmit={submit}>
        <h2>Add area</h2>
        <p>
          <label>
            New area
            <br />
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
        </p>
        <p>
          <button type="submit">Add area</button>
        </p>
      </form>
      </section>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not added. ${message.text}`}
        </p>
      ) : null}

      <section className="card">
        <h2>Areas in use</h2>
        <ul className="area-list">
          {desk.getAreas().map((area) => (
            <li key={area} className="area-row">
              {renaming === area ? (
                <form className="inline-form" onSubmit={(event) => submitRename(event, area)}>
                  <label>
                    <span className="sr-only">Rename {area}</span>
                    <input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
                  </label>
                  <button type="submit">Save</button>
                  <button type="button" onClick={() => { setRenaming(null); setRenameValue(""); }}>Cancel</button>
                </form>
              ) : (
                <>
                  <span>{area}</span>
                  <button type="button" className="secondary-button" onClick={() => startRename(area)}>Rename</button>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
