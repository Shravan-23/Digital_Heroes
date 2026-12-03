"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  const [, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<"approve" | "changes" | "reorder" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"approved" | "changes" | null>(null);

  async function approve() {
    if (!latestProof) return;
    setBusy("approve");
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          version: latestProof.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Approve failed");
      setOutcome("approved");
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  async function requestChanges() {
    setBusy("changes");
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
      if (!res.ok) throw new Error(data.error || "Request failed");
      setMessage("");
      setOutcome("changes");
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  async function reorder() {
    setBusy("reorder");
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reorder failed");
      window.location.assign(`/dashboard/orders/${data.order.id}?placed=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reorder failed");
      setBusy(null);
    }
  }

  const canAct =
    !outcome &&
    latestProof &&
    (latestProof.status === "pending" ||
      latestProof.status === "changes_requested") &&
    !order.filesUnlocked;

  return (
    <div className="space-y-4">
      {outcome === "approved" ? (
        <div className="border border-ok/30 bg-emerald-50 px-4 py-3 text-sm text-ok">
          Proof approved. Production files are unlocking in the background.
        </div>
      ) : null}
      {outcome === "changes" ? (
        <div className="border border-line bg-paper-2 px-4 py-3 text-sm text-ink">
          Change request logged — a new proof version is ready.
        </div>
      ) : null}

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
            <Button
              type="button"
              disabled={busy !== null}
              onClick={approve}
            >
              {busy === "approve" ? "Approving…" : "Approve proof"}
            </Button>
            <Button
              type="button"
              variant="soft"
              disabled={busy !== null}
              onClick={requestChanges}
            >
              {busy === "changes" ? "Sending…" : "Request changes"}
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
          <Button
            type="button"
            variant="ghost"
            disabled={busy !== null}
            onClick={reorder}
          >
            {busy === "reorder" ? "Reordering…" : "One-click reorder"}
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
