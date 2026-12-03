import { createServerClient } from "@supabase/ssr";
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Server-side Supabase email confirm (token_hash + type).
 * HR flow: verify email, then send user to Sign in (no auto-login).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextRaw = searchParams.get("next") || "/dashboard";
  const next =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//")
      ? nextRaw
      : "/dashboard";

  const loginVerified = `${origin}/login?verified=1&next=${encodeURIComponent(next)}`;
  const loginFailed = `${origin}/login?error=verification_failed&next=${encodeURIComponent(next)}`;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.redirect(`${origin}/login?error=config`);
  }

  if (token_hash && type) {
    const pendingCookies: {
      name: string;
      value: string;
      options?: Record<string, unknown>;
    }[] = [];

    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Record<string, unknown>;
          }[]
        ) {
          pendingCookies.push(...cookiesToSet);
        },
      },
    });

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });

    if (!error) {
      // Clear session so they explicitly sign in after verify
      await supabase.auth.signOut();
      const response = NextResponse.redirect(loginVerified);
      // Expire any auth cookies that were set during verify
      pendingCookies.forEach(({ name, options }) => {
        response.cookies.set(name, "", {
          ...options,
          path: "/",
          maxAge: 0,
          sameSite: "lax",
        });
      });
      return response;
    }
  }

  const code = searchParams.get("code");
  if (code) {
    return NextResponse.redirect(
      `${origin}/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`
    );
  }

  return NextResponse.redirect(loginFailed);
}
