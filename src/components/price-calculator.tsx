"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { calculatePrice, formatMoney } from "@/lib/pricing";
import { Button, Input, Select } from "./ui";
import Link from "next/link";

export function PriceCalculator({ product }: { product: Product }) {
  const [sizeId, setSizeId] = useState(product.sizeOptions[0]?.id ?? "");
  const [materialId, setMaterialId] = useState(
    product.materialOptions[0]?.id ?? ""
  );
  const [orientation, setOrientation] = useState<"portrait" | "landscape">(
    product.orientationOptions[0] ?? "portrait"
  );
  const [quantity, setQuantity] = useState(product.minQty);

  const price = useMemo(() => {
    try {
      return calculatePrice(product, {
        sizeId,
        materialId,
        orientation,
        quantity,
      });
    } catch {
      return null;
    }
  }, [product, sizeId, materialId, orientation, quantity]);

  return (
    <div className="panel overflow-hidden">
      <div className="border-b border-line bg-ink px-5 py-4 text-white">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              Instant calculator
            </p>
            <h3 className="font-display text-xl font-semibold">{product.name}</h3>
          </div>
          <span className="live-pulse rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
            Live
          </span>
        </div>
      </div>

      <div className="grid gap-4 p-5 md:grid-cols-2">
        <Select
          label="Size"
          value={sizeId}
          onChange={(e) => setSizeId(e.target.value)}
        >
          {product.sizeOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
        <Select
          label="Material"
          value={materialId}
          onChange={(e) => setMaterialId(e.target.value)}
        >
          {product.materialOptions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </Select>
        <Select
          label="Orientation"
          value={orientation}
          onChange={(e) =>
            setOrientation(e.target.value as "portrait" | "landscape")
          }
        >
          {product.orientationOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
        <Input
          label="Quantity"
          type="number"
          min={product.minQty}
          max={product.maxQty}
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
        />
      </div>

      {price ? (
        <div className="border-t border-line bg-paper-2/60 px-5 py-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
                VAT-inclusive total
              </p>
              <p className="font-display text-4xl font-semibold tracking-tight">
                {formatMoney(price.total)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {formatMoney(price.perUnitFinal)} / unit
                {price.discountPct > 0 ? (
                  <span className="ml-2 text-ok">
                    · {price.discountPct}% volume discount
                  </span>
                ) : (
                  <span className="ml-2">
                    · discounts from{" "}
                    {product.volumeDiscounts[0]?.minQty ?? 100}+ units
                  </span>
                )}
              </p>
            </div>
            <Link href={`/products/${product.slug}`}>
              <Button>Configure & design</Button>
            </Link>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-xs text-ink-soft">
            <div>
              <dt>Subtotal</dt>
              <dd className="font-semibold text-ink">
                {formatMoney(price.subtotal)}
              </dd>
            </div>
            <div>
              <dt>VAT ({price.taxPct}%)</dt>
              <dd className="font-semibold text-ink">
                {formatMoney(price.taxAmount)}
              </dd>
            </div>
            <div>
              <dt>List unit</dt>
              <dd className="font-semibold text-ink">
                {formatMoney(price.unitPrice)}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </div>
  );
}
