import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listOrdersForUser } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";

export default async function ProofsPage() {
  const session = await getSession();
  const orders = await listOrdersForUser(session!.id);
  const rows = orders.flatMap((o) =>
    (o.proofs || []).map((p) => ({ order: o, proof: p }))
  );

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Proofs</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Version state across every job — who approved what, and when.
      </p>

      <div className="mt-6 space-y-3">
        {rows.map(({ order, proof }) => (
          <Link
            key={proof.id}
            href={`/dashboard/orders/${order.id}`}
            className="panel flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div>
              <p className="font-semibold">
                {order.orderNumber} · v{proof.version}
              </p>
              <p className="text-sm text-ink-soft">{order.product?.name}</p>
            </div>
            <Badge tone={StatusTone(proof.status)}>{proof.status}</Badge>
          </Link>
        ))}
        {rows.length === 0 ? (
          <p className="text-sm text-ink-soft">No proofs yet.</p>
        ) : null}
      </div>
    </div>
  );
}
