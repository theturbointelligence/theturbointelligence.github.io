import type { Metadata } from "next";
import { LegalHtml } from "@/components/LegalHtml";
import { legal } from "@/lib/content";
import { site } from "@/lib/site";

// Served as privacy.html, the address Google's OAuth Branding page uses; the text is the one Google reviewed (WSD17).
export const metadata: Metadata = { title: { absolute: `Privacy policy | ${site.company}` }, description: `Privacy policy of ${site.company} and ${site.uploader}.` };

export default function Privacy() {
  return (
    <div className="wrap py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-navy">Privacy policy</h1>
      <LegalHtml html={legal("privacy")} />
    </div>
  );
}
