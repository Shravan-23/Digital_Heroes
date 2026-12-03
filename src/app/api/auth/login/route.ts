import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateEmail, validatePassword } from "@/lib/validation";
import type { SessionUser } from "@/lib/store/types";

/**
 * Sign in and set auth cookies on the response object.
 * Required so the session survives Stripe's external redirect back to the app.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const emailCheck = validateEmail(body.email);
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 401 });
    }
    const passwordCheck = validatePassword(body.password);
    if (!passwordCheck.ok) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 401 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      return NextResponse.json(
        { error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const pendingCookies: {
      name: string;
      value: string;
      options?: Record<string, unknown>;
    }[] = [];

    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return req.cookies.getAll();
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

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailCheck.email,
      password: body.password,
    });
    if (error) {
      const msg = error.message || "Login failed";
      const needsVerification =
        /confirm|verified|verification|not confirmed/i.test(msg);
      return NextResponse.json(
        {
          error: needsVerification
            ? "Please verify your email via the Supabase link we sent before signing in."
            : msg,
          needsVerification,
        },
        { status: 401 }
      );
    }
    if (!data.user) {
      return NextResponse.json({ error: "Login failed" }, { status: 401 });
    }
    if (!data.user.email_confirmed_at) {
      return NextResponse.json(
        {
          error:
            "Please verify your email via the Supabase link we sent before signing in.",
          needsVerification: true,
        },
        { status: 401 }
      );
    }

    const meta = data.user.user_metadata || {};
    let fullName =
      (typeof meta.full_name === "string" && meta.full_name) ||
      data.user.email ||
      "User";
    let role: "customer" | "admin" = meta.role === "admin" ? "admin" : "customer";

    if (!meta.full_name || meta.role == null) {
      const admin = createAdminClient();
      const { data: profile } = await admin
        .from("profiles")
        .select("full_name, role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profile) {
        fullName = profile.full_name || fullName;
        role = profile.role === "admin" ? "admin" : "customer";
      }
    }

    const user: SessionUser = {
      id: data.user.id,
      email: data.user.email || emailCheck.email,
      fullName,
      role,
    };

    const response = NextResponse.json({ user });
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, {
        ...options,
        path: "/",
        sameSite: "lax",
      });
    });
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 401 }
    );
  }
}
