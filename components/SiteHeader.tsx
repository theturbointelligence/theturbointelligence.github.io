import Image from "next/image";
import Link from "next/link";
import { demo, nav, site } from "@/lib/site";

// The header names the company (WSD29) beside the turbofan of the channel's logo (brand/README.md), so the site and
// the channel read as one company (WSD22); Platform leads the navigation (WSD30); Request a Demo is its one button
// (WSD16). The small-screen menu is a <details>, so it works without scripts.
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
          <Link href={demo.href} className="btn btn-primary text-sm">
            {demo.label}
          </Link>
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-md border border-line px-3 py-1.5 text-sm font-medium text-navy">
            Menu
          </summary>
          <nav aria-label="Main" className="absolute right-0 mt-2 flex w-56 flex-col gap-1 rounded-md border border-line bg-paper p-2 shadow-lg">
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
    </header>
  );
}
