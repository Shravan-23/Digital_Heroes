import Link from "next/link";
import { listAllOrders, getAnalytics } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { PIPELINE } from "@/lib/types";
import { formatMoney } from "@/lib/pricing";

export default async function AdminHomePage() {
  const analytics = await getAnalytics();
  const orders = await listAllOrders();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Production console
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold">
          Quote → Completed
        </h1>
        <p className="mt-2 text-ink-soft">
          Every job arrives with artwork and configuration attached.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Orders", String(analytics.orderCount)],
          ["Revenue", formatMoney(analytics.revenue)],
          ["Paid", String(analytics.paidCount)],
          ["Customers", String(analytics.customerCount)],
        ].map(([k, v]) => (
          <div key={k} className="panel p-4">
            <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">{k}</p>
            <p className="mt-2 font-display text-2xl font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        {PIPELINE.map((stage) => {
          const count = analytics.byStatus[stage] || 0;
          const stageOrders = orders.filter((o) => o.status === stage).slice(0, 3);
          return (
            <div key={stage} className="panel p-3">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                  {stage}
                </p>
                <span className="font-display text-lg font-semibold">{count}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {stageOrders.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="block truncate text-xs hover:text-accent"
                    >
                      {o.orderNumber}
                    </Link>
                  </li>
                ))}
                {stageOrders.length === 0 ? (
                  <li className="text-xs text-ink-soft">Empty</li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">Ready for production</h2>
          <Link href="/admin/orders" className="text-sm font-semibold">
            All jobs
          </Link>
        </div>
        <div className="space-y-2">
          {orders
            .filter((o) => o.filesUnlocked && o.status !== "completed")
            .slice(0, 8)
            .map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="panel flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-semibold">{o.orderNumber}</p>
                  <p className="text-sm text-ink-soft">
                    {o.product?.name} · {o.user?.fullName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="ok">Files unlocked</Badge>
                  <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
                </div>
              </Link>
            ))}
          {orders.filter((o) => o.filesUnlocked && o.status !== "completed")
            .length === 0 ? (
            <p className="text-sm text-ink-soft">
              No unlocked jobs yet — waiting on proof approvals.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
