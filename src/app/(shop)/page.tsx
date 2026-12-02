import Link from "next/link";
import { DivisionGrid } from "@/components/division-grid";
import { PriceCalculator } from "@/components/price-calculator";
import { Button, SectionHeading } from "@/components/ui";
import { DIVISIONS, PRODUCTS } from "@/lib/catalogue";

export default function HomePage() {
  const featured = PRODUCTS[1];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div className="grid-noise absolute inset-0 opacity-70" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1.15fr_0.85fr] md:px-6 md:py-24">
          <div className="rise">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Web-to-print · Six divisions · One roof
            </p>
            <h1 className="mt-4 font-display text-5xl font-semibold leading-[0.95] tracking-tight text-ink md:text-7xl">
              Digital Heroes
              <span className="block text-ink-soft">Print</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
              Configure size and material, design inside real print areas, approve
              a proof, and send production-ready files to the floor — without a
              quote form in sight.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/#divisions">
                <Button size="lg">Browse divisions</Button>
              </Link>
              <Link href="/gallery">
                <Button size="lg" variant="ghost">
                  View live work
                </Button>
              </Link>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ["6", "Divisions"],
                ["Live", "Pricing"],
                ["1-click", "Reorder"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-display text-2xl font-semibold text-ink">{k}</dt>
                  <dd className="text-xs uppercase tracking-[0.12em] text-ink-soft">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rise rise-delay-2 relative min-h-[340px] overflow-hidden border border-line bg-ink text-white">
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "url(https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=1200&q=80)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-6 md:p-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                Featured · Race plates
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold">
                Variable data that fits the plate
              </h2>
              <p className="mt-2 max-w-sm text-sm text-white/70">
                CSV merge, shrink-to-fit numbers, waterproof stock — from trail
                series to festival fields.
              </p>
              <Link href={`/products/${featured.slug}`} className="mt-5">
                <Button>Configure race plates</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="divisions" className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <SectionHeading
          eyebrow="Product hub"
          title="Equal-weight tiles. Six ways to print."
          copy="A small catalogue powered by flexible logic — size, material and quantity are configured, not pre-listed as duplicate SKUs."
        />
        <div className="mt-10">
          <DivisionGrid />
        </div>
      </section>

      <section id="pricing" className="border-y border-line bg-paper-2/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-2 md:px-6 md:py-20">
          <SectionHeading
            eyebrow="Instant calculator"
            title="Price updates as options change."
            copy="Per-unit pricing by product, size and quantity. Volume discounts kick in automatically from defined quantity floors. VAT-inclusive totals — no surprises at checkout."
          />
          <PriceCalculator product={featured} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <SectionHeading
          eyebrow="How it runs"
          title="Browse. Configure. Proof. Produce."
          copy="Customers never see production files. Staff get a single pipeline from quote to completed — with unlocked print-ready PDFs only after approval."
        />
        <ol className="mt-10 grid gap-3 md:grid-cols-4">
          {[
            ["01", "Configure", "Pick size, material, orientation and quantity."],
            ["02", "Design", "Edit inside print areas or upload finished artwork."],
            ["03", "Proof", "Versioned proofs with change requests and approval logs."],
            ["04", "Produce", "Server-side PDF / CSV merge lands in the job queue."],
          ].map(([n, t, c]) => (
            <li key={n} className="panel p-5">
              <p className="font-display text-sm font-semibold text-accent">{n}</p>
              <h3 className="mt-3 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-ink-soft">{c}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
        <div className="panel overflow-hidden">
          <div className="grid md:grid-cols-[1fr_1fr]">
            <div className="border-b border-line p-8 md:border-b-0 md:border-r md:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                Gallery by family
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold">
                Real work, organised by division
              </h2>
              <p className="mt-3 text-ink-soft">
                Browse examples across {DIVISIONS.length} product families before
                you configure your own job.
              </p>
              <Link href="/gallery" className="mt-6 inline-block">
                <Button variant="ghost">Open gallery</Button>
              </Link>
            </div>
            <div className="grid grid-cols-2">
              {DIVISIONS.slice(0, 4).map((d) => (
                <Link
                  key={d.id}
                  href="/gallery"
                  className="group relative min-h-36 overflow-hidden border-b border-r border-line last:border-r-0"
                >
                  <div
                    className="absolute inset-0 transition duration-500 group-hover:scale-105"
                    style={{
                      backgroundImage: `url(${d.galleryImages[0]})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                  <div className="absolute inset-0 bg-black/45 transition group-hover:bg-black/30" />
                  <p className="relative p-4 font-display text-sm font-semibold text-white">
                    {d.name}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
