import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createDesign, listDesigns, reorderFromDesign } from "@/lib/orders";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to view saved designs" },
      { status: 401 }
    );
  }
  const designs = await listDesigns(session.id);
  return NextResponse.json({ designs });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to create or save a design" },
        { status: 401 }
      );
    }
    const body = await req.json();

    if (body.action === "reorder") {
      const order = await reorderFromDesign(
        session,
        body.designId,
        body.quantity
      );
      return NextResponse.json({ order });
    }

    const design = await createDesign(session, {
      productId: body.productId,
      name: body.name,
      config: body.config,
      canvasJson: body.canvasJson,
      previewUrl: body.previewUrl,
    });
    return NextResponse.json({ design });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 400 }
    );
  }
}
