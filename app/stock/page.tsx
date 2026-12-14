"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadDesk, saveDesk } from "@/app/desk-storage";
import { toStockRows } from "@/app/stock/stock-view";
import type { RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

function numberOrNaN(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

export default function StockPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [item, setItem] = useState("flour");
  const [quantity, setQuantity] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    setDesk(loadDesk());
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Stock</h1>
        <p>Loading…</p>
      </main>
    );
  }

  const rows = toStockRows(desk.getStock(), desk.getLowStockItems());

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) {
      return;
    }

    const result = desk.addStock(item, numberOrNaN(quantity));

    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }

    saveDesk(desk);
    setQuantity("");
    setMessage({ ok: true, text: "Stock added." });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Stock</h1>
      <p>Quantities are whole units. A warning does not stop a handout.</p>

      <section>
        <h2>Current stock</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Unit</th>
              <th>Quantity</th>
              <th>Warning</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.item}>
                <td>{row.label}</td>
                <td>{row.unit}</td>
                <td>{row.quantity}</td>
                <td>{row.low ? "Running low" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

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
              onChange={(event) => setQuantity(event.target.value)}
            />
          </label>
        </p>
        <p>
          <button type="submit">Add stock</button>
        </p>
      </form>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not added. ${message.text}`}
        </p>
      ) : null}
    </main>
  );
}
