import Link from "next/link";
import { getProfile, getSession } from "@/lib/auth";
import { listDesigns, listOrdersForUser } from "@/lib/orders";
import { Badge, Button, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";
import { Pipeline } from "@/components/pipeline";

export default async function DashboardPage() {
  const session = await getSession();
  const profile = await getProfile();
  const orders = await listOrdersForUser(session!.id);
  const designs = await listDesigns(session!.id);
  const activeProofs = orders.flatMap((o) =>
    (o.proofs || [])
      .filter((p) => p.status === "pending" || p.status === "changes_requested")
      .map((p) => ({ order: o, proof: p }))
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Account
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold">
          {profile?.fullName}
        </h1>
        <p className="mt-1 text-ink-soft">
          {profile?.email}
          {profile?.company ? ` · ${profile.company}` : ""}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Orders", String(orders.length)],
          ["Saved designs", String(designs.length)],
          ["Open proofs", String(activeProofs.length)],
        ].map(([label, value]) => (
          <div key={label} className="panel p-5">
            <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">Recent orders</h2>
          <Link href="/dashboard/orders" className="text-sm font-semibold">
            View all
          </Link>
        </div>
        <div className="space-y-3">
          {orders.slice(0, 4).map((order) => (
            <Link
              key={order.id}
              href={`/dashboard/orders/${order.id}`}
              className="panel block p-4 transition hover:border-ink"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-semibold">
                    {order.orderNumber}
                  </p>
                  <p className="text-sm text-ink-soft">
                    {order.product?.name} · {formatMoney(order.total)}
                  </p>
                </div>
                <Badge tone={StatusTone(order.status)}>{order.status}</Badge>
              </div>
              <div className="mt-4">
                <Pipeline status={order.status} />
              </div>
            </Link>
          ))}
          {orders.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="font-display text-xl font-semibold">No orders yet</p>
              <p className="mt-2 text-sm text-ink-soft">
                Configure a product and place your first job.
              </p>
              <Link href="/#divisions" className="mt-4 inline-block">
                <Button>Browse divisions</Button>
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-display text-2xl font-semibold">
          Active proofs
        </h2>
        <div className="space-y-3">
          {activeProofs.map(({ order, proof }) => (
            <Link
              key={proof.id}
              href={`/dashboard/orders/${order.id}`}
              className="panel flex items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-semibold">
                  {order.orderNumber} · Proof v{proof.version}
                </p>
                <p className="text-sm text-ink-soft">{proof.status}</p>
              </div>
              <Badge tone={StatusTone(proof.status)}>{proof.status}</Badge>
            </Link>
          ))}
          {activeProofs.length === 0 ? (
            <p className="text-sm text-ink-soft">No proofs waiting on you.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
