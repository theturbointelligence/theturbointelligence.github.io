import type { Metadata } from "next";
import Link from "next/link";
import { LinkCard } from "@/components/Card";
import { CTA } from "@/components/CTA";
import { media } from "@/components/Figure";
import { Hero } from "@/components/Hero";
import { LayersDiagram } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { VideoStrip } from "@/components/VideoStrip";
import { layers, page, products, solutions } from "@/lib/content";
import { site } from "@/lib/site";
import { libraryItems } from "@/lib/videos";

const home = page("home");
const still = media().get("impeller-still")!;

export const metadata: Metadata = { title: { absolute: home.front.title }, description: home.front.description, alternates: { canonical: "/" } };

// Home: the platform first (WSD30), then its layers, applications, solutions, the channel and the call to action
// (draft §5). The uploader's description is on its own page, /uploader, not here (the owner, 2026-12-15).
export default async function Home() {
  const s = home.front.sections;
  // the featured videos first, then the latest (WSD25); none until the channel has a public video
  const vids = libraryItems().filter((v) => !v.short);
  const shown = [...vids.filter((v) => v.featured), ...vids.filter((v) => !v.featured)];
  return (
    <>
      <Hero eyebrow={home.front.eyebrow} headline={home.front.headline ?? home.front.title} lead={home.front.lead} actions={home.front.actions}>
        <a href="/platform#machine" className="block" aria-label="Turn a machine from ATX in 3D, on the Platform page">
          {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves the still as it is (WSD2) */}
          <img src={`/${still.file}`} alt={still.alt} width={1600} height={1000} className="w-full rounded-lg border border-viewer-line" fetchPriority="high" />
        </a>
      </Hero>
      <section className="border-b border-line bg-paper" aria-label={site.company}>
        <div className="wrap flex flex-col gap-1 py-6 text-sm md:flex-row md:items-baseline md:gap-6">
          <p className="font-medium text-navy" data-intro>{site.intro}</p>
          <p className="text-muted" data-mission>{site.mission}</p>
        </div>
      </section>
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
            <Link href="/insights/videos" className="btn border-l-4 border-channel-red bg-channel-panel text-paper">Watch engineering videos</Link>
            <a href={site.channel.subscribe} className="btn btn-ghost text-paper">Follow the channel</a>
          </div>
        </div>
      </section>
      <VideoStrip items={shown} title={s.videos?.title ?? "Engineering videos"} lead={s.videos?.lead} />
      {home.body.trim() && (
        <Section>
          <Mdx source={home.body} />
        </Section>
      )}
      <CTA title={s.cta?.title ?? "Request a demonstration"} lead={s.cta?.lead} />
    </>
  );
}
