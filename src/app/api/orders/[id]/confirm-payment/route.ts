import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getOrderById, markOrderPaid } from "@/lib/orders";

/**
 * Called when returning from Stripe Checkout success_url (test mode).
 * Marks the order paid if Stripe session completed (or for local/demo without webhook).
 */
export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const order = await getOrderById(id);
    if (!order || order.userId !== session.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json({ order, alreadyPaid: true });
    }

    const key = process.env.STRIPE_SECRET_KEY;
    if (key?.startsWith("sk_test_") && order.stripeSessionId) {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(key);
      const checkout = await stripe.checkout.sessions.retrieve(
        order.stripeSessionId
      );
      if (checkout.payment_status === "paid" || checkout.status === "complete") {
        await markOrderPaid(order.id, checkout.id);
        return NextResponse.json({ order: await getOrderById(order.id) });
      }
      return NextResponse.json(
        { error: "Payment not completed on Stripe yet" },
        { status: 400 }
      );
    }

    // Fallback: success_url return without webhook in local test
    await markOrderPaid(order.id, order.stripeSessionId || `test_${order.id}`);
    return NextResponse.json({ order: await getOrderById(order.id) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Confirm failed" },
      { status: 400 }
    );
  }
}
