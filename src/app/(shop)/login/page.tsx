"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { normalizeEmail, validateEmail, validatePassword } from "@/lib/validation";

function safeNextPath(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const [email, setEmail] = useState("customer@digitalheroes.print");
  const [password, setPassword] = useState("CustomerDemo2026!");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  const emailCheck = useMemo(() => validateEmail(email), [email]);
  const passwordCheck = useMemo(() => validatePassword(password), [password]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!emailCheck.ok) {
      setError(emailCheck.error);
      return;
    }
    if (!passwordCheck.ok) {
      setError(passwordCheck.error);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailCheck.email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      const destination =
        data.user.role === "admin" ? "/admin" : nextPath || "/dashboard";
      window.location.assign(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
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

      <form onSubmit={onSubmit} className="panel mt-8 space-y-4 p-6" noValidate>
        <div>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(normalizeEmail(e.target.value))}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            required
          />
          {touched.email && !emailCheck.ok ? (
            <p className="mt-1.5 text-xs text-red-700">{emailCheck.error}</p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-soft">
              Stored and submitted in lowercase only.
            </p>
          )}
        </div>
        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            required
          />
          {touched.password && !passwordCheck.ok ? (
            <p className="mt-1.5 text-xs text-red-700">{passwordCheck.error}</p>
          ) : null}
        </div>
        {error ? (
          <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <Button
          className="w-full"
          disabled={busy || !emailCheck.ok || !passwordCheck.ok}
        >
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
            setError(null);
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
            setError(null);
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

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
