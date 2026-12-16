import type { Metadata } from "next";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Mdx } from "@/components/Mdx";
import { Section } from "@/components/Section";
import { ShortsRow, VideoLibrary } from "@/components/VideoLibrary";
import { layers, page } from "@/lib/content";
import { site } from "@/lib/site";
import { episodes, libraryItems } from "@/lib/videos";

const doc = page("videos");

export const metadata: Metadata = { title: doc.front.title, description: doc.front.description, alternates: { canonical: "/insights/videos" } };

// The video library (WSD9): the channel's public videos from the feed at build, categories and search in the
// browser, the Shorts as a vertical row linking to their long-form pages (WSD25).
export default async function Videos() {
  const items = libraryItems();
  const s = doc.front.sections;
  const longFor = Object.fromEntries(episodes().filter((e) => e.short_id).map((e) => [e.short_id!, e.slug]));
  const shorts = items.filter((v) => v.short);
  return (
    <>
      <PageHeader eyebrow={doc.front.eyebrow} title={doc.front.headline ?? doc.front.title} lead={doc.front.lead} />
      <div className="wrap pt-6">
        <LayersStrip layers={layers()} used={doc.front.layers} />
      </div>
      <Section>
        <VideoLibrary items={items} empty={`${s.empty?.title}. ${s.empty?.lead ?? ""}`} />
        <a href={site.channel.subscribe} className="btn mt-10 border-l-4 border-channel-red bg-channel-graphite text-paper" data-subscribe>
          Follow {site.company} on YouTube
        </a>
      </Section>
      {shorts.length > 0 && (
        <Section tone="mist" title={s.shorts?.title} lead={s.shorts?.lead}>
          <ShortsRow shorts={shorts} longFor={longFor} />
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
