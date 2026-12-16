import type { Metadata } from "next";
import { LinkCard } from "@/components/Card";
import { CTA } from "@/components/CTA";
import { Hero } from "@/components/Hero";
import { LayersDiagram } from "@/components/Layers";
import { LegalHtml } from "@/components/LegalHtml";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { layers, legal, page, products, solutions } from "@/lib/content";
import { site } from "@/lib/site";

const home = page("home");

export const metadata: Metadata = { title: { absolute: home.front.title }, description: home.front.description };

// Home: the platform first (WSD30), then its layers, applications, solutions, the channel and the call to action
// (draft §5); the uploader's section stays on this page, low, where Google's review reads it (WSD17).
export default async function Home() {
  const s = home.front.sections;
  return (
    <>
      <Hero eyebrow={home.front.eyebrow} headline={home.front.headline ?? home.front.title} lead={home.front.lead} actions={home.front.actions} />
      <Section eyebrow={site.platform} title={s.layers?.title} lead={s.layers?.lead}>
        <LayersDiagram layers={layers()} />
      </Section>
      <Section tone="mist" title={s.products?.title} lead={s.products?.lead}>
        <div className="grid gap-5 md:grid-cols-3">
          {products().map((p) => (
            <LinkCard key={p.slug} href={`/products/${p.slug}`} eyebrow="Application" title={p.front.name}>
              {p.front.summary}
            </LinkCard>
          ))}
        </div>
      </Section>
      <Section title={s.solutions?.title} lead={s.solutions?.lead}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {solutions().map((p) => (
            <LinkCard key={p.slug} href={`/solutions/${p.slug}`} title={p.front.name}>
              {p.front.summary}
            </LinkCard>
          ))}
        </div>
      </Section>
      <section className="bg-channel-graphite text-channel-steel">
        <div className="wrap py-14 md:py-20">
          <p className="eyebrow text-channel-steel/80">{site.channel.name}</p>
          <h2 className="mt-2 text-2xl font-light tracking-wide text-paper md:text-3xl">{s.channel?.title}</h2>
          {s.channel?.lead && <p className="mt-3 max-w-3xl">{s.channel.lead}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/insights/videos" className="btn border-l-4 border-channel-red bg-channel-panel text-paper">Watch engineering videos</a>
            <a href={site.channel.subscribe} className="btn btn-ghost text-paper">Follow the channel</a>
          </div>
        </div>
      </section>
      {home.body.trim() && (
        <Section>
          <Mdx source={home.body} />
        </Section>
      )}
      <CTA title={s.cta?.title ?? "Request a demonstration"} lead={s.cta?.lead} />
      <Section tone="mist">
        <LegalHtml html={legal("uploader")} />
      </Section>
    </>
  );
}
