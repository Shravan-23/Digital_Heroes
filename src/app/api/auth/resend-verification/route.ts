import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { resolveAppUrl } from "@/lib/app-url";
import { validateEmail } from "@/lib/validation";

/** Resend Supabase Auth confirmation email. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const emailCheck = validateEmail(body.email);
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) {
      return NextResponse.json(
        { error: "Supabase is not configured" },
        { status: 500 }
      );
    }

    const emailRedirectTo = `${resolveAppUrl(req)}/auth/callback`;
    const supabase = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: emailCheck.email,
      options: { emailRedirectTo },
    });

    if (error) {
      const msg = error.message || "";
      const code = (error as { code?: string }).code || "";
      if (
        /rate limit|over_email_send_rate_limit|50 seconds|security|429/i.test(
          `${msg} ${code}`
        ) ||
        code === "over_email_send_rate_limit"
      ) {
        return NextResponse.json(
          {
            error:
              "Email limit exceeded. Please wait about a minute, then try Resend again.",
            code: "email_limit_exceeded",
          },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message:
        "Confirmation email sent by Supabase. Open it, verify, then sign in.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not resend" },
      { status: 400 }
    );
  }
}
