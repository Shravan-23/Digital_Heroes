import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listDesigns } from "@/lib/orders";
import { Badge, Button } from "@/components/ui";
import { ReorderDesignButton } from "@/components/reorder-design-button";
import { format } from "date-fns";

export default async function DesignsPage() {
  const session = await getSession();
  const designs = await listDesigns(session!.id);

  return (
    <div>
      <p className="page-kicker">Library</p>
      <h1 className="page-title">Saved designs</h1>
      <p className="page-lede">
        Approved artwork stays on your account for fast repeat ordering.
      </p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        {designs.map((d) => (
          <article key={d.id} className="overflow-hidden border border-line bg-white">
            <div className="aspect-[4/3] bg-[#ecece7]">
              {d.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={d.previewUrl}
                  alt={d.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="grid h-full place-items-center text-sm text-ink-soft">
                  No preview
                </div>
              )}
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold">{d.name}</h2>
                  <p className="text-sm text-ink-soft">{d.product?.name}</p>
                </div>
                {d.isApproved ? (
                  <Badge tone="ok">Approved</Badge>
                ) : (
                  <Badge>Draft</Badge>
                )}
              </div>
              <p className="text-xs text-ink-soft">
                Updated {format(new Date(d.updatedAt), "dd MMM yyyy")}
              </p>
              <div className="flex flex-wrap gap-2">
                <ReorderDesignButton designId={d.id} />
                {d.product ? (
                  <Link href={`/products/${d.product.slug}`} prefetch>
                    <Button size="sm" variant="soft">
                      Open product
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>

      {designs.length === 0 ? (
        <div className="mt-6 border border-line bg-white px-6 py-10 text-center">
          <p className="font-display text-xl font-semibold">No saved designs</p>
          <p className="mt-2 text-sm text-ink-soft">
            Designs are stored when you configure a product and save or checkout.
          </p>
        </div>
      ) : null}
    </div>
  );
}
