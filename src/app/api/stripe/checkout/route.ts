import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getOrderById, placeOrder } from "@/lib/orders";
import type { DesignTemplate, ProductConfig } from "@/lib/types";

/**
 * Creates a Stripe Checkout Session.
 * Body can include existing orderId OR full place-order payload.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes("xxx")) {
    return NextResponse.json({
      mode: "demo",
      message:
        "Stripe not configured. Designer demo checkout marks the order paid.",
    });
  }

  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(key);
    const body = await req.json();

    let order = body.orderId ? await getOrderById(body.orderId) : null;

    if (!order) {
      order = await placeOrder(session, {
        productId: body.productId,
        designId: body.designId,
        config: body.config as ProductConfig,
        canvasJson: body.canvasJson as DesignTemplate | undefined,
        variableDataCsv: body.variableDataCsv,
        demoPay: false,
      });
    }

    if (!order) {
      return NextResponse.json({ error: "Could not create order" }, { status: 400 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${appUrl}/dashboard/orders/${order.id}?placed=1&paid=1`,
      cancel_url: `${appUrl}/dashboard/orders/${order.id}?cancelled=1`,
      customer_email: session.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: Math.round(order.total * 100),
            product_data: {
              name: `${order.product?.name || "Print job"} (${order.orderNumber})`,
            },
          },
        },
      ],
      metadata: { orderId: order.id },
    });

    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    await admin
      .from("orders")
      .update({ stripe_session_id: checkout.id })
      .eq("id", order.id);

    return NextResponse.json({ url: checkout.url, orderId: order.id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stripe error" },
      { status: 400 }
    );
  }
}
