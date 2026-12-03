"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Input, Select } from "./ui";
import { DIVISIONS, PRODUCTS } from "@/lib/catalogue";
import { PIPELINE } from "@/lib/types";

export function AdminOrdersFilter() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [status, setStatus] = useState(params.get("status") || "");
  const [productId, setProductId] = useState(params.get("productId") || "");
  const [divisionId, setDivisionId] = useState(params.get("divisionId") || "");
  const [dateFrom, setDateFrom] = useState(params.get("dateFrom") || "");
  const [dateTo, setDateTo] = useState(params.get("dateTo") || "");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (status) sp.set("status", status);
    if (productId) sp.set("productId", productId);
    if (divisionId) sp.set("divisionId", divisionId);
    if (dateFrom) sp.set("dateFrom", dateFrom);
    if (dateTo) sp.set("dateTo", dateTo);
    router.push(`/admin/orders?${sp.toString()}`);
  }

  const productChoices = PRODUCTS.filter(
    (p) => !divisionId || p.divisionId === divisionId
  );

  return (
    <form onSubmit={apply} className="flex flex-wrap gap-3">
      <div className="min-w-[180px] flex-1">
        <Input
          placeholder="Search customer or order #"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="w-40">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {PIPELINE.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>
      <div className="w-44">
        <Select
          value={divisionId}
          onChange={(e) => {
            setDivisionId(e.target.value);
            setProductId("");
          }}
        >
          <option value="">All divisions</option>
          {DIVISIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="w-48">
        <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">All products</option>
          {productChoices.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="w-40">
        <Input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          aria-label="From date"
        />
      </div>
      <div className="w-40">
        <Input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          aria-label="To date"
        />
      </div>
      <Button type="submit" variant="soft">
        Filter
      </Button>
    </form>
  );
}
