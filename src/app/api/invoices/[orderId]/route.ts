import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getInvoiceForOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/pricing";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { orderId } = await ctx.params;
    const { invoice, order } = await getInvoiceForOrder(
      orderId,
      session.id,
      session.role === "admin"
    );

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><title>${invoice.invoiceNumber}</title>
<style>
  body{font-family:IBM Plex Sans,Arial,sans-serif;color:#121212;padding:40px;max-width:720px;margin:auto}
  h1{font-family:Space Grotesk,sans-serif;font-size:28px;margin:0}
  .muted{color:#666;font-size:13px}
  table{width:100%;border-collapse:collapse;margin-top:28px}
  th,td{text-align:left;padding:10px 0;border-bottom:1px solid #ddd}
  .total{font-size:22px;font-weight:700}
  .accent{color:#FF5A1F}
</style></head>
<body>
  <p class="muted">Digital Heroes Print</p>
  <h1>Invoice ${invoice.invoiceNumber}</h1>
  <p class="muted">Order ${order.orderNumber} · Issued ${new Date(invoice.issuedAt).toLocaleDateString("en-GB")}</p>
  <p>Bill to: <strong>${order.user?.fullName || "Customer"}</strong><br/>${order.user?.email || ""}</p>
  <table>
    <thead><tr><th>Description</th><th>Qty</th><th>Unit</th><th>Amount</th></tr></thead>
    <tbody>
      ${invoice.lineItems
        .map(
          (l) =>
            `<tr><td>${l.description}</td><td>${l.qty}</td><td>${formatMoney(l.unitPrice)}</td><td>${formatMoney(l.total)}</td></tr>`
        )
        .join("")}
      <tr><td colspan="3">VAT (${order.taxPct}%)</td><td>${formatMoney(order.taxAmount)}</td></tr>
      <tr><td colspan="3" class="total">Total (VAT incl.)</td><td class="total accent">${formatMoney(order.total)}</td></tr>
    </tbody>
  </table>
  <p class="muted" style="margin-top:32px">Xero-ready payload stored on order record. This receipt is downloadable from your dashboard.</p>
</body></html>`;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${invoice.invoiceNumber}.html"`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invoice error" },
      { status: 400 }
    );
  }
}
