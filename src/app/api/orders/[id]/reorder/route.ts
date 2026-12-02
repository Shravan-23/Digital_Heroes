import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getOrderById, reorderFromDesign } from "@/lib/orders";

export async function POST(
  req: Request,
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
    if (!order.designId) {
      return NextResponse.json({ error: "No saved design on this order" }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const next = await reorderFromDesign(session, order.designId, body.quantity);
    return NextResponse.json({ order: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reorder failed" },
      { status: 400 }
    );
  }
}
