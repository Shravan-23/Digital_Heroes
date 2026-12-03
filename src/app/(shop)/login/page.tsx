"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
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
  const verifyError = searchParams.get("error");
  const justVerified = searchParams.get("verified") === "1";
  const [email, setEmail] = useState("customer@digitalheroes.print");
  const [password, setPassword] = useState("CustomerDemo2026!");
  const [error, setError] = useState<string | null>(
    verifyError === "verification_failed"
      ? "Email verification failed or expired. Resend the verification email, then try again."
      : null
  );
  const [success, setSuccess] = useState<string | null>(
    justVerified
      ? "Email verified successfully. Sign in with your password."
      : null
  );
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  const emailCheck = useMemo(() => validateEmail(email), [email]);
  const passwordCheck = useMemo(() => validatePassword(password), [password]);

  // Recover verify links that landed on /login with #access_token=...
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash.includes("access_token")) {
      const next = nextPath || "/dashboard";
      window.localStorage.setItem("dh_auth_next", next);
      window.location.replace(`/auth/callback${window.location.hash}`);
    }
  }, [nextPath]);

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
    setNeedsVerification(false);
    setResendMsg(null);
    try {
      window.localStorage.setItem("dh_auth_next", nextPath || "/dashboard");
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailCheck.email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsVerification) setNeedsVerification(true);
        throw new Error(data.error || "Login failed");
      }
      const destination =
        data.user.role === "admin" ? "/admin" : nextPath || "/dashboard";
      window.location.assign(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!emailCheck.ok) {
      setResendMsg(emailCheck.error);
      return;
    }
    setBusy(true);
    setResendMsg(null);
    try {
      window.localStorage.setItem("dh_auth_next", nextPath || "/dashboard");
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailCheck.email,
          next: nextPath || "/dashboard",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not resend");
      setResendMsg(data.message || "Verification email sent. Check inbox/spam.");
    } catch (err) {
      setResendMsg(err instanceof Error ? err.message : "Could not resend");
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
        {nextPath?.startsWith("/products/")
          ? "Sign in to open the designer, save artwork, and pay."
          : "Use the demo customer or admin credentials from the README, or your own account."}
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
        {success ? (
          <p className="rounded-[2px] bg-emerald-50 px-3 py-2 text-sm text-ok">
            {success}
          </p>
        ) : null}
        {error ? (
          <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {needsVerification ? (
          <button
            type="button"
            className="text-left text-xs font-semibold text-ink underline"
            onClick={resendVerification}
            disabled={busy}
          >
            Resend verification email →
          </button>
        ) : null}
        {resendMsg ? (
          <p
            className={
              /limit exceeded|wait about/i.test(resendMsg)
                ? "rounded-[2px] bg-red-50 px-3 py-2 text-xs text-red-700"
                : "text-xs text-ink-soft"
            }
          >
            {resendMsg}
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
        <Link
          href={
            nextPath
              ? `/register?next=${encodeURIComponent(nextPath)}`
              : "/register"
          }
          className="font-semibold text-ink underline"
        >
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
