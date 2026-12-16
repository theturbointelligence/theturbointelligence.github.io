import type { Metadata } from "next";
import { LinkCard } from "@/components/Card";
import { CTA } from "@/components/CTA";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Section } from "@/components/Section";
import { layers, page, solutions } from "@/lib/content";

const doc = page("solutions");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/solutions" } };

export default function Solutions() {
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      {doc.front.layers.length > 0 && (
        <div className="wrap pt-6">
          <LayersStrip layers={layers()} used={doc.front.layers} />
        </div>
      )}
      <Section>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {solutions().map((p) => (
            <LinkCard key={p.slug} href={`/solutions/${p.slug}`} title={p.front.name}>
              {p.front.summary}
            </LinkCard>
          ))}
        </div>
      </Section>
      <CTA title={doc.front.sections.cta?.title ?? "Request a demonstration"} lead={doc.front.sections.cta?.lead} />
    </>
  );
}
