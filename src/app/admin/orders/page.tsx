import Link from "next/link";
import { Suspense } from "react";
import { listAllOrders } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";
import { AdminOrdersFilter } from "@/components/admin-orders-filter";
import type { OrderStatus } from "@/lib/types";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    productId?: string;
    divisionId?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}) {
  const sp = await searchParams;
  const orders = await listAllOrders({
    q: sp.q,
    status: sp.status as OrderStatus | undefined,
    productId: sp.productId,
    divisionId: sp.divisionId,
    dateFrom: sp.dateFrom,
    dateTo: sp.dateTo,
  });

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Job database</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Search and filter by status, customer, date, division and product type.
      </p>

      <div className="mt-6">
        <Suspense
          fallback={<div className="text-sm text-ink-soft">Loading filters…</div>}
        >
          <AdminOrdersFilter />
        </Suspense>
      </div>

      <div className="mt-4 overflow-x-auto border border-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-paper-2 text-xs uppercase tracking-[0.1em] text-ink-soft">
            <tr>
              <th className="px-3 py-3">Order</th>
              <th className="px-3 py-3">Customer</th>
              <th className="px-3 py-3">Product</th>
              <th className="px-3 py-3">Date</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Files</th>
              <th className="px-3 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-line bg-surface/70">
                <td className="px-3 py-3">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="font-semibold hover:text-accent"
                  >
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-3 py-3 text-ink-soft">{o.user?.fullName}</td>
                <td className="px-3 py-3 text-ink-soft">{o.product?.name}</td>
                <td className="px-3 py-3 text-ink-soft">
                  {new Date(o.createdAt).toLocaleDateString()}
                </td>
                <td className="px-3 py-3">{formatMoney(o.total)}</td>
                <td className="px-3 py-3">
                  {o.filesUnlocked ? (
                    <Badge tone="ok">Ready</Badge>
                  ) : (
                    <Badge tone="warn">Locked</Badge>
                  )}
                </td>
                <td className="px-3 py-3">
                  <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {orders.length === 0 ? (
        <p className="mt-6 text-sm text-ink-soft">No jobs match these filters.</p>
      ) : null}
    </div>
  );
}
