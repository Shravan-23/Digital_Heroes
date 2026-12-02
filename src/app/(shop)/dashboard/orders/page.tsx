import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listOrdersForUser } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";
import { format } from "date-fns";

export default async function OrdersPage() {
  const session = await getSession();
  const orders = await listOrdersForUser(session!.id);

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Order history</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Status, files and one-click reorder from past jobs.
      </p>

      <div className="mt-6 overflow-hidden border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2 text-xs uppercase tracking-[0.1em] text-ink-soft">
            <tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Total</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-line bg-surface/70">
                <td className="px-4 py-3">
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className="font-semibold hover:text-accent"
                  >
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink-soft">{o.product?.name}</td>
                <td className="px-4 py-3">{formatMoney(o.total)}</td>
                <td className="px-4 py-3">
                  <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
                </td>
                <td className="px-4 py-3 text-ink-soft">
                  {format(new Date(o.createdAt), "dd MMM yyyy")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-ink-soft">
            No orders yet.
          </p>
        ) : null}
      </div>
    </div>
  );
}
