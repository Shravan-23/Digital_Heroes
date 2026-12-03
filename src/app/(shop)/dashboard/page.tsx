import Link from "next/link";
import { getProfile, getSession } from "@/lib/auth";
import {
  listDesigns,
  listOrdersForUser,
  listProofsForUser,
} from "@/lib/orders";
import { Badge, Button, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";

export default async function DashboardPage() {
  const session = await getSession();
  const [profile, orders, designs, proofRows] = await Promise.all([
    getProfile(),
    listOrdersForUser(session!.id),
    listDesigns(session!.id),
    listProofsForUser(session!.id),
  ]);

  const openProofs = proofRows.filter(
    (r) =>
      r.proof.status === "pending" || r.proof.status === "changes_requested"
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="page-kicker">Account</p>
        <h1 className="page-title">{profile?.fullName}</h1>
        <p className="page-lede">
          {profile?.email}
          {profile?.company ? ` · ${profile.company}` : ""}
          {profile?.phone ? ` · ${profile.phone}` : ""}
        </p>
        <Link
          href="/dashboard/settings"
          className="mt-3 inline-block text-sm font-semibold text-accent hover:text-ink"
          prefetch
        >
          Manage profile & settings →
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Orders", String(orders.length)],
          ["Saved designs", String(designs.length)],
          ["Open proofs", String(openProofs.length)],
        ].map(([label, value]) => (
          <div key={label} className="border border-line bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              {label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Recent orders</h2>
          <Link
            href="/dashboard/orders"
            className="text-sm font-semibold text-ink-soft hover:text-accent"
            prefetch
          >
            View all
          </Link>
        </div>
        <div className="space-y-2">
          {orders.slice(0, 4).map((order) => (
            <Link
              key={order.id}
              href={`/dashboard/orders/${order.id}`}
              prefetch
              className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white px-4 py-3 transition hover:border-ink"
            >
              <div>
                <p className="font-display text-base font-semibold">
                  {order.orderNumber}
                </p>
                <p className="text-sm text-ink-soft">
                  {order.product?.name} · {formatMoney(order.total)}
                </p>
              </div>
              <Badge tone={StatusTone(order.status)}>{order.status}</Badge>
            </Link>
          ))}
          {orders.length === 0 ? (
            <div className="border border-line bg-white px-6 py-10 text-center">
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
        <h2 className="mb-4 font-display text-xl font-semibold">
          Active proofs
        </h2>
        <div className="space-y-2">
          {openProofs.slice(0, 5).map(({ orderId, orderNumber, proof }) => (
            <Link
              key={proof.id}
              href={`/dashboard/orders/${orderId}`}
              prefetch
              className="flex items-center justify-between gap-3 border border-line bg-white px-4 py-3"
            >
              <div>
                <p className="font-semibold">
                  {orderNumber} · Proof v{proof.version}
                </p>
                <p className="text-sm text-ink-soft">{proof.status}</p>
              </div>
              <Badge tone={StatusTone(proof.status)}>{proof.status}</Badge>
            </Link>
          ))}
          {openProofs.length === 0 ? (
            <p className="text-sm text-ink-soft">No proofs waiting on you.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
