import Link from "next/link";

export default function NoAccessPage() {
  return (
    <main>
      <h1>No access</h1>
      <p className="page-description">You do not have access to this page.</p>
      <section className="card">
        <p role="status">Ask an admin to update your role if this is unexpected.</p>
        <p><Link href="/">Return to the desk home</Link></p>
      </section>
    </main>
  );
}
