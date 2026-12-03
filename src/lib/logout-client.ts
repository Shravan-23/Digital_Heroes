"use client";

import { createClient } from "@/lib/supabase/client";

/** Clears browser + server session so the header name disappears immediately. */
export async function signOutEverywhere() {
  try {
    const supabase = createClient();
    await supabase.auth.signOut({ scope: "global" });
  } catch {
    // still hit the API even if the browser client fails
  }

  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  } catch {
    // ignore
  }

  // Notify any mounted header listeners (belt-and-braces with onAuthStateChange)
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("dh:signed-out"));
  }
}
