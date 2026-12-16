import type { Metadata } from "next";
import { CTA } from "@/components/CTA";
import { Gallery } from "@/components/Gallery";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { VideoStrip } from "@/components/VideoStrip";
import { ArticleList } from "@/components/ArticleList";
import { articlesFor, layers, solutions } from "@/lib/content";
import { videosFor } from "@/lib/videos";

export const dynamicParams = false;

export function generateStaticParams() {
  return solutions().map((p) => ({ slug: p.slug }));
}

function find(slug: string) {
  const p = solutions().find((x) => x.slug === slug);
  if (!p) throw new Error(`no solution "${slug}"`);
  return p;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = find((await params).slug);
  return { title: p.front.title, description: p.front.description, alternates: { canonical: `/solutions/${p.slug}` } };
}

// A solution page: the engineering problem, how the platform solves it, the layers it uses (WSD30).
export default async function Solution({ params }: { params: Promise<{ slug: string }> }) {
  const p = find((await params).slug);
  return (
    <>
      <PageHeader eyebrow="Solution" title={p.front.name} lead={p.front.summary} />
      <div className="wrap pt-6">
        <LayersStrip layers={layers()} used={p.front.layers} />
      </div>
      <Section>
        <Mdx source={p.body} />
      </Section>
      <Gallery ids={p.front.gallery} />
      <VideoStrip items={videosFor(`/solutions/${p.slug}`)} title="Videos" tone="mist" />
      {articlesFor(`/solutions/${p.slug}`).length > 0 && (
        <Section title="Articles">
          <ArticleList items={articlesFor(`/solutions/${p.slug}`)} />
        </Section>
      )}
      <CTA title={`See ${p.front.name} on your machine`} />
    </>
  );
}
