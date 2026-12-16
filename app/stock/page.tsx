"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { deskAction, loadDesk } from "@/app/desk-storage";
import { toStockRows } from "@/app/stock/stock-view";
import type { RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

function numberOrNaN(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}
function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export default function StockPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [item, setItem] = useState("flour");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    void (async () => {
      try { setDesk(await loadDesk()); }
      catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not load desk." }); }
    })();
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Stock</h1>
        {message ? <p role={message.ok ? "status" : "alert"}>{message.text}</p> : <p>Loading…</p>}
      </main>
    );
  }

  const rows = toStockRows(desk.getStock(), desk.getLowStockItems());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) return;
    const result = await deskAction<{ ok: boolean; error?: string }>({ type: "addStock", item, quantity: numberOrNaN(quantity) });
    if (!result.ok) {
      setMessage({ ok: false, text: result.error || "Could not add stock." });
      return;
    }
    setDesk(await loadDesk());
    setQuantity("");
    setMessage({ ok: true, text: "Stock added." });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Stock</h1>
      <p className="page-description">View current stock, see low items, and add stock. Quantities are whole units. Low stock is shown but does not block distribution.</p>

      <section className="card">
        <h2>Current stock</h2>
        <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Unit</th>
              <th>Quantity</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.item} className={row.low ? "low-stock-row" : undefined} title={row.low ? "Running low" : undefined}>
                <td>{row.label}</td>
                <td>{row.unit}</td>
                <td>{row.quantity}</td>
                <td>{row.low ? <span className="low-stock-label" title="Running low">Running low</span> : <span className="muted">OK</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>

      <section className="card">
      <form onSubmit={submit}>
        <h2>Add stock</h2>
        <p>
          <label>
            Item
            <br />
            <select
              value={item}
              onChange={(event) => setItem(event.target.value)}
            >
              {rows.map((row) => (
                <option key={row.item} value={row.item}>
                  {row.label}
                </option>
              ))}
            </select>
          </label>
        </p>
        <p>
          <label>
            Quantity
            <br />
            <input
              value={quantity}
              inputMode="numeric"
              placeholder="1"
              onChange={(event) => setQuantity(event.target.value.replace(/\D/g, ""))}
            />
          </label>
        </p>
        <p>
          <button type="submit">Add stock</button>
        </p>
      </form>
      </section>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not added. ${message.text}`}
        </p>
      ) : null}
    </main>
  );
}
