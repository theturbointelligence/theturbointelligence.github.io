import type { Metadata } from "next";
import { ArticleList } from "@/components/ArticleList";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { articles, layers, page } from "@/lib/content";

const doc = page("articles");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/insights/articles" } };

// Articles and case studies (WSP6), each tied to its video, products and solutions; case studies a section of their
// own once there are any.
export default async function Articles() {
  const all = articles();
  const s = doc.front.sections;
  const studies = all.filter((a) => a.front.kind === "case-study");
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <div className="wrap pt-6">
        <LayersStrip layers={layers()} used={doc.front.layers} />
      </div>
      <Section>
        {all.length ? (
          <ArticleList items={all.filter((a) => a.front.kind === "article")} />
        ) : (
          <p className="rounded-lg border border-line bg-mist p-6 text-muted" data-articles-empty>{`${s.empty?.title}. ${s.empty?.lead ?? ""}`}</p>
        )}
      </Section>
      {studies.length > 0 && (
        <Section tone="mist" title="Case studies">
          <ArticleList items={studies} />
        </Section>
      )}
      {doc.body.trim() && (
        <Section>
          <Mdx source={doc.body} />
        </Section>
      )}
    </>
  );
}
