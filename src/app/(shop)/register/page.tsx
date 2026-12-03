"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, Input } from "@/components/ui";
import { normalizeEmail, validateEmail, validatePassword } from "@/lib/validation";

export default function RegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    company: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState({
    fullName: false,
    email: false,
    password: false,
  });

  const emailCheck = useMemo(() => validateEmail(form.email), [form.email]);
  const passwordCheck = useMemo(
    () => validatePassword(form.password),
    [form.password]
  );
  const nameOk = form.fullName.trim().length >= 2;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ fullName: true, email: true, password: true });

    if (!nameOk) {
      setError("Full name must be at least 2 characters");
      return;
    }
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
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          email: emailCheck.email,
          fullName: form.fullName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not register");
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Create account
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold">
        Start ordering
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        Save designs, approve proofs, reorder in one click.
      </p>

      <form onSubmit={onSubmit} className="panel mt-8 space-y-4 p-6" noValidate>
        <div>
          <Input
            label="Full name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, fullName: true }))}
            required
          />
          {touched.fullName && !nameOk ? (
            <p className="mt-1.5 text-xs text-red-700">
              Full name must be at least 2 characters
            </p>
          ) : null}
        </div>
        <div>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="email"
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: normalizeEmail(e.target.value) })
            }
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            required
          />
          {touched.email && !emailCheck.ok ? (
            <p className="mt-1.5 text-xs text-red-700">{emailCheck.error}</p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-soft">
              Email is converted to lowercase automatically.
            </p>
          )}
        </div>
        <Input
          label="Company (optional)"
          value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })}
        />
        <div>
          <Input
            label="Password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            required
          />
          {touched.password && !passwordCheck.ok ? (
            <p className="mt-1.5 text-xs text-red-700">{passwordCheck.error}</p>
          ) : (
            <p className="mt-1.5 text-xs text-ink-soft">At least 8 characters.</p>
          )}
        </div>
        {error ? (
          <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <Button
          className="w-full"
          disabled={busy || !nameOk || !emailCheck.ok || !passwordCheck.ok}
        >
          {busy ? "Creating…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-ink underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
