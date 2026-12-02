import { NextResponse } from "next/server";
import { markOrderPaid } from "@/lib/orders";

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 400 });
  }

  const body = await req.text();
  let event: { type: string; data: { object: { id: string; metadata?: { orderId?: string } } } };

  try {
    if (secret && !secret.includes("xxx")) {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(key);
      const sig = req.headers.get("stripe-signature");
      if (!sig) {
        return NextResponse.json({ error: "Missing signature" }, { status: 400 });
      }
      event = stripe.webhooks.constructEvent(body, sig, secret) as typeof event;
    } else {
      event = JSON.parse(body);
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid payload" },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const orderId = event.data.object.metadata?.orderId;
    if (orderId) {
      await markOrderPaid(orderId, event.data.object.id);
    }
  }

  return NextResponse.json({ received: true });
}
