import Link from "next/link";
import { DivisionGrid } from "@/components/division-grid";
import { PriceCalculator } from "@/components/price-calculator";
import { Button, SectionHeading } from "@/components/ui";
import { DIVISIONS, PRODUCTS } from "@/lib/catalogue";

export default function HomePage() {
  const featured = PRODUCTS[1];

  return (
    <div>
      <section className="hero-plane register-marks">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/gallery/hero-race.svg"
          alt=""
          aria-hidden
          className="hero-plane__media"
        />
        <div className="hero-plane__veil" />
        <div className="relative mx-auto flex min-h-[inherit] max-w-6xl flex-col justify-end px-4 py-16 md:px-6 md:py-20">
          <div className="rise max-w-xl">
            <p className="site-brand text-4xl text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)] md:text-6xl lg:text-7xl">
              Digital Heroes Print
            </p>
            <div className="press-rule mt-5 max-w-[9rem]" />
            <h1 className="mt-5 font-display text-2xl font-semibold leading-tight text-white md:text-3xl">
              From browser to press floor
            </h1>
            <p
              className="mt-3 max-w-md text-base leading-relaxed text-white/75 md:text-lg"
              style={{
                fontFamily: "var(--font-body)",
                textTransform: "none",
                letterSpacing: "normal",
              }}
            >
              Configure, design inside real print areas, approve a proof, and
              release production files — six divisions, one owned platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/#divisions" prefetch>
                <Button size="lg">Browse divisions</Button>
              </Link>
              <Link href="/gallery" prefetch>
                <Button size="lg" variant="onDark">
                  View live work
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="divisions" className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <SectionHeading
          eyebrow="Product hub"
          title="Six divisions. Equal weight."
          copy="Parameter-driven products — size, material and quantity are configured, not duplicated as SKUs."
        />
        <div className="mt-10">
          <DivisionGrid />
        </div>
      </section>

      <section id="pricing" className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6 md:py-20">
          <SectionHeading
            eyebrow="Instant calculator"
            title="Price moves with the job."
            copy="Per-unit pricing by product, size and quantity. Volume discounts apply from defined floors. VAT-inclusive totals at a glance."
          />
          <div className="rise rise-delay-1">
            <PriceCalculator product={featured} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <SectionHeading
          eyebrow="Floor pipeline"
          title="Configure. Proof. Produce."
          copy="Customers never see production binaries. Staff run one queue from quote to completed."
        />
        <ol className="mt-10 grid gap-0 border border-line md:grid-cols-4">
          {[
            ["01", "Configure", "Size, material, orientation, quantity."],
            ["02", "Design", "Edit in print areas or upload finished art."],
            ["03", "Proof", "Versioned proofs with change requests."],
            ["04", "Produce", "Server PDF / CSV merge after approval."],
          ].map(([n, t, c], i) => (
            <li
              key={n}
              className={`bg-white p-5 ${i < 3 ? "border-b border-line md:border-b-0 md:border-r" : ""}`}
            >
              <p className="font-display text-sm font-semibold text-accent">{n}</p>
              <h3 className="mt-3 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft normal-case tracking-normal" style={{ fontFamily: "var(--font-body)", textTransform: "none" }}>
                {c}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-ink text-white">
        <div className="mx-auto grid max-w-6xl md:grid-cols-[0.9fr_1.1fr]">
          <div className="border-b border-white/10 p-8 md:border-b-0 md:border-r md:p-12">
            <p className="font-display text-xs font-semibold tracking-[0.16em] text-accent">
              Gallery by family
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold md:text-4xl">
              Work organised for the floor
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65 normal-case tracking-normal" style={{ fontFamily: "var(--font-body)", textTransform: "none" }}>
              Browse examples across {DIVISIONS.length} product families before
              you open a configurator.
            </p>
            <Link href="/gallery" prefetch className="mt-8 inline-block">
              <Button variant="onDark">Open gallery</Button>
            </Link>
          </div>
          <div className="grid grid-cols-2">
            {DIVISIONS.slice(0, 4).map((d) => (
              <Link
                key={d.id}
                href={`/gallery#${d.id}`}
                className="group relative min-h-40 overflow-hidden border-b border-r border-white/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.galleryImages[0]}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <p className="relative p-4 font-display text-sm font-semibold tracking-wide">
                  {d.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-10 md:px-6">
        <p className="font-display text-xl font-semibold tracking-wide text-ink">
          Featured job · Race plates
        </p>
        <Link href={`/products/${featured.slug}`}>
          <Button>Configure race plates</Button>
        </Link>
      </section>
    </div>
  );
}
