"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register } from "@/app/desk-storage";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      const result = await register(email, password);
      if (!result.ok) {
        setMessage(result.error || "Could not register.");
        return;
      }
      router.push("/pending");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not register.");
    }
  }

  return (
    <main>
      <h1>Register</h1>
      <p className="page-description">Create an account. An admin must verify your account before you can use the desk.</p>
      <section className="card">
        <form onSubmit={onSubmit}>
          <p><label>Email<br /><input value={email} onChange={(e) => setEmail(e.target.value)} /></label></p>
          <p><label>Password<br /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label></p>
          <p><button type="submit">Register</button></p>
        </form>
      </section>
      {message ? <p role="alert">Not registered. {message}</p> : null}
      <p>Already have an account? <Link href="/login">Sign in</Link></p>
    </main>
  );
}
