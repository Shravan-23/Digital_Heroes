import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { resolveAppUrl } from "@/lib/app-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateEmail, validatePassword } from "@/lib/validation";

/**
 * HR flow (Supabase Auth only):
 * 1) signUp → Supabase sends confirmation email
 * 2) user verifies via that email link
 * 3) then sign in with password
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const emailCheck = validateEmail(body.email);
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }
    const passwordCheck = validatePassword(body.password);
    if (!passwordCheck.ok) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const email = emailCheck.email;
    const fullName = String(body.fullName || "").trim() || email.split("@")[0];
    const company = body.company ? String(body.company).trim() : null;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) {
      return NextResponse.json(
        { error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const emailRedirectTo = `${resolveAppUrl(req)}/auth/callback`;

    const supabase = createServerClient(url, anon, {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll() {
          // No session until verified + sign-in
        },
      },
    });

    const { data, error } = await supabase.auth.signUp({
      email,
      password: body.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: fullName,
          company,
          role: "customer",
        },
      },
    });

    if (error) {
      const msg = error.message || "Registration failed";
      const code = (error as { code?: string }).code || "";
      if (
        /rate limit|over_email_send_rate_limit|429/i.test(`${msg} ${code}`) ||
        code === "over_email_send_rate_limit"
      ) {
        return NextResponse.json(
          {
            error:
              "Email limit exceeded. Please wait about a minute, then try again.",
            code: "email_limit_exceeded",
          },
          { status: 429 }
        );
      }
      if (/already|registered|exists/i.test(msg)) {
        return NextResponse.json(
          {
            error:
              "This email is already registered. Verify your email if needed, then sign in.",
          },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    if (!data.user) {
      return NextResponse.json({ error: "Registration failed" }, { status: 400 });
    }

    if ((data.user.identities?.length ?? 0) === 0) {
      return NextResponse.json(
        {
          error:
            "This email is already registered. Verify your email if needed, then sign in.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    await admin.from("profiles").upsert({
      id: data.user.id,
      email,
      full_name: fullName,
      company,
      role: "customer",
    });

    // Confirm email on → no session until they verify, then they sign in
    if (data.session) {
      return NextResponse.json({
        needsVerification: false,
        email,
        message: "Please sign in to continue.",
      });
    }

    return NextResponse.json({
      needsVerification: true,
      email,
      message:
        "Check your inbox for the Supabase confirmation email. Verify, then sign in.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 400 }
    );
  }
}
