import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Claim } from "@/components/Claim";
import { PageHeader } from "@/components/Hero";
import { LayersStrip } from "@/components/Layers";
import { Section } from "@/components/Section";
import { SeekButton, VideoFacade } from "@/components/VideoFacade";
import { VideoStrip } from "@/components/VideoStrip";
import { ArticleList } from "@/components/ArticleList";
import { articlesFor, layers, products, solutions } from "@/lib/content";
import { site } from "@/lib/site";
import { clock, descriptionBlocks, episodes, isoDuration, libraryItems, transcript, watchUrl, type Episode } from "@/lib/videos";

export const dynamicParams = false;

// A static export needs one page at least; with no public episode the route makes a placeholder that says so and
// that nothing links (scripts/flatten-segments.ts removes it from out/).
const NONE = "_none";

export function generateStaticParams() {
  const list = episodes().map((e) => ({ slug: e.slug }));
  return list.length ? list : [{ slug: NONE }];
}

function find(slug: string): Episode | undefined {
  return episodes().find((e) => e.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = find((await params).slug);
  if (!e) return { title: "Video", robots: { index: false } };
  const lead = descriptionBlocks(e.description)[0]?.lines[0] ?? e.title;
  return {
    title: e.title,
    description: lead,
    alternates: { canonical: `/insights/videos/${e.slug}` },
    openGraph: { type: "video.other", title: e.title, description: lead, images: [`/${e.thumbnail}`], videos: [watchUrl(e.youtube_id)] },
  };
}

// The VideoObject with a Clip per chapter, so a search shows the video's key moments (WSD22).
function jsonLd(e: Episode) {
  const ends = e.chapters.map((c, i) => e.chapters[i + 1]?.t_s ?? e.duration_s ?? c.t_s + 60);
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: e.title,
    description: descriptionBlocks(e.description)[0]?.lines[0] ?? e.title,
    thumbnailUrl: [`${site.url}/${e.thumbnail}`],
    uploadDate: e.published,
    ...(e.duration_s ? { duration: isoDuration(e.duration_s) } : {}),
    embedUrl: `https://www.youtube-nocookie.com/embed/${e.youtube_id}`,
    url: `${site.url}/insights/videos/${e.slug}`,
    publisher: { "@type": "Organization", name: site.company, url: site.url },
    hasPart: e.chapters.map((c, i) => ({
      "@type": "Clip",
      name: c.title,
      startOffset: c.t_s,
      endOffset: ends[i],
      url: watchUrl(e.youtube_id, c.t_s),
    })),
  };
}

