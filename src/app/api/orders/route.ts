import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listAllOrders, listOrdersForUser, placeOrder, updateDesign, createDesign } from "@/lib/orders";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  if (session.role === "admin") {
    const orders = await listAllOrders({
      status: (searchParams.get("status") as never) || undefined,
      q: searchParams.get("q") || undefined,
      productId: searchParams.get("productId") || undefined,
    });
    return NextResponse.json({ orders });
  }

  const orders = await listOrdersForUser(session.id);
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to place an order" }, { status: 401 });
    }

    const body = await req.json();
    let designId = body.designId as string | undefined;

    if (!designId && body.canvasJson) {
      const design = await createDesign(session, {
        productId: body.productId,
        name: body.designName || "Untitled design",
        config: body.config,
        canvasJson: body.canvasJson,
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

    const order = await placeOrder(session, {
      productId: body.productId,
      designId,
      config: body.config,
      canvasJson: body.canvasJson,
      variableDataCsv: body.variableDataCsv,
      demoPay: body.demoPay !== false,
    });

    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order failed" },
      { status: 400 }
    );
  }
}
