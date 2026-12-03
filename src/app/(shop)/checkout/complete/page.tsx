"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Stripe success_url lands here (public — no dashboard auth gate).
 * Confirms payment, then routes into the order (or login with next=).
 */
function CompleteInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id");
  const stripeSessionId = searchParams.get("session_id");
  const [message, setMessage] = useState("Confirming your payment…");

  useEffect(() => {
    if (!orderId) {
      setMessage("Missing order. Returning home…");
      router.replace("/");
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        await fetch(`/api/orders/${orderId}/confirm-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stripeSessionId: stripeSessionId || undefined,
          }),
        });

        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        const next = `/dashboard/orders/${orderId}?placed=1`;

        if (cancelled) return;

        if (data.session) {
          setMessage("Payment recorded — opening your order…");
          window.location.assign(next);
          return;
        }

        setMessage("Payment recorded — sign in to view your order…");
        window.location.assign(`/login?next=${encodeURIComponent(next)}`);
      } catch {
        if (!cancelled) {
          setMessage("Could not confirm payment. Sign in to check your orders.");
          window.location.assign(
            `/login?next=${encodeURIComponent(`/dashboard/orders/${orderId}?placed=1`)}`
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [orderId, stripeSessionId, router]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
        Checkout
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Almost there</h1>
      <p className="mt-3 text-sm text-ink-soft">{message}</p>
    </div>
  );
}

export default function CheckoutCompletePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-ink-soft">
          Confirming payment…
        </div>
      }
    >
      <CompleteInner />
    </Suspense>
  );
}
