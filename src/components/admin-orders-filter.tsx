"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Input, Select } from "./ui";
import { PIPELINE } from "@/lib/types";

export function AdminOrdersFilter() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [status, setStatus] = useState(params.get("status") || "");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (status) sp.set("status", status);
    router.push(`/admin/orders?${sp.toString()}`);
  }

  return (
    <form onSubmit={apply} className="flex flex-wrap gap-3">
      <div className="min-w-[200px] flex-1">
        <Input
          placeholder="Search customer or order #"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="w-44">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {PIPELINE.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" variant="soft">
        Filter
      </Button>
    </form>
  );
}
