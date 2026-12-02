"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Order, Proof } from "@/lib/types";
import { Button, Textarea } from "./ui";

export function OrderActions({
  order,
  latestProof,
}: {
  order: Order;
  latestProof?: Proof;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    if (!latestProof) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", version: latestProof.version }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function requestChanges() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "changes",
          message: message || "Please revise the proof",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function reorder() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/dashboard/orders/${data.order.id}?placed=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed");
    } finally {
      setBusy(false);
    }
  }

  const canAct =
    latestProof &&
    (latestProof.status === "pending" ||
      latestProof.status === "changes_requested") &&
    !order.filesUnlocked;

  return (
    <div className="space-y-4">
      {canAct ? (
        <div className="panel space-y-3 p-4">
          <p className="font-display text-lg font-semibold">
            Proof v{latestProof.version}
          </p>
          <p className="text-sm text-ink-soft">
            Approve to unlock production files, or request a new version.
          </p>
          <Textarea
            label="Change request"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What needs changing?"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={approve}>
              Approve proof
            </Button>
            <Button
              type="button"
              variant="soft"
              disabled={busy}
              onClick={requestChanges}
            >
              Request changes
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <a href={`/api/invoices/${order.id}`} target="_blank" rel="noreferrer">
          <Button type="button" variant="soft">
            Download invoice
          </Button>
        </a>
        {order.designId ? (
          <Button type="button" variant="ghost" disabled={busy} onClick={reorder}>
            One-click reorder
          </Button>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-[2px] bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
