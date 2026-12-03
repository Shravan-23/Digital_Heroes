import Link from "next/link";
import { format } from "date-fns";
import { getSession } from "@/lib/auth";
import { listProofsForUser } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";

export default async function ProofsPage() {
  const session = await getSession();
  const rows = await listProofsForUser(session!.id);

  return (
    <div>
      <p className="page-kicker">Review</p>
      <h1 className="page-title">Proofs</h1>
      <p className="page-lede">
        Version state across every job — who approved what, and when.
      </p>

      <div className="mt-7 space-y-2">
        {rows.map(({ orderId, orderNumber, productName, proof }) => (
          <Link
            key={proof.id}
            href={`/dashboard/orders/${orderId}`}
            prefetch
            className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white px-4 py-3 transition hover:border-ink"
          >
            <div>
              <p className="font-semibold">
                {orderNumber} · v{proof.version}
              </p>
              <p className="text-sm text-ink-soft">{productName}</p>
              {proof.approvedAt ? (
                <p className="mt-1 text-xs text-ok">
                  Approved by {proof.approvedByName || "customer"} ·{" "}
                  {format(new Date(proof.approvedAt), "dd MMM yyyy HH:mm")}
                </p>
              ) : proof.changeRequest ? (
                <p className="mt-1 text-xs text-ink-soft">
                  Change request: “{proof.changeRequest}”
                </p>
              ) : null}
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
