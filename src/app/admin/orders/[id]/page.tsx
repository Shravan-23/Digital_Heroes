import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderById, listOrderEvents } from "@/lib/orders";
import { Badge, StatusTone } from "@/components/ui";
import { Pipeline } from "@/components/pipeline";
import { AdminOrderControls } from "@/components/admin-order-controls";
import { formatMoney } from "@/lib/pricing";
import { format } from "date-fns";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();
  const events = await listOrderEvents(id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/orders"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
        >
          ← Jobs
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold">
              {order.orderNumber}
            </h1>
            <p className="text-ink-soft">
              {order.user?.fullName} · {order.user?.email}
            </p>
          </div>
          <div className="flex gap-2">
            {order.filesUnlocked ? (
              <Badge tone="ok">Files ready</Badge>
            ) : (
              <Badge tone="warn">Files locked</Badge>
            )}
            <Badge tone={StatusTone(order.status)}>{order.status}</Badge>
          </div>
        </div>
      </div>

      <div className="panel p-5">
        <Pipeline status={order.status} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="panel p-5">
            <h2 className="font-display text-xl font-semibold">Job ticket</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-soft">Product</dt>
                <dd className="font-semibold">{order.product?.name}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Qty</dt>
                <dd className="font-semibold">{order.quantity}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Size / material</dt>
                <dd className="font-semibold">
                  {order.config.sizeId} / {order.config.materialId}
                </dd>
              </div>
              <div>
                <dt className="text-ink-soft">Total</dt>
                <dd className="font-semibold">{formatMoney(order.total)}</dd>
              </div>
            </dl>
            {order.variableDataCsv ? (
              <pre className="mt-4 max-h-40 overflow-auto rounded-[2px] bg-paper-2 p-3 text-xs">
                {order.variableDataCsv}
              </pre>
            ) : null}
          </div>

          <div className="panel p-5">
            <h2 className="font-display text-xl font-semibold">Event log</h2>
            <ul className="mt-3 space-y-3">
              {events.map((e) => (
                <li
                  key={e.id}
                  className="border-b border-line pb-3 text-sm last:border-0"
                >
                  <p className="font-semibold">
                    {e.fromStatus ? `${e.fromStatus} → ` : ""}
                    {e.toStatus}
                  </p>
                  <p className="text-ink-soft">{e.note}</p>
                  <p className="text-xs text-ink-soft">
                    {format(new Date(e.createdAt), "dd MMM yyyy HH:mm")}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {order.accountingPayload ? (
            <div className="panel p-5">
              <h2 className="font-display text-xl font-semibold">
                Xero-ready payload
              </h2>
              <pre className="mt-3 max-h-56 overflow-auto rounded-[2px] bg-ink p-3 text-xs text-white/85">
                {JSON.stringify(order.accountingPayload, null, 2)}
              </pre>
            </div>
          ) : null}
        </div>

        <AdminOrderControls order={order} />
      </div>
    </div>
  );
}
