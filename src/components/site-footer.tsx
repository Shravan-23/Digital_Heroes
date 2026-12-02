import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-[#111] text-[#f3f3f0]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div>
          <p className="font-display text-2xl font-semibold">Digital Heroes Print</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
            Six divisions. One owned web-to-print platform — configure, design,
            proof and produce without the catalogue bloat.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/45">
            Platform
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>
              <Link href="/#divisions">Product divisions</Link>
            </li>
            <li>
              <Link href="/gallery">Work gallery</Link>
            </li>
            <li>
              <Link href="/login">Customer login</Link>
            </li>
            <li>
              <Link href="/admin">Production console</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/45">
            Demo access
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/75">
            <li>admin@digitalheroes.print</li>
            <li>customer@digitalheroes.print</li>
            <li className="text-white/45">Passwords in README</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-xs text-white/40 md:px-6">
          <span>© 2026 Digital Heroes · Selection assignment</span>
          <span>Transactional · Not subscription</span>
        </div>
      </div>
    </footer>
  );
}
