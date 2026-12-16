"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { loadReport, loadDesk } from "@/app/desk-storage";
import {
  reportFilename,
  toCsv,
  toMissedFamilyRows,
  toReportMonth,
  toReportRows,
} from "@/app/monthly-report/report-view";
import type { RationDesk } from "@/lib/ration-desk";
import type { SafeMonthlyReport } from "@/app/api/desk-view";

type Message = { ok: boolean; text: string };

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, index) => String(CURRENT_YEAR - index));
const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function MonthlyReportPage() {
  const [desk, setDesk] = useState<RationDesk | null>(null);
  const [year, setYear] = useState("");
  const [monthNumber, setMonthNumber] = useState("");
  const [reportMonth, setReportMonth] = useState<string | null>(null);
  const [report, setReport] = useState<SafeMonthlyReport | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    void (async () => {
      try { setDesk(await loadDesk()); } catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not load desk." }); }
    })();
  }, []);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const selected = toReportMonth(year, monthNumber);
      const result = await loadReport(selected);
      if (!result.ok || !result.report) {
        setReport(null);
        setReportMonth(null);
        setMessage({ ok: false, text: (result as { error?: string }).error || "Could not generate report." });
        return;
      }
      const loaded = await loadDesk().catch(() => null);
      if (loaded) setDesk(loaded);
      setReport(result.report as SafeMonthlyReport);
      setReportMonth(selected);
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
    if (!report || !desk || !reportMonth) {
      return;
    }
    const missedRows = toMissedFamilyRows(report, desk);
    const csv = toCsv(report, missedRows, reportMonth);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = reportFilename(reportMonth);
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const rows = report && reportMonth ? toReportRows(report, reportMonth) : null;
  const missedRows = report && desk ? toMissedFamilyRows(report, desk) : [];

  return (
    <main>
      <h1>Monthly report</h1>
      <p className="page-description">Generate and download a monthly distribution report.</p>

      <section className="card">
      <form onSubmit={generate}>
        <h2>Generate report</h2>
        <p>
          <label>
            Year
            <br />
            <select value={year} onChange={(event) => setYear(event.target.value)}>
              <option value="">Choose year</option>
              {YEARS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          {" "}
          <label>
            Month
            <br />
            <select value={monthNumber} onChange={(event) => setMonthNumber(event.target.value)}>
              <option value="">Choose month</option>
              {MONTHS.map((value) => <option key={value} value={value}>{MONTH_NAMES[Number(value) - 1]}</option>)}
            </select>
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

      {rows ? (
        <section className="card">
          <h2>Report for {rows.summary.month}</h2>
          <p>Families served: {rows.summary.familiesServed}</p>
          <p>
            <button type="button" onClick={download}>
              Download report CSV
            </button>
          </p>

          <h3>By area</h3>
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

          <h3>Stock used</h3>
          <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Used</th>
              </tr>
            </thead>
            <tbody>
              {rows.itemsUsed.map((row) => (
                <tr key={row.item}>
                  <td>{row.item}</td>
                  <td>{row.quantityUsed} {row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <h3>Eligible families not served</h3>
          {missedRows.length === 0 ? (
            <p>None.</p>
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
