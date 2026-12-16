import Link from "next/link";
import { ConsentSettings } from "@/components/Consent";
import { services } from "@/lib/services";
import { demo, legal, nav, site } from "@/lib/site";

// The footer names the company, its platform and its partner (WSD28, WSD31), and keeps the uploader's legal pages a
// click away under the names Google's review uses (WSD17).
export function SiteFooter() {
  return (
    <footer className="border-t border-viewer-line bg-navy text-highlight">
      <div className="wrap grid gap-10 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="text-lg font-semibold text-paper">{site.company}</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed" data-intro>
            {site.intro}
          </p>
          <p className="mt-2 max-w-md text-sm leading-relaxed" data-mission>
            {site.mission}
          </p>
          <p className="mt-4 text-sm">
            <a href={site.channel.url} className="underline underline-offset-2 hover:text-paper">
              {site.channel.name}
            </a>
          </p>
        </div>
        <nav aria-label="Site" className="flex flex-col gap-2 text-sm">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-paper">
              {n.label}
            </Link>
          ))}
          <Link href={demo.href} className="hover:text-paper">
            Contact
          </Link>
        </nav>
        <nav aria-label="Legal" className="flex flex-col gap-2 text-sm">
          <a href={legal.privacy} className="hover:text-paper">Privacy policy</a>
          <a href={legal.terms} className="hover:text-paper">Terms of service</a>
          <a href={legal.uploader} className="hover:text-paper">{site.uploader}</a>
          {services.ga4 && <ConsentSettings />}
        </nav>
      </div>
    </footer>
  );
}
