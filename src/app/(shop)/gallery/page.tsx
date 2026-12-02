import { DIVISIONS } from "@/lib/catalogue";
import { SectionHeading } from "@/components/ui";
import Link from "next/link";
import { getProductsByDivision } from "@/lib/catalogue";

export const metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <SectionHeading
        eyebrow="Live work"
        title="Organised by product family"
        copy="Examples of the kind of jobs this platform is built to take from browser to press."
      />

      <div className="mt-12 space-y-16">
        {DIVISIONS.map((division) => {
          const products = getProductsByDivision(division.id);
          return (
            <section key={division.id} id={division.id}>
              <div className="mb-5 flex items-end justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-[0.16em]"
                    style={{ color: division.accent }}
                  >
                    {division.name}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold">
                    {division.tagline}
                  </h2>
                </div>
                {products[0] ? (
                  <Link
                    href={`/products/${products[0].slug}`}
                    className="text-sm font-semibold text-ink hover:text-accent"
                  >
                    Configure →
                  </Link>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {division.galleryImages.map((src, i) => (
                  <figure
                    key={src}
                    className="group relative aspect-[4/3] overflow-hidden border border-line bg-paper-2"
                  >
                    <div
                      className="absolute inset-0 transition duration-500 group-hover:scale-[1.03]"
                      style={{
                        backgroundImage: `url(${src})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-sm text-white">
                      {division.name} · sample {i + 1}
                    </figcaption>
                  </figure>
                ))}
                {products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    className="panel flex aspect-[4/3] flex-col justify-between p-5 transition hover:border-ink"
                  >
                    <p className="text-xs uppercase tracking-[0.12em] text-ink-soft">
                      Configurator
                    </p>
                    <div>
                      <h3 className="font-display text-xl font-semibold">{p.name}</h3>
                      <p className="mt-2 line-clamp-3 text-sm text-ink-soft">
                        {p.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
