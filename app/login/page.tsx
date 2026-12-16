"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/app/desk-storage";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      const result = await login(email, password);
      if (!result.ok) {
        setMessage(result.error || "Could not sign in.");
        return;
      }
      if (result.user?.status === "unverified") {
        router.push("/pending");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not sign in.");
    }
  }

  return (
    <main>
      <h1>Sign in</h1>
      <p className="page-description">Sign in to use Ration Desk.</p>
      <section className="card">
        <form onSubmit={onSubmit}>
          <p><label>Email<br /><input value={email} onChange={(e) => setEmail(e.target.value)} /></label></p>
          <p><label>Password<br /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label></p>
          <p><button type="submit">Sign in</button></p>
        </form>
      </section>
      {message ? <p role="alert">Not signed in. {message}</p> : null}
      <p>No account? <Link href="/register">Register</Link></p>
    </main>
  );
}
