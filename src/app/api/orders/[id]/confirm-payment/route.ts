import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getOrderById, markOrderPaid } from "@/lib/orders";

/**
 * Confirm Stripe test Checkout.
 * - With a logged-in owner: normal path
 * - With only a Stripe session_id: verify via Stripe API (unguessable id) so
 *   payment is recorded even if cookies were dropped on the return hop
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params;
    const body = (await req.json().catch(() => ({}))) as {
      stripeSessionId?: string;
    };
    const stripeSessionId = body.stripeSessionId || null;
    const key = process.env.STRIPE_SECRET_KEY;
    const session = await getSession();

    const order = await getOrderById(id);
    if (!order) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (session && order.userId !== session.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Unauthenticated confirm is allowed only with a real Stripe session id
    if (!session && !stripeSessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json({
        order,
        alreadyPaid: true,
        userId: order.userId,
      });
    }

    const sessionToCheck =
      stripeSessionId || order.stripeSessionId || null;

    if (key?.startsWith("sk_test_") && sessionToCheck) {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(key);
      const checkout = await stripe.checkout.sessions.retrieve(sessionToCheck);

      const metaOrderId = checkout.metadata?.orderId;
      if (metaOrderId && metaOrderId !== order.id) {
        return NextResponse.json(
          { error: "Stripe session does not match this order" },
          { status: 400 }
        );
      }

      // If confirming without login, require the Stripe session id to match the order row
      if (!session) {
        if (
          order.stripeSessionId &&
          order.stripeSessionId !== checkout.id &&
          stripeSessionId !== order.stripeSessionId
        ) {
          return NextResponse.json({ error: "Not found" }, { status: 404 });
        }
      }

      if (checkout.payment_status === "paid" || checkout.status === "complete") {
        await markOrderPaid(order.id, checkout.id);
        return NextResponse.json({
          order: await getOrderById(order.id),
          userId: order.userId,
        });
      }

      return NextResponse.json(
        { error: "Payment not completed on Stripe yet" },
        { status: 400 }
      );
    }

    if (!session) {
      return NextResponse.json(
        { error: "Stripe session required" },
        { status: 401 }
      );
    }

    await markOrderPaid(order.id, sessionToCheck || `test_${order.id}`);
    return NextResponse.json({
      order: await getOrderById(order.id),
      userId: order.userId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Confirm failed" },
      { status: 400 }
    );
  }
}
