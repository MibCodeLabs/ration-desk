"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { deskAction, loadDesk } from "@/app/desk-storage";
import {
  formatCnicInput,
  maskFamilyCnic,
  toAllPackageSizes,
  toPackageRows,
} from "@/app/distribution/distribution-view";
import { toStockRows } from "@/app/stock/stock-view";
import type { Item, RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

type Success = {
  slip: string;
  familyName: string;
  maskedCnic: string;
  area: string;
  members: number;
  package: Record<Item, number>;
};

export default function DistributionPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [, refresh] = useState(0);

  useEffect(() => {
    void (async () => { setDesk(await loadDesk()); })();
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Distribution</h1>
        <p>Loading…</p>
      </main>
    );
  }

  const stockRows = toStockRows(desk.getStock(), desk.getLowStockItems());
  const packageSizes = toAllPackageSizes();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) return;

    const result = await deskAction<{ ok: true; slip: string; package: Record<Item, number> } | { ok: false; error: string }>({ type: "distribute", cnic, date });

    if (!result.ok) {
      const loaded = await loadDesk().catch(() => null);
      if (loaded) setDesk(loaded);
      setSuccess(null);
      setMessage({ ok: false, text: result.error });
      refresh((count) => count + 1);
      return;
    }

    const loaded = await loadDesk();
    setDesk(loaded);
    const family = loaded.getFamily(cnic);
    setSuccess({
      slip: result.slip,
      familyName: family?.name ?? "",
      maskedCnic: maskFamilyCnic(cnic),
      area: family?.area ?? "",
      members: family?.members ?? 0,
      package: result.package,
    });
    setMessage({ ok: true, text: `Ration given. Slip ${result.slip}.` });
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Distribution</h1>
      <p className="page-description">Give ration to an eligible family. The full CNIC is never shown in the result.</p>

      <section className="card">
      <form onSubmit={submit}>
        <h2>Give ration</h2>
        <p>
          <label>
            CNIC
            <br />
            <input
              value={cnic}
              placeholder="4210112345671"
              onChange={(event) => setCnic(formatCnicInput(event.target.value))}
            />
          </label>
        </p>
        <p>
          <label>
            Date (YYYY-MM-DD)
            <br />
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
        </p>
        <p>
          <button type="submit">Give ration</button>
        </p>
      </form>
      </section>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Not given. ${message.text}`}
        </p>
      ) : null}

      <section className="card">
        <h2>Package sizes</h2>
        {packageSizes.map((size) => (
          <div key={size.size}>
            <h3>{size.label}</h3>
            <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {size.rows.map((row) => (
                  <tr key={row.item}>
                    <td>{row.label}</td>
                    <td>{row.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        ))}
      </section>

      {success ? (
        <section className="card">
          <h2>Slip {success.slip}</h2>
          <p>Family: {success.familyName}</p>
          <p>CNIC: {success.maskedCnic}</p>
          <p>Area: {success.area}</p>
          <p>Members: {success.members}</p>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {toPackageRows(success.package).map((row) => (
                <tr key={row.item}>
                  <td>{row.label}</td>
                  <td>{row.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>
      ) : null}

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
            {stockRows.map((row) => (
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
    </main>
  );
}
