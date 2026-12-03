"use client";

import { useEffect } from "react";

/**
 * Supabase email links often return with #access_token=... on whatever
 * Site URL is configured (/, /login, /register). Capture that and finish
 * verification on /auth/callback.
 */
export function AuthHashRecovery() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const { hash, pathname } = window.location;
    if (!hash || !hash.includes("access_token")) return;
    if (pathname.startsWith("/auth/callback")) return;

    const next =
      window.localStorage.getItem("dh_auth_next") || "/dashboard";
    window.localStorage.setItem("dh_auth_next", next);
    window.location.replace(`/auth/callback${hash}`);
  }, []);

  return null;
}
