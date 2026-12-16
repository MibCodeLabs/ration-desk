export default function PendingPage() {
  return (
    <main>
      <h1>Account pending verification</h1>
      <p className="page-description">Your account is registered but not verified yet. You cannot use desk features until an admin verifies your account.</p>
      <section className="card">
        <p role="status">No access. Please contact an admin to verify your account.</p>
      </section>
    </main>
  );
}
