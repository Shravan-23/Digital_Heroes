import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateEmail, validatePassword } from "@/lib/validation";
import type { SessionUser } from "@/lib/store/types";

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

    const admin = createAdminClient();
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password: body.password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        company,
        role: "customer",
      },
    });
    if (createErr) {
      return NextResponse.json({ error: createErr.message }, { status: 400 });
    }
    if (!created.user) {
      return NextResponse.json({ error: "Registration failed" }, { status: 400 });
    }

    await admin.from("profiles").upsert({
      id: created.user.id,
      email,
      full_name: fullName,
      company,
      role: "customer",
    });

    const pendingCookies: {
      name: string;
      value: string;
      options?: Record<string, unknown>;
    }[] = [];

    const supabase = createServerClient(url, anon, {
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

    const { error: loginErr } = await supabase.auth.signInWithPassword({
      email,
      password: body.password,
    });
    if (loginErr) {
      return NextResponse.json({ error: loginErr.message }, { status: 400 });
    }

    const user: SessionUser = {
      id: created.user.id,
      email,
      fullName,
      role: "customer",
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
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 400 }
    );
  }
}
