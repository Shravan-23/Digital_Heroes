import Link from "next/link";
import { listAllOrders } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";
import { format } from "date-fns";

/**
 * Completed jobs are retained here for fast retrieval on repeat / event orders.
 * PRD §11.06 Archive.
 */
export default async function AdminArchivePage() {
  const orders = await listAllOrders({ archivedOnly: true });

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Archive</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Completed work retained for repeat jobs and event re-orders. Nothing is
        deleted from the production record.
      </p>

      <div className="mt-6 space-y-2">
        {orders.map((o) => (
          <Link
            key={o.id}
            href={`/admin/orders/${o.id}`}
            className="panel flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div>
              <p className="font-semibold">{o.orderNumber}</p>
              <p className="text-sm text-ink-soft">
                {o.product?.name} · {o.user?.fullName} ·{" "}
                {format(new Date(o.updatedAt || o.createdAt), "dd MMM yyyy")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">{formatMoney(o.total)}</span>
              <Badge tone={StatusTone(o.status)}>{o.status}</Badge>
              {o.filesUnlocked ? (
                <Badge tone="ok">Files kept</Badge>
              ) : null}
            </div>
          </Link>
        ))}
        {orders.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No completed jobs yet — archive fills as the pipeline finishes work.
          </p>
        ) : null}
      </div>
    </div>
  );
}
