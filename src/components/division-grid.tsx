import Link from "next/link";
import { DIVISIONS, getProductsByDivision } from "@/lib/catalogue";

export function DivisionGrid() {
  return (
    <div className="grid gap-0 border border-line sm:grid-cols-2 lg:grid-cols-3">
      {DIVISIONS.map((division, i) => {
        const products = getProductsByDivision(division.id);
        const href = products[0]
          ? `/products/${products[0].slug}`
          : "/gallery";
        return (
          <Link
            key={division.id}
            href={href}
            className="division-tile rise group"
            style={{ animationDelay: `${i * 55}ms` }}
          >
            <span
              className="division-tile__bar"
              style={{ background: division.accent }}
            />
            <div className="flex items-start justify-between gap-3 pl-2">
              <p className="font-display text-[11px] font-semibold tracking-[0.16em] text-ink-soft">
                0{division.sortOrder}
              </p>
              <span
                className="h-2 w-2"
                style={{ background: division.accent }}
                aria-hidden
              />
            </div>
            <h3 className="mt-5 pl-2 font-display text-2xl font-semibold tracking-wide">
              {division.name}
            </h3>
            <p
              className="mt-2 pl-2 text-sm leading-relaxed text-ink-soft"
              style={{
                fontFamily: "var(--font-body)",
                textTransform: "none",
                letterSpacing: "normal",
              }}
            >
              {division.tagline}
            </p>
            <p className="mt-6 pl-2 font-display text-xs font-semibold tracking-[0.14em] text-ink transition group-hover:text-accent">
              Open configurator →
            </p>
          </Link>
        );
      })}
    </div>
  );
}
