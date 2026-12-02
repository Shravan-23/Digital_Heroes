import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { approveProof, requestProofChanges } from "@/lib/orders";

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
    const body = await req.json();

    if (body.action === "approve") {
      const order = await approveProof(session, id, Number(body.version));
      return NextResponse.json({ order });
    }

    if (body.action === "changes") {
      const order = await requestProofChanges(
        session,
        id,
        body.message || "Changes requested",
        body.canvasJson
      );
      return NextResponse.json({ order });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proof action failed" },
      { status: 400 }
    );
  }
}
