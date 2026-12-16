import type { Metadata } from "next";
import { LegalHtml } from "@/components/LegalHtml";
import { legal } from "@/lib/content";
import { services } from "@/lib/services";
import { site } from "@/lib/site";

// Served as privacy.html, the address Google's OAuth Branding page uses; the text is the one Google reviewed (WSD17).
export const metadata: Metadata = { title: { absolute: `Privacy policy | ${site.company}` }, description: `Privacy policy of ${site.company} and ${site.uploader}.`, alternates: { canonical: "/privacy.html" } };

export default function Privacy() {
  return (
    <div className="wrap py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-navy">Privacy policy</h1>
      <LegalHtml html={legal("privacy", { form: services.formspree ? "formspree" : services.firebase ? "firebase" : false, analytics: !!services.ga4 })} />
    </div>
  );
}
