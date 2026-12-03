import { notFound, redirect } from "next/navigation";
import { PrintDesigner } from "@/components/designer/print-designer";
import { Badge } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { getDivision, getProductBySlug } from "@/lib/catalogue";
import { formatMoney } from "@/lib/pricing";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  // Belt-and-suspenders with middleware: design tools require auth
  const session = await getSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/products/${slug}`)}`);
  }

  const division = getDivision(product.divisionId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <div className="mb-8 max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">{division?.name}</Badge>
          {product.supportsVariableData ? (
            <Badge tone="info">Variable data</Badge>
          ) : null}
        </div>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          {product.name}
        </h1>
        <p className="mt-3 text-lg text-ink-soft">{product.description}</p>
        <p className="mt-4 text-sm text-ink-soft">
          From {formatMoney(product.basePrice)} base unit · bleed {product.bleedMm}
          mm · {product.dpi} dpi production output
        </p>
      </div>

      <PrintDesigner product={product} />
    </div>
  );
}
