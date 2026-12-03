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
      <p className="page-kicker">Jobs</p>
      <h1 className="page-title">Order history</h1>
      <p className="page-lede">
        Status, receipts and one-click reorder from past work.
      </p>

      <div className="mt-7 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Product</th>
              <th>Total</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className="font-semibold text-ink hover:text-accent"
                    prefetch
                  >
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="text-ink-soft">{o.product?.name}</td>
                <td className="font-medium">{formatMoney(o.total)}</td>
                <td>
                  <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
                </td>
                <td className="text-ink-soft">
                  {format(new Date(o.createdAt), "dd MMM yyyy")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 ? (
          <p className="border border-t-0 border-line bg-white px-4 py-10 text-center text-sm text-ink-soft">
            No orders yet — configure a product to place your first job.
          </p>
        ) : null}
      </div>
    </div>
  );
}
