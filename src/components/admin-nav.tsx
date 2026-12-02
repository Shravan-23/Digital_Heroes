"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "./ui";

const links = [
  { href: "/admin", label: "Pipeline" },
  { href: "/admin/orders", label: "Jobs" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/reports", label: "Reports" },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="panel h-fit p-4 md:sticky md:top-24">
      <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
        Production
      </p>
      <nav className="mt-3 space-y-1">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "block rounded-[2px] px-3 py-2.5 text-sm font-medium transition",
              pathname === l.href
                ? "bg-ink text-white"
                : "text-ink-soft hover:bg-paper-2 hover:text-ink"
            )}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <Button
        type="button"
        variant="soft"
        size="sm"
        className="mt-4 w-full"
        onClick={logout}
      >
        Sign out
      </Button>
    </aside>
  );
}
