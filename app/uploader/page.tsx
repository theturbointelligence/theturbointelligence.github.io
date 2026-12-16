import type { Metadata } from "next";
import { LegalHtml } from "@/components/LegalHtml";
import { legal } from "@/lib/content";
import { site } from "@/lib/site";

// The uploader's own page (WSD17, changed by the owner on 2026-12-15): the description Google's OAuth review reads -
// what the app does and why it needs each scope - moved off Home, which is for the platform's visitors. Served as
// uploader.html; Google's Branding page names it as the application's home page.
export const metadata: Metadata = {
  title: { absolute: `${site.uploader} | ${site.company}` },
  description: `${site.uploader}: what it does and why it asks for access to a Google account.`,
  alternates: { canonical: "/uploader" },
};

export default function Uploader() {
  // The page's own heading names the app, so the section's repeats of it are dropped.
  const html = legal("uploader").replace(/<h2>\s*The Turbo Intelligence Uploader\s*<\/h2>/, "");
  return (
    <div className="wrap py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-navy">{site.uploader}</h1>
      <LegalHtml html={html} />
      <p className="mt-8 text-sm text-muted">
        The channel: <a href={site.channel.subscribe} className="text-blue underline underline-offset-2">{site.channel.name}</a>.
        See also the <a href="/privacy.html" className="text-blue underline underline-offset-2">privacy policy</a> and the{" "}
        <a href="/terms.html" className="text-blue underline underline-offset-2">terms of service</a>.
      </p>
    </div>
  );
}
