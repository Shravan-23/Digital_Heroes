"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";

function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

function createAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createBrowserClient(url, key, {
    auth: {
      detectSessionInUrl: true,
      flowType: "implicit",
    },
  });
}

/**
 * After email link is clicked: confirm the address, then send user to Sign in.
 * (HR flow: verify email → then login)
 */
function CallbackInner() {
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("Confirming your email…");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const next = safeNext(
        searchParams.get("next") || window.localStorage.getItem("dh_auth_next")
      );
      const loginVerified = `/login?verified=1&next=${encodeURIComponent(next)}`;

      try {
        const supabase = createAuthClient();
        let verified = false;

        const token_hash = searchParams.get("token_hash");
        const otpType = searchParams.get("type") as EmailOtpType | null;
        if (token_hash && otpType) {
          const { error } = await supabase.auth.verifyOtp({
            type: otpType,
            token_hash,
          });
          verified = !error;
          if (error && !cancelled) setMessage(error.message);
        }

        const code = searchParams.get("code");
        if (!verified && code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          verified = !error;
        }

        const hash = window.location.hash?.replace(/^#/, "") || "";
        if (!verified && hash) {
          const params = new URLSearchParams(hash);
          const err =
            params.get("error_description") ||
            params.get("error") ||
            params.get("error_code");
          if (err) {
            if (!cancelled) {
              setMessage(decodeURIComponent(err.replace(/\+/g, " ")));
              setTimeout(() => {
                window.location.replace(
                  `/login?error=verification_failed&next=${encodeURIComponent(next)}`
                );
              }, 1500);
            }
            return;
          }

          const access_token = params.get("access_token");
          const refresh_token = params.get("refresh_token");
          if (access_token && refresh_token) {
            const { error } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });
            verified = !error;
            if (error && !cancelled) setMessage(error.message);
          }
        }

        if (!verified) {
          await new Promise((r) => setTimeout(r, 200));
          const { data } = await supabase.auth.getSession();
          verified = Boolean(data.session);
        }

        if (verified) {
          // Sign out so they explicitly log in after verify (HR flow)
          await supabase.auth.signOut();
          window.localStorage.removeItem("dh_auth_next");
          if (!cancelled) {
            setMessage("Email verified. Redirecting to sign in…");
            window.location.replace(loginVerified);
          }
          return;
        }

        if (!cancelled) {
          setMessage("Verification link invalid or expired. Request a new one.");
          setTimeout(() => {
            window.location.replace(
              `/login?error=verification_failed&next=${encodeURIComponent(next)}`
            );
          }, 1500);
        }
      } catch (err) {
        if (!cancelled) {
          setMessage(
            err instanceof Error ? err.message : "Verification failed"
          );
          setTimeout(() => {
            window.location.replace("/login?error=verification_failed");
          }, 1500);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Authentication
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Verifying</h1>
      <p className="mt-3 text-sm text-ink-soft">{message}</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-ink-soft">
          Confirming your email…
        </div>
      }
    >
      <CallbackInner />
    </Suspense>
  );
}
