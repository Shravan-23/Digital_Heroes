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

function RegisterForm() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    company: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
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
    setResendMsg(null);
    try {
      window.localStorage.setItem("dh_auth_next", nextPath || "/dashboard");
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

      if (data.needsVerification) {
        setPendingEmail(data.email || emailCheck.email);
        setBusy(false);
        return;
      }

      window.location.assign(
        nextPath
          ? `/login?next=${encodeURIComponent(nextPath)}`
          : "/login?verified=1"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
      setBusy(false);
    }
  }

  async function resend() {
    if (!pendingEmail) return;
    setBusy(true);
    setResendMsg(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not resend");
      setResendMsg(data.message || "Verification email sent.");
    } catch (err) {
      setResendMsg(err instanceof Error ? err.message : "Could not resend");
    } finally {
      setBusy(false);
    }
  }

  if (pendingEmail) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Verify email
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold">
          Confirm your identity
        </h1>
        <p className="mt-3 text-sm text-ink-soft">
          We sent a verification email to{" "}
          <span className="font-semibold text-ink">{pendingEmail}</span>. Verify
          that address first, then sign in with your password.
        </p>
        <div className="panel mt-8 space-y-3 p-6">
          <Button className="w-full" onClick={resend} disabled={busy}>
            {busy ? "Sending…" : "Resend verification email"}
          </Button>
          {resendMsg ? (
            <p
              className={
                /limit exceeded|wait about/i.test(resendMsg)
                  ? "rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700"
                  : "text-sm text-ink-soft"
              }
            >
              {resendMsg}
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              Check inbox and spam. After you verify, go to Sign in.
            </p>
          )}
          <Link
            href={
              nextPath
                ? `/login?next=${encodeURIComponent(nextPath)}`
                : "/login"
            }
            className="block text-center text-sm font-semibold text-ink underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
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
        Use any real email. Verify the message we send, then sign in to design
        and pay.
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
              You must verify this email before you can sign in.
            </p>
          )}
        </div>
        <div>
          <Input
            label="Company (optional)"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
        </div>
        <div>
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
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
          disabled={busy || !nameOk || !emailCheck.ok || !passwordCheck.ok}
        >
          {busy ? "Creating…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        Already registered?{" "}
        <Link
          href={
            nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"
          }
          className="font-semibold text-ink underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-sm text-ink-soft">
          Loading…
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
