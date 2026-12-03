import { DIVISIONS, getProductsByDivision } from "@/lib/catalogue";
import { SectionHeading } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <SectionHeading
        eyebrow="Live work"
        title="Organised by product family"
        copy="Examples of the jobs this platform takes from browser to press."
      />

      <div className="mt-12 space-y-16">
        {DIVISIONS.map((division) => {
          const products = getProductsByDivision(division.id);
          return (
            <section key={division.id} id={division.id}>
              <div className="mb-5 flex items-end justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p
                    className="font-display text-xs font-semibold uppercase tracking-[0.16em]"
                    style={{ color: division.accent }}
                  >
                    {division.name}
                  </p>
                  <h2
                    className="mt-1 text-xl font-semibold text-ink md:text-2xl"
                    style={{
                      fontFamily: "var(--font-body)",
                      textTransform: "none",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {division.tagline}
                  </h2>
                </div>
                {products[0] ? (
                  <Link
                    href={`/products/${products[0].slug}`}
                    className="font-display text-sm font-semibold tracking-[0.08em] text-ink hover:text-accent"
                  >
                    Configure →
                  </Link>
                ) : null}
              </div>
              <div className="grid gap-0 border border-line sm:grid-cols-2 lg:grid-cols-3">
                {division.galleryImages.map((src, i) => (
                  <figure
                    key={src}
                    className="group relative aspect-[4/3] overflow-hidden border-b border-r border-line bg-paper-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${division.name} sample ${i + 1}`}
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-4 text-sm text-white">
                      <span className="font-display tracking-wide">
                        {division.name} · sample {i + 1}
                      </span>
                    </figcaption>
                  </figure>
                ))}
                {products.map((p) => {
                  const preview =
                    division.galleryImages[0] ?? "/gallery/labels-1.svg";
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden border-b border-r border-line"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preview}
                        alt=""
                        aria-hidden
                        className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `linear-gradient(180deg, ${division.accent}22 0%, rgba(10,10,10,0.9) 72%)`,
                        }}
                      />
                      <div className="relative p-5 text-white">
                        <p className="font-display text-[11px] font-semibold tracking-[0.14em] text-white/70">
                          Configurator
                        </p>
                        <h3 className="mt-2 font-display text-xl font-semibold tracking-wide">
                          {p.name}
                        </h3>
                        <p
                          className="mt-2 line-clamp-2 text-sm text-white/75"
                          style={{
                            fontFamily: "var(--font-body)",
                            textTransform: "none",
                            letterSpacing: "normal",
                          }}
                        >
                          {p.description}
                        </p>
                        <p className="mt-3 font-display text-xs font-semibold tracking-[0.12em]">
                          Open →
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
