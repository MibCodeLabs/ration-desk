import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Ration Desk</h1>
      <p>Register families, keep their details correct, manage the desk&apos;s areas, and track food stock.</p>
      <ul>
        <li>
          <Link href="/families">Families</Link>
        </li>
        <li>
          <Link href="/areas">Areas</Link>
        </li>
        <li>
          <Link href="/stock">Stock</Link>
        </li>
        <li>
          <Link href="/distribution">Distribution</Link>
        </li>
        <li>
          <Link href="/monthly-report">Monthly report</Link>
        </li>
      </ul>
    </main>
  );
}
