import Link from "next/link";
import { HeaderAccount } from "./header-account";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[color-mix(in_srgb,var(--paper)_92%,white)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href="/" prefetch className="flex items-center gap-2.5">
          <span className="site-mark mark-in">DH</span>
          <span className="site-brand text-lg text-ink">
            Digital Heroes
            <span className="ml-1.5 hidden text-[11px] font-semibold tracking-[0.16em] text-ink-soft sm:inline">
              Print
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex">
          <Link href="/#divisions" prefetch className="hover:text-ink">
            Divisions
          </Link>
          <Link href="/gallery" prefetch className="hover:text-ink">
            Gallery
          </Link>
          <Link href="/#pricing" prefetch className="hover:text-ink">
            Pricing
          </Link>
          <Link href="/dashboard" prefetch className="hover:text-ink">
            Dashboard
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <HeaderAccount />
        </div>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-70" />
    </header>
  );
}
