import { getAnalytics } from "@/lib/orders";
import { DIVISIONS } from "@/lib/catalogue";
import { formatMoney } from "@/lib/pricing";
import { Badge, StatusTone } from "@/components/ui";
import Link from "next/link";

export default async function AdminReportsPage() {
  const analytics = await getAnalytics();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold">Reports & analytics</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Order totals, revenue and product-family throughput.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
            Gross revenue
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {formatMoney(analytics.revenue)}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
            Orders
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {analytics.orderCount}
          </p>
        </div>
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
            Conversion (paid)
          </p>
          <p className="mt-2 font-display text-3xl font-semibold">
            {analytics.orderCount
              ? Math.round((analytics.paidCount / analytics.orderCount) * 100)
              : 0}
            %
          </p>
        </div>
      </div>

      <section className="panel p-5">
        <h2 className="font-display text-xl font-semibold">
          Throughput by division
        </h2>
        <ul className="mt-4 space-y-3">
          {DIVISIONS.map((d) => {
            const count = analytics.byDivision[d.id] || 0;
            const max = Math.max(
              1,
              ...Object.values(analytics.byDivision).map(Number)
            );
            return (
              <li key={d.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium">{d.name}</span>
                  <span className="text-ink-soft">{count} jobs</span>
                </div>
                <div className="h-2 bg-paper-2">
                  <div
                    className="h-2"
                    style={{
                      width: `${(count / max) * 100}%`,
                      background: d.accent,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Recent jobs</h2>
          <Link
            href="/admin/archive"
            className="text-sm font-semibold text-ink-soft hover:text-accent"
          >
            Open full archive →
          </Link>
        </div>
        <div className="space-y-2">
          {analytics.recent.map((o) => (
            <Link
              key={o.id}
              href={`/admin/orders/${o.id}`}
              className="panel flex items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-semibold">{o.orderNumber}</p>
                <p className="text-sm text-ink-soft">
                  {o.product?.name} · {formatMoney(o.total)}
                </p>
              </div>
              <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
