"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "./ui";

type AccountState = {
  fullName: string;
  role: "customer" | "admin";
} | null;

function accountFromUser(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
} | null): AccountState {
  if (!user) return null;
  const meta = user.user_metadata || {};
  return {
    fullName:
      (typeof meta.full_name === "string" && meta.full_name) ||
      user.email ||
      "User",
    role: meta.role === "admin" ? "admin" : "customer",
  };
}

export function HeaderAccount() {
  const [account, setAccount] = useState<AccountState>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    function applySession(session: { user?: Parameters<typeof accountFromUser>[0] } | null) {
      if (cancelled) return;
      setAccount(accountFromUser(session?.user ?? null));
      setReady(true);
    }

    async function load() {
      const { data } = await supabase.auth.getSession();
      applySession(data.session);
    }

    void load();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setAccount(null);
        setReady(true);
        return;
      }
      applySession(session);
    });

    const onSignedOut = () => {
      setAccount(null);
      setReady(true);
    };
    window.addEventListener("dh:signed-out", onSignedOut);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      window.removeEventListener("dh:signed-out", onSignedOut);
    };
  }, []);

  if (!ready || !account) {
    return (
      <>
        <Link href="/login" prefetch className="hidden sm:block">
          <Button size="sm" variant="ghost">
            Sign in
          </Button>
        </Link>
        <Link href="/register" prefetch>
          <Button size="sm">Start order</Button>
        </Link>
      </>
    );
  }

  return (
    <>
      <span className="hidden text-sm text-ink-soft sm:inline">
        {account.fullName.split(" ")[0]}
      </span>
      {account.role === "admin" ? (
        <Link
          href="/admin"
          prefetch
          className="hidden text-sm font-medium text-ink-soft hover:text-ink md:inline"
        >
          Production
        </Link>
      ) : null}
      <Link
        href={account.role === "admin" ? "/admin" : "/dashboard"}
        prefetch
      >
        <Button size="sm" variant="soft">
          Account
        </Button>
      </Link>
    </>
  );
}
