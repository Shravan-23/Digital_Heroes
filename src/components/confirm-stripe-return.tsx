"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** When returning from Stripe test Checkout, confirm payment on the order. */
export function ConfirmStripeReturn({
  orderId,
  shouldConfirm,
  stripeSessionId,
}: {
  orderId: string;
  shouldConfirm: boolean;
  stripeSessionId?: string | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(
    shouldConfirm ? "Confirming Stripe test payment…" : null
  );

  useEffect(() => {
    if (!shouldConfirm) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}/confirm-payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stripeSessionId: stripeSessionId || undefined,
          }),
        });
        const data = await res.json();
        if (!cancelled) {
          if (res.ok) {
            setMessage("Stripe test payment recorded — no real money charged.");
            router.replace(`/dashboard/orders/${orderId}?placed=1`);
            router.refresh();
          } else {
            setMessage(data.error || "Could not confirm payment");
          }
        }
      } catch {
        if (!cancelled) setMessage("Could not confirm payment");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [orderId, shouldConfirm, stripeSessionId, router]);

  if (!message) return null;

  return (
    <div className="border border-ok/30 bg-emerald-50 px-4 py-3 text-sm text-ok">
      {message}
    </div>
  );
}
