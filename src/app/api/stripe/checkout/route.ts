import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createDesign, getOrderById, placeOrder, updateDesign } from "@/lib/orders";
import type { DesignTemplate, ProductConfig } from "@/lib/types";

/**
 * Stripe Checkout in TEST mode (sk_test_…).
 * Redirects to Stripe's hosted page — use card 4242 4242 4242 4242.
 * No real money is charged with test keys.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || key.includes("xxx") || !key.startsWith("sk_test_")) {
    return NextResponse.json(
      {
        error:
          "Stripe test key missing. Add STRIPE_SECRET_KEY=sk_test_... to .env.local",
      },
      { status: 400 }
    );
  }

  try {
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(key);
    const body = await req.json();

    let order = body.orderId ? await getOrderById(body.orderId) : null;

    if (!order) {
      let designId = body.designId as string | undefined;
      if (!designId && body.canvasJson) {
        const design = await createDesign(session, {
          productId: body.productId,
          name: body.designName || "Checkout design",
          config: body.config as ProductConfig,
          canvasJson: body.canvasJson as DesignTemplate,
          previewUrl: body.previewUrl,
        });
        designId = design.id;
      } else if (designId && body.canvasJson) {
        await updateDesign(session, designId, {
          canvasJson: body.canvasJson,
          config: body.config,
          previewUrl: body.previewUrl,
          name: body.designName,
        });
      }

      order = await placeOrder(session, {
        productId: body.productId,
        designId,
        config: body.config as ProductConfig,
        canvasJson: body.canvasJson as DesignTemplate | undefined,
        variableDataCsv: body.variableDataCsv,
        demoPay: false,
      });
    }

    if (!order) {
      return NextResponse.json({ error: "Could not create order" }, { status: 400 });
    }

    // Prefer the live request host so Stripe returns to the same site the user was on
    // (avoids logout when NEXT_PUBLIC_APP_URL is localhost / a different preview URL).
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const host =
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      "";
    const appUrl =
      (host ? `${proto}://${host}` : null) ||
      process.env.NEXT_PUBLIC_APP_URL ||
      "http://localhost:3000";
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${appUrl}/dashboard/orders/${order.id}?placed=1&paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/products/${order.product?.slug || ""}?cancelled=1`,
      customer_email: session.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: Math.round(order.total * 100),
            product_data: {
              name: `${order.product?.name || "Print job"} (${order.orderNumber})`,
              description: "Stripe TEST mode — no real charge",
            },
          },
        },
      ],
      metadata: { orderId: order.id, mode: "test" },
    });

    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    await admin
      .from("orders")
      .update({ stripe_session_id: checkout.id })
      .eq("id", order.id);

    return NextResponse.json({
      url: checkout.url,
      orderId: order.id,
      mode: "test",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stripe error" },
      { status: 400 }
    );
  }
}
