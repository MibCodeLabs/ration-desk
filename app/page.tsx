import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Ration Desk</h1>
      <p>Register families, keep their details correct, and manage the desk&apos;s areas.</p>
      <ul>
        <li>
          <Link href="/families">Families</Link>
        </li>
        <li>
          <Link href="/areas">Areas</Link>
        </li>
      </ul>
    </main>
  );
}
