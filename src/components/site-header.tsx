import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Button } from "./ui";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-[#f7f7f4]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center bg-ink text-[11px] font-bold text-white transition group-hover:bg-accent">
            DH
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            Digital Heroes
            <span className="ml-1.5 hidden text-xs font-medium uppercase tracking-[0.14em] text-ink-soft sm:inline">
              Print
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex">
          <Link href="/#divisions" className="hover:text-ink">
            Divisions
          </Link>
          <Link href="/gallery" className="hover:text-ink">
            Gallery
          </Link>
          <Link href="/#pricing" className="hover:text-ink">
            Pricing
          </Link>
          {session?.role === "admin" ? (
            <Link href="/admin" className="hover:text-ink">
              Production
            </Link>
          ) : null}
          {session ? (
            <Link href="/dashboard" className="hover:text-ink">
              Dashboard
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <span className="hidden text-sm text-ink-soft sm:inline">
                {session.fullName.split(" ")[0]}
              </span>
              <Link href="/dashboard">
                <Button size="sm" variant="soft">
                  Account
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:block">
                <Button size="sm" variant="ghost">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Start order</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
