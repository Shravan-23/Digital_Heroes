import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { downloadPrintFileBytes, getOrderById } from "@/lib/orders";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string; fileId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, fileId } = await ctx.params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (session.role !== "admin") {
    return NextResponse.json(
      { error: "Production files are admin-only" },
      { status: 403 }
    );
  }
  if (!order.filesUnlocked) {
    return NextResponse.json(
      { error: "Files locked until proof approval" },
      { status: 403 }
    );
  }

  const file = order.printFiles?.find((f) => f.id === fileId);
  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  try {
    const bytes = await downloadPrintFileBytes(file.storagePath, file.fileName);
    const mime =
      file.fileType === "pdf"
        ? "application/pdf"
        : file.fileName.endsWith(".csv")
          ? "text/csv"
          : file.fileName.endsWith(".svg")
            ? "image/svg+xml"
            : "application/octet-stream";

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${file.fileName}"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Download failed",
      },
      { status: 500 }
    );
  }
}
