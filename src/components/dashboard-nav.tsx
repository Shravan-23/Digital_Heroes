"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { signOutEverywhere } from "@/lib/logout-client";

const links = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/orders", label: "Orders" },
  { href: "/dashboard/designs", label: "Saved designs" },
  { href: "/dashboard/proofs", label: "Proofs" },
  { href: "/dashboard/settings", label: "Settings" },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav() {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  async function logout() {
    await signOutEverywhere();
    window.location.assign("/");
  }

  return (
    <aside className="dash-rail">
      <div className="dash-rail__head">
        <p className="dash-rail__eyebrow">Workspace</p>
        <p className="dash-rail__title">Customer</p>
      </div>
      <nav className="dash-rail__nav" aria-busy={pending}>
        {links.map((l) => {
          const active = isActive(pathname, l.href, l.exact);
          return (
            <Link
              key={l.href}
              href={l.href}
              prefetch
              onClick={() => startTransition(() => {})}
              className={cn("dash-rail__link", active && "is-active")}
              aria-current={active ? "page" : undefined}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
      <button type="button" className="dash-rail__signout" onClick={logout}>
        Sign out
      </button>
      {pending ? (
        <p className="dash-rail__hint">Loading…</p>
      ) : null}
    </aside>
  );
}
