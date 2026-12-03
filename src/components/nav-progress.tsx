"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Top press-bar — starts on click, finishes when the route settles. */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [active, setActive] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    if (!pending.current && !active) return;
    pending.current = false;
    const done = window.setTimeout(() => setActive(false), 220);
    return () => window.clearTimeout(done);
  }, [pathname, search, active]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const link = target?.closest("a[href]") as HTMLAnchorElement | null;
      const button = target?.closest("button") as HTMLButtonElement | null;

      if (link) {
        const href = link.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
        if (href.startsWith("http") && !href.includes(window.location.host))
          return;
        if (link.target === "_blank") return;
        pending.current = true;
        setActive(true);
        return;
      }

      if (button && !button.disabled) {
        // Brief pulse so every button press feels immediate
        setActive(true);
        window.setTimeout(() => {
          if (!pending.current) setActive(false);
        }, 180);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <div className={`nav-progress ${active ? "is-active" : ""}`} aria-hidden />
  );
}
