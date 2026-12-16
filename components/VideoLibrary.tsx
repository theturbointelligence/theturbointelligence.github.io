"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { categories, shortUrl, type Category } from "@/lib/youtube";
import type { LibraryItem } from "@/lib/videos";
import { VideoFacade } from "./VideoFacade";

// The library (atx-website-plan.md WSD9): the channel's public videos from the build's videos.json, searched and
// filtered in the browser. A category with no video is not offered.

export function VideoCard({ v }: { v: LibraryItem }) {
  return (
    <article className="flex flex-col" data-video-card={v.youtube_id}>
      <VideoFacade id={v.youtube_id} title={v.title} poster={v.thumbnail} />
      <p className="eyebrow mt-3 text-cyan-ink">{categories[v.category]}</p>
      <h3 className="mt-1 font-semibold leading-snug text-navy">
        {v.episode ? <Link href={`/insights/videos/${v.episode}`} className="hover:text-blue">{v.title}</Link> : v.title}
      </h3>
      <p className="mt-1 text-sm text-muted">{v.published.slice(0, 10)}</p>
    </article>
  );
}

/** The Shorts as a vertical row, each linking to its long-form page where there is one (WSD25). */
export function ShortsRow({ shorts, longFor }: { shorts: LibraryItem[]; longFor: Record<string, string> }) {
  if (!shorts.length) return null;
  return (
    <ul className="flex gap-4 overflow-x-auto pb-2" aria-label="Shorts" data-shorts>
      {shorts.map((s) => (
        <li key={s.youtube_id} className="w-40 shrink-0">
          <a href={longFor[s.youtube_id] ? `/insights/videos/${longFor[s.youtube_id]}` : shortUrl(s.youtube_id)} className="block">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local thumbnail (WSD9) */}
            <img src={`/${s.thumbnail}`} alt="" loading="lazy" className="aspect-[9/16] w-full rounded-lg border border-viewer-line object-cover" />
            <span className="mt-2 block text-sm leading-snug text-navy">{s.title.replace(/\s*#shorts\b/i, "")}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function VideoLibrary({ items, empty }: { items: LibraryItem[]; empty: string }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const long = items.filter((v) => !v.short);
  const offered = (Object.keys(categories) as Category[]).filter((c) => long.some((v) => v.category === c));
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return long.filter((v) => (cat === "all" || v.category === cat) && words.every((w) => v.title.toLowerCase().includes(w)));
  }, [long, q, cat]);

  if (!long.length) {
    return <p className="rounded-lg border border-line bg-mist p-6 text-muted" data-library-empty>{empty}</p>;
  }
  return (
    <div data-library={long.length}>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categories">
          {(["all", ...offered] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={`rounded-full px-3 py-1 text-sm ${cat === c ? "bg-navy text-paper" : "bg-highlight text-navy hover:bg-cyan-soft"}`}
              data-category={c}
            >
              {c === "all" ? "All" : categories[c]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <span>Search</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="rounded-md border border-line px-3 py-1.5 text-slate"
            data-library-search
          />
        </label>
      </div>
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((v) => (
          <VideoCard key={v.youtube_id} v={v} />
        ))}
      </div>
      {!shown.length && <p className="mt-8 text-muted">No video matches that search.</p>}
    </div>
  );
}
