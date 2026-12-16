import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CTA } from "@/components/CTA";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { articles, layers, products, solutions } from "@/lib/content";
import { site } from "@/lib/site";
import { episodes } from "@/lib/videos";

export const dynamicParams = false;

// As for videos, a static export needs one page per dynamic route; with no article the placeholder is removed from
// out/ (scripts/flatten-segments.ts).
const NONE = "_none";

export function generateStaticParams() {
  const list = articles().map((a) => ({ slug: a.slug }));
  return list.length ? list : [{ slug: NONE }];
}

const find = (slug: string) => articles().find((a) => a.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug);
  if (!a) return { title: "Article", robots: { index: false } };
  return {
    title: a.front.title,
    description: a.front.description,
    alternates: { canonical: `/insights/articles/${a.slug}` },
    // a page that sets openGraph replaces the inherited one, the card included
    openGraph: { type: "article", publishedTime: a.front.date, images: ["/opengraph-image.png"] },
  };
}

// An article (WSP6): its text with its claims and figures, its video, and links to the products and solutions it
// shows, which link back (WSD22's "related videos and articles").
export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const a = find(slug);
  if (!a) {
    if (slug === NONE) return <PageHeader eyebrow="Insights" title="No article yet" />;
    notFound();
  }
  const video = a.front.video ? episodes().find((e) => e.slug === a.front.video) : undefined;
  const prods = products().filter((p) => a.front.products.includes(p.slug));
  const sols = solutions().filter((p) => a.front.solutions.includes(p.slug));
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.front.title,
    description: a.front.description,
    datePublished: a.front.date,
    url: `${site.url}/insights/articles/${a.slug}`,
    image: [`${site.url}/opengraph-image.png`],
    author: { "@type": "Organization", name: site.company, url: site.url },
    publisher: { "@type": "Organization", name: site.company, url: site.url },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHeader eyebrow={a.front.kind === "case-study" ? "Case study" : "Article"} title={a.front.title} lead={a.front.summary} />
      {a.front.layers.length > 0 && (
        <div className="wrap pt-6">
          <LayersStrip layers={layers()} used={a.front.layers} />
        </div>
      )}
      <Section>
        <article className="max-w-3xl">
          <p className="text-sm text-muted">{a.front.date}</p>
          <Mdx source={a.body} />
        </article>
      </Section>
      <Section tone="mist" title="Where this comes from">
        <ul className="grid gap-2" data-article-links>
          {video && (
            <li>
              Video: <a href={`/insights/videos/${video.slug}`} className="text-cyan-ink hover:underline" data-link="video">{video.title}</a>
            </li>
          )}
          {prods.map((p) => (
            <li key={p.slug}>
              On the platform: <a href={`/products/${p.slug}`} className="text-cyan-ink hover:underline" data-link="product">{p.front.name}</a>
            </li>
          ))}
          {sols.map((p) => (
            <li key={p.slug}>
              Solution: <a href={`/solutions/${p.slug}`} className="text-cyan-ink hover:underline" data-link="solution">{p.front.name}</a>
            </li>
          ))}
        </ul>
      </Section>
      <CTA title="See it on your machine" />
    </>
  );
}
