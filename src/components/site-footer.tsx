import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-ink text-[#f5f6f8]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div>
          <p className="site-brand text-2xl text-white">Digital Heroes Print</p>
          <div className="press-rule mt-4 max-w-[5rem]" />
          <p
            className="mt-4 max-w-sm text-sm leading-relaxed text-white/60"
            style={{ fontFamily: "var(--font-body)", textTransform: "none", letterSpacing: "normal" }}
          >
            Six divisions. One owned web-to-print platform — configure, design,
            proof and produce without catalogue bloat.
          </p>
        </div>
        <div>
          <p className="font-display text-xs font-semibold tracking-[0.16em] text-white/45">
            Platform
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/75" style={{ fontFamily: "var(--font-body)", textTransform: "none" }}>
            <li>
              <Link href="/#divisions" className="hover:text-white">
                Product divisions
              </Link>
            </li>
            <li>
              <Link href="/gallery" className="hover:text-white">
                Work gallery
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white">
                Customer login
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white">
                Production console
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-display text-xs font-semibold tracking-[0.16em] text-white/45">
            Demo access
          </p>
          <ul className="mt-4 space-y-2 text-sm text-white/75" style={{ fontFamily: "var(--font-body)", textTransform: "none" }}>
            <li>admin@digitalheroes.print</li>
            <li>customer@digitalheroes.print</li>
            <li className="text-white/40">Passwords in README</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-white/40 md:px-6">
          <span>© 2026 Digital Heroes · Selection assignment</span>
          <span className="font-display tracking-[0.12em]">Transactional · Not subscription</span>
        </div>
      </div>
    </footer>
  );
}
