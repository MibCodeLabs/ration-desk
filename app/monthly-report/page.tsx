"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadDesk, saveDesk } from "@/app/desk-storage";
import {
  reportFilename,
  toCsv,
  toMissedFamilyRows,
  toReportRows,
} from "@/app/monthly-report/report-view";
import type { MonthlyReport, RationDesk } from "@/lib/ration-desk";

type Message = { ok: boolean; text: string };

export default function MonthlyReportPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [month, setMonth] = useState("");
  const [reportMonth, setReportMonth] = useState<string | null>(null);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    setDesk(loadDesk());
  }, []);

  if (!desk) {
    return (
      <main>
        <h1>Monthly report</h1>
        <p>Loading…</p>
      </main>
    );
  }

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!desk) {
      return;
    }

    try {
      const next = desk.getMonthlyReport(month);
      // saveDesk keeps storage in sync with the desk object (no new data, but harmless).
      saveDesk(desk);
      setReport(next);
      setReportMonth(month);
      setMessage(null);
    } catch (error) {
      const text =
        error instanceof Error && error.message.trim() !== ""
          ? error.message
          : "Month could not be used. Please check it and try again.";
      setReport(null);
      setReportMonth(null);
      setMessage({ ok: false, text });
    }
  }

  function download() {
    if (!report || !reportMonth || !desk) {
      return;
    }
    try {
      const missedRows = toMissedFamilyRows(report, desk);
      const csv = toCsv(report, missedRows, reportMonth);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = reportFilename(reportMonth);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      const text =
        error instanceof Error && error.message.trim() !== ""
          ? error.message
          : "Report could not be downloaded. Please try again.";
      setMessage({ ok: false, text });
      setReport(null);
      setReportMonth(null);
    }
  }

  const rows = report && reportMonth ? toReportRows(report, reportMonth) : null;
  const missedRows = report && desk ? toMissedFamilyRows(report, desk) : [];

  return (
    <main>
      <h1>Monthly report</h1>
      <p className="page-description">Generate and download a monthly distribution report. See how many families were helped, what was used, and who still needs ration.</p>

      <section className="card">
      <form onSubmit={generate}>
        <p>
          <label>
            Month (YYYY-MM)
            <br />
            <input
              type="month"
              value={month}
              placeholder="2026-12"
              onChange={(event) => setMonth(event.target.value)}
            />
          </label>
        </p>
        <p>
          <button type="submit">Generate report</button>
        </p>
      </form>
      </section>

      {message ? (
        <p role={message.ok ? "status" : "alert"}>
          {message.ok ? message.text : `Could not show report. ${message.text}`}
        </p>
      ) : null}

      {report && rows && reportMonth ? (
        <section className="card">
          <h2>Report for {rows.summary.month}</h2>
          <p>Families served: {rows.summary.familiesServed}</p>
          <p>
            <button type="button" onClick={download}>
              Download CSV
            </button>
          </p>

          <h3>Families served by area</h3>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Area</th>
                <th>Families served</th>
              </tr>
            </thead>
            <tbody>
              {rows.byArea.map((row) => (
                <tr key={row.area}>
                  <td>{row.area}</td>
                  <td>{row.familiesServed}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <h3>Items used</h3>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Quantity used</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {rows.itemsUsed.map((row) => (
                <tr key={row.item}>
                  <td>{row.item}</td>
                  <td>{row.quantityUsed}</td>
                  <td>{row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <h3>Eligible families who did not get ration</h3>
          {missedRows.length === 0 ? (
            <p>No eligible families missed ration in this month.</p>
          ) : (
            <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>CNIC</th>
                  <th>Area</th>
                  <th>Phone</th>
                </tr>
              </thead>
              <tbody>
                {missedRows.map((row) => (
                  <tr key={`${row.cnic}-${row.phone}`}>
                    <td>{row.name}</td>
                    <td>{row.cnic}</td>
                    <td>{row.area}</td>
                    <td>{row.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </section>
      ) : null}
    </main>
  );
}
