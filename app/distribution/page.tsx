"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { deskAction, loadDesk, loadDistributions } from "@/app/desk-storage";
import {
  escapeHtml,
  formatCnicInput,
  maskFamilyCnic,
  packageSizeForMembers,
  toAllPackageSizes,
  toPackageRows,
  todayIso,
} from "@/app/distribution/distribution-view";
import { toStockRows } from "@/app/stock/stock-view";
import type { Item, RationDesk } from "@/lib/ration-desk";
import type { SafeDistributionRecord } from "@/app/api/desk-view";

type Message = { ok: boolean; text: string };
type SlipFamily = { name: string; area: string; members: number; maskedCnic: string };

type Success = {
  slip: string;
  familyName: string;
  maskedCnic: string;
  area: string;
  members: number;
  package: Record<Item, number>;
  date: string;
};

export default function DistributionPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [success, setSuccess] = useState<Success | null>(null);
  const [history, setHistory] = useState<SafeDistributionRecord[]>([]);
  const [, refresh] = useState(0);

  async function reload() {
    try {
      const loaded = await loadDesk();
      setDesk(loaded);
      try {
        setHistory(await loadDistributions());
      } catch {
        // history may be unavailable; distribution can still work
      }
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not load desk." });
    }
  }

  useEffect(() => {
    setDate(todayIso());
    void reload();
  }, []);

  function printSlip(slip: { slip: string; date: string; name: string; maskedCnic: string; area: string; members: number; package: Record<Item, number> }) {
    const rows = toPackageRows(slip.package).map((r) => `<tr><td>${r.label}</td><td>${r.amount}</td></tr>`).join("");
    const date = escapeHtml(slip.date);
    const name = escapeHtml(slip.name);
    const maskedCnic = escapeHtml(slip.maskedCnic);
    const area = escapeHtml(slip.area);
    const size = packageSizeForMembers(slip.members) === "small" ? "Small" : "Large";
    const html = `<!doctype html><html><head><title>Slip ${escapeHtml(slip.slip)}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #ccc;padding:8px;text-align:left}h1{margin:0 0 8px}</style></head><body>
      <h1>Ration Slip ${escapeHtml(slip.slip)}</h1>
      <p><strong>Date:</strong> ${date}</p>
      <p><strong>Family:</strong> ${name}</p>
      <p><strong>CNIC:</strong> ${maskedCnic}</p>
      <p><strong>Area:</strong> ${area}</p>
      <p><strong>Members:</strong> ${slip.members} (${size} package)</p>
      <table><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=()=>{window.print();}</script></body></html>`;
    const win = window.open("", "_blank", "width=700,height=800");
    if (!win) return;
    win.document.write(html);
    win.document.close();
  }

  if (!desk) {
    return <main><h1>Distribution</h1>{message ? <p role={message.ok ? "status" : "alert"}>{message.text}</p> : <p>Loading…</p>}</main>;
  }

  const stockRows = toStockRows(desk.getStock(), desk.getLowStockItems());
  const packageSizes = toAllPackageSizes();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) return;

    const result = await deskAction<{ ok: true; slip: string; package: Record<Item, number>; family?: SlipFamily } | { ok: false; error: string }>({ type: "distribute", cnic, date });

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
    const family = result.family;
    const rec = { slip: result.slip, familyName: family?.name ?? "", maskedCnic: family?.maskedCnic ?? maskFamilyCnic(cnic), area: family?.area ?? "", members: family?.members ?? 0, package: result.package, date };
    setSuccess(rec);
    setMessage({ ok: true, text: `Ration given. Slip ${result.slip}.` });
    try { setHistory(await loadDistributions()); } catch {}
    refresh((count) => count + 1);
  }

  return (
    <main>
      <h1>Distribution</h1>
      <p className="page-description">Give ration to an eligible family. The full CNIC is never shown in the result.</p>

      <section className="card">
      <form onSubmit={submit}>
        <h2>Give ration</h2>
        <p><label>CNIC<br /><input value={cnic} placeholder="42101-1234567-1" onChange={(event) => setCnic(formatCnicInput(event.target.value))} /></label></p>
        <p><label>Date (YYYY-MM-DD)<br /><input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></p>
        <p><button type="submit">Give ration</button></p>
      </form>
      </section>

      {message ? <p role={message.ok ? "status" : "alert"}>{message.ok ? message.text : `Not given. ${message.text}`}</p> : null}

      <section className="card">
        <h2>Package sizes</h2>
        {packageSizes.map((size) => (
          <div key={size.size}>
            <h3>{size.label}</h3>
            <div className="table-wrap"><table><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>
              {size.rows.map((row) => (<tr key={row.item}><td>{row.label}</td><td>{row.amount}</td></tr>))}
            </tbody></table></div>
          </div>
        ))}
      </section>

      {success ? (
        <section className="card">
          <h2>Slip {success.slip}</h2>
          <p>Date: {success.date}</p>
          <p>Family: {success.familyName}</p>
          <p>CNIC: {success.maskedCnic}</p>
          <p>Area: {success.area}</p>
          <p>Members: {success.members}</p>
          <p>Package: {packageSizeForMembers(success.members) === "small" ? "Small (1 to 4 members)" : "Large (5 or more members)"}</p>
          <p><button type="button" onClick={() => printSlip({ slip: success.slip, date: success.date, name: success.familyName, maskedCnic: success.maskedCnic, area: success.area, members: success.members, package: success.package })}>Print slip</button></p>
          <div className="table-wrap"><table><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody>
            {toPackageRows(success.package).map((row) => (<tr key={row.item}><td>{row.label}</td><td>{row.amount}</td></tr>))}
          </tbody></table></div>
        </section>
      ) : null}

      <section className="card">
        <h2>Past slips / history (reprint)</h2>
        {history.length === 0 ? <p className="muted">No distributions yet.</p> : (
          <div className="table-wrap"><table><thead><tr><th>Slip</th><th>Date</th><th>Name</th><th>CNIC</th><th>Area</th><th>Members</th><th>Action</th></tr></thead><tbody>
            {history.map((r) => (
              <tr key={r.slip}>
                <td>{r.slip}</td><td>{r.date}</td><td>{r.name}</td><td>{r.maskedCnic}</td><td>{r.area}</td><td>{r.members}</td>
                <td><button type="button" className="secondary-button" onClick={() => printSlip(r)}>Print / reprint</button></td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </section>

      <section className="card">
        <h2>Current stock</h2>
        <div className="table-wrap">
        <table>
          <thead><tr><th>Item</th><th>Unit</th><th>Quantity</th><th>Status</th></tr></thead>
          <tbody>
            {stockRows.map((row) => (
              <tr key={row.item} className={row.low ? "low-stock-row" : undefined} title={row.low ? "Running low" : undefined}>
                <td>{row.label}</td><td>{row.unit}</td><td>{row.quantity}</td>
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
