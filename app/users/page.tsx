"use client";

import { useEffect, useState } from "react";
import { listUsers, updateUser, getMe } from "@/app/desk-storage";

type User = { id: number; email: string; role: "volunteer" | "supervisor" | "admin"; status: "verified" | "unverified" };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState("");
  const [meId, setMeId] = useState<number | null>(null);

  async function refresh() {
    try {
      const me = await getMe();
      setMeId(me?.id ?? null);
      const result = await listUsers();
      if (!result.ok) { setMessage(result.error || "Could not load users."); return; }
      setUsers(result.users || []);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load users.");
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function act(userId: number, patch: Partial<Pick<User, "role" | "status">>) {
    setMessage("");
    const result = await updateUser({ userId, ...patch });
    if (!result.ok) { setMessage(result.error || "Could not update user."); return; }
    setMessage("User updated.");
    await refresh();
  }

  return (
    <main>
      <h1>Users</h1>
      <p className="page-description">Manage user verification and roles. Admin only.</p>
      {message ? <p role={message.includes("Could not") || message.includes("cannot") ? "alert" : "status"}>{message}</p> : null}
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.email}{meId === u.id ? " (you)" : ""}</td>
                  <td>{u.role}</td>
                  <td>{u.status}</td>
                  <td className="actions-cell">
                    {u.status === "unverified" ? <button type="button" onClick={() => act(u.id, { status: "verified" })}>Verify</button> : <button type="button" className="secondary-button" onClick={() => act(u.id, { status: "unverified" })}>Unverify</button>}
                    <button type="button" className="secondary-button" onClick={() => act(u.id, { role: "volunteer" })}>Make volunteer</button>
                    <button type="button" className="secondary-button" onClick={() => act(u.id, { role: "supervisor" })}>Make supervisor</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
