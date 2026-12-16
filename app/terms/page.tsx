import type { Metadata } from "next";
import { LegalHtml } from "@/components/LegalHtml";
import { legal } from "@/lib/content";
import { site } from "@/lib/site";

// Served as terms.html, the address Google's OAuth Branding page uses; the text is the one Google reviewed (WSD17).
export const metadata: Metadata = { title: { absolute: `Terms of service | ${site.company}` }, description: `Terms of service of ${site.company} and ${site.uploader}.`, alternates: { canonical: "/terms.html" } };

export default function Terms() {
  return (
    <div className="wrap py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-navy">Terms of service</h1>
      <LegalHtml html={legal("terms")} />
    </div>
  );
}