// A video's page (WSD22): the player, chapters that seek it, its numbers as claims from the episode's facts.json,
// the layers it was made on, its Short, its transcript and a subscribe link.
export default async function VideoPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const e = find(slug);
  if (!e) {
    if (slug === NONE) return <PageHeader eyebrow={site.channel.name} title="No video yet" lead="The channel's first videos are on their way." />;
    notFound();
  }
  const cues = transcript(e.slug);
  const blocks = descriptionBlocks(e.description);
  const prods = products().filter((p) => e.products.includes(p.slug));
  const sols = solutions().filter((p) => e.solutions.includes(p.slug));
  const related = libraryItems().filter((v) => !v.short && v.youtube_id !== e.youtube_id).slice(0, 3);
  const poster = e.thumbnail.replace(/thumbnail\.webp$/, "poster.webp");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(e)).replace(/</g, "\\u003c") }} />
      <PageHeader eyebrow={site.channel.name} title={e.title} lead={blocks[0]?.lines[0]} />
      <section className="bg-channel-graphite">
        <div className="wrap grid gap-8 py-10 lg:grid-cols-[2fr_1fr]">
          <VideoFacade id={e.youtube_id} title={e.title} poster={poster} priority dark />
          {e.chapters.length > 0 && (
            <nav aria-label="Chapters" className="text-channel-steel">
              <p className="eyebrow text-channel-steel/80">Chapters</p>
              <ol className="mt-3 grid gap-1" data-chapters={e.chapters.length}>
                {e.chapters.map((c) => (
                  <li key={c.t_s}>
                    <SeekButton id={e.youtube_id} t={c.t_s} className="flex w-full gap-3 rounded px-2 py-1.5 text-left hover:bg-channel-panel">
                      <span className="w-12 shrink-0 tabular-nums text-channel-steel/70">{clock(c.t_s)}</span>
                      <span className="text-paper">{c.title}</span>
                    </SeekButton>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </section>
      <Section>
        <div className="max-w-3xl space-y-4 text-slate">
          {blocks.slice(1).map((b, i) =>
            b.kind === "p" ? (
              <p key={i}>{b.lines[0]}</p>
            ) : (
              <div key={i}>
                {b.lines.filter((l) => !l.startsWith("\u0000")).map((l) => <p key={l}>{l}</p>)}
                <ul className="mt-2 list-disc space-y-1 pl-6">
                  {b.lines.filter((l) => l.startsWith("\u0000")).map((l) => <li key={l}>{l.slice(1)}</li>)}
                </ul>
              </div>
            ),
          )}
        </div>
      </Section>
      {e.facts.length > 0 && (
        <Section tone="mist" title="The numbers" lead="Each number was solved by TurboTides through ATX; hover one for its source's state and date.">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-facts={e.facts.length}>
            {e.facts.map((id) => (
              <li key={id} className="rounded-lg border border-line bg-paper px-4 py-3 text-sm">
                <Claim id={id} show="text" />
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Section title="Made on the platform" lead={`This case was solved and explained with ${site.platform}, ${site.platformLine}.`}>
        <div data-made-on>
          <LayersStrip layers={layers()} used={e.layers} />
          {(prods.length > 0 || sols.length > 0) && (
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {prods.map((p) => <a key={p.slug} href={`/products/${p.slug}`} className="text-cyan-ink hover:underline">{p.front.name}</a>)}
              {sols.map((p) => <a key={p.slug} href={`/solutions/${p.slug}`} className="text-cyan-ink hover:underline">{p.front.name}</a>)}
            </p>
          )}
        </div>
        {e.stills.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {e.stills.map((s) => (
              <figure key={s.file}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves pictures as they are (WSD2) */}
                <img src={`/${s.file}`} alt={s.alt} loading="lazy" decoding="async" className="w-full rounded-lg border border-line" />
              </figure>
            ))}
          </div>
        )}
      </Section>
      {e.short_id && (
        <Section tone="mist" title="The Short" lead="One idea from this case, in under a minute.">
          <div className="max-w-56" data-short={e.short_id}>
            <VideoFacade id={e.short_id} title={`${e.title} - the Short`} poster={e.short_poster ?? e.thumbnail} vertical />
          </div>
        </Section>
      )}
      {cues.length > 0 && (
        <Section title="Transcript">
          <details className="rounded-lg border border-line" data-transcript={cues.length}>
            <summary className="cursor-pointer px-4 py-3 font-medium text-navy">Read the transcript</summary>
            <ol className="max-h-[32rem] space-y-1 overflow-y-auto px-4 pb-4 text-sm">
              {cues.map((c, i) => (
                <li key={i} className="flex gap-3">
                  <SeekButton id={e.youtube_id} t={Math.floor(c.start)} className="w-12 shrink-0 text-left tabular-nums text-cyan-ink hover:underline">
                    {clock(c.start)}
                  </SeekButton>
                  <span>{c.text}</span>
                </li>
              ))}
            </ol>
          </details>
        </Section>
      )}
      <section className="bg-channel-graphite text-channel-steel">
        <div className="wrap flex flex-col gap-4 py-10 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl">{site.company} publishes engineering cases in turbomachinery on YouTube.</p>
          <a href={site.channel.subscribe} className="btn border-l-4 border-channel-red bg-channel-panel text-paper" data-subscribe>
            Follow the channel
          </a>
        </div>
      </section>
      {articlesFor(`/insights/videos/${e.slug}`).length > 0 && (
        <Section title="Written up">
          <ArticleList items={articlesFor(`/insights/videos/${e.slug}`)} />
        </Section>
      )}
      <VideoStrip items={related} title="More engineering videos" />
    </>
  );
}
