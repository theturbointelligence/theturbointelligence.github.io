import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { Gallery } from "@/components/Gallery";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { VideoStrip } from "@/components/VideoStrip";
import { layers, products } from "@/lib/content";
import { videosFor } from "@/lib/videos";

export const dynamicParams = false;

export function generateStaticParams() {
  return products().map((p) => ({ slug: p.slug }));
}

function find(slug: string) {
  const p = products().find((x) => x.slug === slug);
  if (!p) throw new Error(`no product "${slug}"`);
  return p;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = find((await params).slug);
  return { title: p.front.title, description: p.front.description };
}

// A product page: what it does on the platform, the layers it uses (WSD30) and that it computes with TurboTides (WSD5).
export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const p = find((await params).slug);
  return (
    <>
      <PageHeader eyebrow="Application" title={p.front.name} lead={p.front.summary} />
      <div className="wrap pt-6">
        <LayersStrip layers={layers()} used={p.front.layers} />
      </div>
      <Section>
        <Mdx source={p.body} />
      </Section>
      <Gallery ids={p.front.gallery} />
      <VideoStrip items={videosFor(`/products/${p.slug}`)} title="Videos" tone="mist" />
      <CTA title={`See ${p.front.name} on your machine`} />
    </>
  );
}
