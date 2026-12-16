import type { Metadata } from "next";
import { LinkCard } from "@/components/Card";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { layers, page } from "@/lib/content";
import { site } from "@/lib/site";

const doc = page("insights");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/insights" } };

// Insights: the company's channel in its own look and voice (WSD25, WSD29), the video library and the articles.
export default async function Insights() {
  const s = doc.front.sections;
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      {doc.front.layers.length > 0 && (
        <div className="wrap pt-6">
          <LayersStrip layers={layers()} used={doc.front.layers} />
        </div>
      )}
      <section className="bg-channel-graphite text-channel-steel">
        <div className="wrap py-12">
          <p className="eyebrow">{site.channel.name}</p>
          <h2 className="mt-2 text-2xl font-light tracking-wide text-paper">{s.channel?.title}</h2>
          {s.channel?.lead && <p className="mt-3 max-w-3xl">{s.channel.lead}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={site.channel.url} className="btn border-l-4 border-channel-red bg-channel-panel text-paper">Watch on YouTube</a>
            <a href={site.channel.subscribe} className="btn btn-ghost text-paper">Follow the channel</a>
          </div>
        </div>
      </section>
      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          <LinkCard href="/insights/videos" title={s.videos?.title ?? "Engineering videos"}>{s.videos?.lead}</LinkCard>
          <LinkCard href="/insights/articles" title={s.articles?.title ?? "Articles and case studies"}>{s.articles?.lead}</LinkCard>
        </div>
      </Section>
      {doc.body.trim() && (
        <Section tone="mist">
          <Mdx source={doc.body} />
        </Section>
      )}
    </>
  );
}
