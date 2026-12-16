import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { PageHeader } from "@/components/Hero";
import { LayersDiagram } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { layers, page } from "@/lib/content";

const doc = page("platform");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/platform" } };

// Platform: the hub every page links back to (WSD30): the four layers, how they work together, the vision (WSD28),
// the 3D machine (WSD20) and integrations.
export default async function Platform() {
  const s = doc.front.sections;
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <Section title={s.layers?.title} lead={s.layers?.lead}>
        <LayersDiagram layers={layers()} />
      </Section>
      <Section tone="mist">
        <Mdx source={doc.body} />
      </Section>
      <CTA title={s.cta?.title ?? "See the platform on your machine"} lead={s.cta?.lead} />
    </>
  );
}
