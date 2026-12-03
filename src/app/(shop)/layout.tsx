import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[70vh]">
        <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-16 text-sm text-ink-soft">Loading…</div>}>
          {children}
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
