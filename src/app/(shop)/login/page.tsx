"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("customer@digitalheroes.print");
  const [password, setPassword] = useState("CustomerDemo2026!");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      router.push(data.user.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Sign in
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Use the demo customer or admin credentials from the README, or your own
        account.
      </p>

      <form onSubmit={onSubmit} className="panel mt-8 space-y-4 p-6">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error ? (
          <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <Button className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-4 grid gap-2 text-xs text-ink-soft">
        <button
          type="button"
          className="text-left hover:text-ink"
          onClick={() => {
            setEmail("customer@digitalheroes.print");
            setPassword("CustomerDemo2026!");
          }}
        >
          Fill customer demo →
        </button>
        <button
          type="button"
          className="text-left hover:text-ink"
          onClick={() => {
            setEmail("admin@digitalheroes.print");
            setPassword("AdminHeroes2026!");
          }}
        >
          Fill admin demo →
        </button>
      </div>

      <p className="mt-6 text-sm text-ink-soft">
        No account?{" "}
        <Link href="/register" className="font-semibold text-ink underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
