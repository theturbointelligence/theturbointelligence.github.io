import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { Gallery } from "@/components/Gallery";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { VideoStrip } from "@/components/VideoStrip";
import { ArticleList } from "@/components/ArticleList";
import { articlesFor, layers, products } from "@/lib/content";
import { site } from "@/lib/site";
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
  return { title: p.front.title, description: p.front.description, alternates: { canonical: `/products/${p.slug}` } };
}

// A product page: what it does on the platform, the layers it uses (WSD30) and that it computes with TurboTides (WSD5).
export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const p = find((await params).slug);
  // SoftwareApplication per product (WSD12)
  const ld = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: p.front.name,
    description: p.front.summary,
    applicationCategory: "EngineeringApplication",
    url: `${site.url}/products/${p.slug}`,
    publisher: { "@type": "Organization", name: site.company, url: site.url },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHeader eyebrow="Application" title={p.front.name} lead={p.front.summary} />
      <div className="wrap pt-6">
        <LayersStrip layers={layers()} used={p.front.layers} />
      </div>
      <Section>
        <Mdx source={p.body} />
      </Section>
      <Gallery ids={p.front.gallery} />
      <VideoStrip items={videosFor(`/products/${p.slug}`)} title="Videos" tone="mist" />
      {articlesFor(`/products/${p.slug}`).length > 0 && (
        <Section title="Articles">
          <ArticleList items={articlesFor(`/products/${p.slug}`)} />
        </Section>
      )}
      <CTA title={`See ${p.front.name} on your machine`} />
    </>
  );
}
