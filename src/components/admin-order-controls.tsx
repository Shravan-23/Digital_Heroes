"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Order, OrderStatus } from "@/lib/types";
import { PIPELINE } from "@/lib/types";
import { Button, Select } from "./ui";

export function AdminOrderControls({ order }: { order: Order }) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note: `Moved to ${status}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel space-y-3 p-4">
      <p className="font-display text-lg font-semibold">Advance pipeline</p>
      <Select
        label="Status"
        value={status}
        onChange={(e) => setStatus(e.target.value as OrderStatus)}
      >
        {PIPELINE.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
        <option value="cancelled">cancelled</option>
      </Select>
      <Button type="button" disabled={busy} onClick={save}>
        {busy ? "Updating…" : "Update status"}
      </Button>
      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : null}

      <div className="border-t border-line pt-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
          Production files
        </p>
        {order.filesUnlocked ? (
          <ul className="space-y-2">
            {(order.printFiles || []).map((f) => (
              <li key={f.id}>
                <a
                  className="text-sm font-semibold text-accent hover:underline"
                  href={`/api/orders/${order.id}/files/${f.id}`}
                >
                  Download {f.fileName}
                </a>
              </li>
            ))}
            {(order.printFiles || []).length === 0 ? (
              <p className="text-sm text-ink-soft">
                Approved — files generating / none on disk yet. Re-approve if needed.
              </p>
            ) : null}
          </ul>
        ) : (
          <p className="text-sm text-warn">
            Locked — waiting for customer proof approval.
          </p>
        )}
      </div>
    </div>
  );
}
