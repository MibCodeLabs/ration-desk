"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { deskAction, loadDesk, getMe, type SessionUser } from "@/app/desk-storage";
import type { RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

export default function AreasPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [me, setMe] = useState<SessionUser | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    void (async () => {
      try {
        const [loaded, user] = await Promise.all([loadDesk(), getMe().catch(() => null)]);
        setDesk(loaded); setMe(user);
      } catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not load desk." }); }
    })();
  }, []);

  if (!desk) return <main><h1>Areas</h1>{message ? <p role={message.ok ? "status" : "alert"}>{message.text}</p> : <p>Loading…</p>}</main>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) return;
    const result = await deskAction<{ ok: boolean; error?: string }>({ type: "addArea", name });
    if (!result.ok) { setMessage({ ok: false, text: result.error || "Could not add area." }); return; }
    setDesk(await loadDesk());
    setName("");
    setMessage({ ok: true, text: "Area added." });
    refresh((c) => c + 1);
  }

  function startRename(area: string) { setRenaming(area); setRenameValue(area); setMessage(null); }

  async function submitRename(event: FormEvent<HTMLFormElement>, oldName: string) {
    event.preventDefault();
    if (!desk) return;
    const result = await deskAction<{ ok: boolean; error?: string }>({ type: "renameArea", oldName, newName: renameValue });
    if (!result.ok) { setMessage({ ok: false, text: result.error || "Could not rename area." }); return; }
    setDesk(await loadDesk());
    setRenaming(null); setRenameValue(""); setMessage({ ok: true, text: "Area updated." }); refresh((c) => c + 1);
  }

  async function removeArea(name: string) {
    if (!desk) return;
    const result = await deskAction<{ ok: boolean; error?: string }>({ type: "removeArea", name });
    if (!result.ok) { setMessage({ ok: false, text: result.error || "Could not remove area." }); return; }
    setDesk(await loadDesk());
    setMessage({ ok: true, text: "Area removed." }); refresh((c) => c + 1);
  }

  return (
    <main>
      <h1>Areas</h1>
      <p className="page-description">Manage area names used for family registration.</p>

      <section className="card">
      <form onSubmit={submit}>
        <h2>Add area</h2>
        <p><label>New area<br /><input value={name} onChange={(event) => setName(event.target.value)} /></label></p>
        <p><button type="submit">Add area</button></p>
      </form>
      </section>

      {message ? <p role={message.ok ? "status" : "alert"}>{message.ok ? message.text : `Not added. ${message.text}`}</p> : null}

      <section className="card">
        <h2>Areas in use</h2>
        <ul className="area-list">
          {desk.getAreas().map((area) => (
            <li key={area} className="area-row">
              {renaming === area ? (
                <form className="inline-form" onSubmit={(event) => submitRename(event, area)}>
                  <label><span className="sr-only">Rename {area}</span><input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></label>
                  <button type="submit">Save</button>
                  <button type="button" onClick={() => { setRenaming(null); setRenameValue(""); }}>Cancel</button>
                </form>
              ) : (
                <>
                  <span>{area}</span>
                  <span className="inline-actions">
                    {me && (me.role === "supervisor" || me.role === "admin") ? <button type="button" className="secondary-button" onClick={() => startRename(area)}>Rename</button> : null}
                    {me && (me.role === "supervisor" || me.role === "admin") ? <button type="button" className="secondary-button danger" onClick={() => removeArea(area)}>Remove</button> : null}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
