import Link from "next/link";
import { DIVISIONS, getProductsByDivision } from "@/lib/catalogue";

export function DivisionGrid() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {DIVISIONS.map((division, i) => {
        const products = getProductsByDivision(division.id);
        const href = products[0]
          ? `/products/${products[0].slug}`
          : "/gallery";
        return (
          <Link
            key={division.id}
            href={href}
            className="group panel relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:border-ink"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div
              className="absolute inset-x-0 top-0 h-1 transition-all group-hover:h-1.5"
              style={{ background: division.accent }}
            />
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
                0{division.sortOrder}
              </p>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: division.accent }}
              />
            </div>
            <h3 className="mt-6 font-display text-2xl font-semibold tracking-tight">
              {division.name}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              {division.tagline}
            </p>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition group-hover:text-accent">
              Open configurator →
            </p>
          </Link>
        );
      })}
    </div>
  );
}
