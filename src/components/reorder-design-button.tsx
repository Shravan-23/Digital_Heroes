"use client";

import { useState } from "react";
import { Button } from "./ui";

export function ReorderDesignButton({ designId }: { designId: string }) {
  const [busy, setBusy] = useState(false);

  async function reorder() {
    setBusy(true);
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reorder", designId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      window.location.assign(`/dashboard/orders/${data.order.id}?placed=1`);
    } catch {
      alert("Reorder failed — please try again");
      setBusy(false);
    }
  }

  return (
    <Button size="sm" disabled={busy} onClick={reorder} type="button">
      {busy ? "Reordering…" : "One-click reorder"}
    </Button>
  );
}
