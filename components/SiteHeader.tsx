import Image from "next/image";
import Link from "next/link";
import { demo, nav, site } from "@/lib/site";

// The header names the company (WSD29) beside the turbofan of the channel's logo (brand/README.md), so the site and
// the channel read as one company (WSD22); Platform leads the navigation (WSD30); Request a Demo is its one button
// (WSD16). The small-screen menu is a <details>, so it works without scripts. The search box (the owner, 2026-12-16)
// is a plain form to /search, so it works without scripts too; where the bar is too narrow for it, a magnifier links
// to the search page, whose own box takes the focus; on a phone the box is the menu's first line.
function Magnifier() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m13 13 4.5 4.5" />
    </svg>
  );
}

function SearchLink({ className }: { className: string }) {
  return (
    <Link href="/search" aria-label="Search" className={`rounded-md p-2 text-slate hover:bg-mist hover:text-blue ${className}`} data-search-link>
      <Magnifier />
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-navy no-underline">
          <Image src="/brand/mark.png" alt="" width={53} height={36} priority />
          <span className="text-lg font-semibold tracking-tight">{site.company}</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm font-medium text-slate hover:text-blue">
              {n.label}
            </Link>
          ))}
          <form role="search" action="/search" method="get" className="relative hidden lg:block" data-site-search>
            <label htmlFor="site-search-q" className="sr-only">Search the site</label>
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"><Magnifier /></span>
            <input
              id="site-search-q"
              type="search"
              name="q"
              placeholder="Search"
              autoComplete="off"
              className="w-36 rounded-md border border-line bg-paper py-1.5 pl-9 pr-2 text-sm text-slate transition-[width] focus:w-52"
            />
          </form>
          <SearchLink className="hidden md:block lg:hidden" />
          <Link href={demo.href} className="btn btn-primary text-sm">
            {demo.label}
          </Link>
        </nav>
        <div className="flex items-center gap-1 md:hidden">
          <SearchLink className="hidden sm:block" />
          <details className="relative md:hidden">
            <summary className="cursor-pointer list-none rounded-md border border-line px-3 py-1.5 text-sm font-medium text-navy">
              Menu
            </summary>
            <nav aria-label="Main" className="absolute right-0 mt-2 flex w-56 flex-col gap-1 rounded-md border border-line bg-paper p-2 shadow-lg">
              <form role="search" action="/search" method="get" className="mb-1" data-menu-search>
                <label htmlFor="menu-search-q" className="sr-only">Search the site</label>
                <input
                  id="menu-search-q"
                  type="search"
                  name="q"
                  placeholder="Search"
                  autoComplete="off"
                  className="w-full rounded-md border border-line px-3 py-2 text-sm text-slate"
                />
              </form>
              {nav.map((n) => (
                <Link key={n.href} href={n.href} className="rounded px-3 py-2 text-sm hover:bg-mist">
                  {n.label}
                </Link>
              ))}
              <Link href={demo.href} className="btn btn-primary mt-1 justify-center text-sm">
                {demo.label}
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
