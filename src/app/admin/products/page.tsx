import { DIVISIONS, PRODUCTS } from "@/lib/catalogue";
import { formatMoney } from "@/lib/pricing";
import { Badge } from "@/components/ui";
import Link from "next/link";

export default function AdminProductsPage() {
  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">Products & templates</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Parameter-driven catalogue — one product models many size/material
        variants. Seed lives in code; Supabase schema supports the same shape.
      </p>

      <div className="mt-8 space-y-8">
        {DIVISIONS.map((d) => (
          <section key={d.id}>
            <div className="mb-3 flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: d.accent }}
              />
              <h2 className="font-display text-xl font-semibold">{d.name}</h2>
            </div>
            <div className="space-y-2">
              {PRODUCTS.filter((p) => p.divisionId === d.id).map((p) => (
                <div
                  key={p.id}
                  className="panel flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-sm text-ink-soft">
                      Base {formatMoney(p.basePrice)} · {p.sizeOptions.length} sizes ·{" "}
                      {p.materialOptions.length} materials · bleed {p.bleedMm}mm
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.supportsVariableData ? (
                      <Badge tone="info">CSV merge</Badge>
                    ) : null}
                    <Badge tone="ok">Active</Badge>
                    <Link
                      href={`/products/${p.slug}`}
                      className="text-sm font-semibold hover:text-accent"
                    >
                      Open →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
