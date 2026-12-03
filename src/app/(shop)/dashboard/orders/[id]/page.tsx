import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getOrderById } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { formatMoney } from "@/lib/pricing";
import { Pipeline } from "@/components/pipeline";
import { OrderActions } from "@/components/order-actions";
import { ConfirmStripeReturn } from "@/components/confirm-stripe-return";
import { format } from "date-fns";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    placed?: string;
    paid?: string;
    cancelled?: string;
    session_id?: string;
  }>;
}) {
  const session = await getSession();
  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrderById(id);
  if (!order || order.userId !== session!.id) notFound();

  const latestProof = [...(order.proofs || [])].sort(
    (a, b) => b.version - a.version
  )[0];

  return (
    <div className="space-y-6">
      <ConfirmStripeReturn
        orderId={order.id}
        shouldConfirm={sp.paid === "1"}
        stripeSessionId={sp.session_id}
      />
      {sp.placed && sp.paid !== "1" ? (
        <div className="border border-ok/30 bg-emerald-50 px-4 py-3 text-sm text-ok">
          Order placed. Review and approve the proof to release production files.
        </div>
      ) : null}
      {sp.cancelled ? (
        <div className="border border-warn/30 bg-amber-50 px-4 py-3 text-sm text-warn">
          Stripe checkout was cancelled. You can pay again from a new order.
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/orders"
            className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
          >
            ← Orders
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold">
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-ink-soft">
            {order.product?.name} ·{" "}
            {format(new Date(order.createdAt), "dd MMM yyyy HH:mm")}
          </p>
        </div>
        <Badge tone={StatusTone(order.status)}>{order.status}</Badge>
      </div>

      <div className="panel p-5">
        <Pipeline status={order.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel space-y-3 p-5">
          <h2 className="font-display text-xl font-semibold">Configuration</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Quantity</dt>
              <dd className="font-semibold">{order.quantity}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Size</dt>
              <dd className="font-semibold">{order.config.sizeId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Material</dt>
              <dd className="font-semibold">{order.config.materialId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Discount</dt>
              <dd className="font-semibold">{order.discountPct}%</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-2">
              <dt className="text-ink-soft">Total (VAT incl.)</dt>
              <dd className="font-display text-xl font-semibold">
                {formatMoney(order.total)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="panel space-y-3 p-5">
          <h2 className="font-display text-xl font-semibold">Proof versions</h2>
          <ul className="space-y-2">
            {(order.proofs || []).map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0"
              >
                <span>
                  v{p.version}
                  {p.changeRequest ? (
                    <span className="mt-1 block text-xs text-ink-soft">
                      “{p.changeRequest}”
                    </span>
                  ) : null}
                  {p.approvedAt ? (
                    <span className="mt-1 block text-xs text-ok">
                      Approved by {p.approvedByName || "customer"} ·{" "}
                      {format(new Date(p.approvedAt), "dd MMM yyyy HH:mm")}
                    </span>
                  ) : null}
                </span>
                <Badge tone={StatusTone(p.status)}>{p.status}</Badge>
              </li>
            ))}
          </ul>
          {order.filesUnlocked ? (
            <p className="text-sm text-ok">
              Print-ready files unlocked for production (admin download).
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              Production files remain locked until you approve a proof.
            </p>
          )}
        </div>
      </div>

      {latestProof?.previewUrl ? (
        <div className="panel p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
            Proof preview
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={latestProof.previewUrl}
            alt="Proof preview"
            className="mx-auto max-h-[420px] border border-line bg-white"
          />
        </div>
      ) : null}

      <OrderActions order={order} latestProof={latestProof} />
    </div>
  );
}
