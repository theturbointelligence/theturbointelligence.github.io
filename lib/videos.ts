// The channel's videos on the site (atx-website-plan.md WSD9, WSD22, WSD23). videos.json is what the channel has
// public, written by scripts/fetch-videos.ts from its feed at build; meta.yaml is the editorial part (category,
// featured, the pages a video belongs to); content/episodes/<slug>/ is a video's page, written by
// scripts/import-episode.ts from its upload package. A video shows on the site only while the feed lists it.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { CONTENT, layerId } from "./content";

export const videoSchema = z.object({
  youtube_id: z.string().regex(/^[\w-]{11}$/),
  title: z.string(),
  description: z.string(),
  published: z.string(),
  thumbnail: z.string(), // a path under public/, so the site shows it where YouTube is blocked
  short: z.boolean().default(false),
});
export type Video = z.infer<typeof videoSchema>;

import { categories, type Category } from "./youtube";
export { categories, type Category };

export const metaSchema = z.object({
  youtube_id: z.string(),
  category: z.enum(Object.keys(categories) as [Category, ...Category[]]),
  featured: z.boolean().default(false),
  pages: z.array(z.string()).default([]),
  article: z.string().optional(),
});
export type Meta = z.infer<typeof metaSchema>;

export const chapterSchema = z.object({ t_s: z.number().int().min(0), title: z.string() });

export const episodeSchema = z.object({
  slug: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  youtube_id: z.string().regex(/^[\w-]{11}$/),
  title: z.string(),
  description: z.string(),
  published: z.string(),
  duration_s: z.number().optional(),
  chapters: z.array(chapterSchema),
  short_id: z.string().optional(),
  short_poster: z.string().optional(), // the Short's own vertical poster, from the package's short\ folder
  layers: z.array(layerId).min(1),
  products: z.array(z.string()).default([]),
  solutions: z.array(z.string()).default([]),
  thumbnail: z.string(),
  stills: z.array(z.object({ file: z.string(), alt: z.string() })).default([]),
  facts: z.array(z.string()).default([]), // claim ids in the episode's claims.yaml, the key numbers first
});
export type Episode = z.infer<typeof episodeSchema>;

export type Cue = { start: number; end: number; text: string };

const VIDEOS = () => path.join(CONTENT, "videos");

export function videos(): Video[] {
  const f = path.join(VIDEOS(), "videos.json");
  if (!existsSync(f)) return [];
  return z.array(videoSchema).parse(JSON.parse(readFileSync(f, "utf8")));
}

export function meta(): Map<string, Meta> {
  const f = path.join(VIDEOS(), "meta.yaml");
  const data = existsSync(f) ? parseYaml(readFileSync(f, "utf8")) ?? [] : [];
  return new Map(z.array(metaSchema).parse(data).map((m) => [m.youtube_id, m]));
}

/** A video with its editorial data; a video meta.yaml doesn't list is explained, not featured, on no page. */
// An episode's own thumbnail wins over the feed's: YouTube may refuse a custom thumbnail, and the package keeps the
// one meant (§2 #16).
export function library(): (Video & { meta: Meta; episode?: string })[] {
  const m = meta();
  const all = allEpisodes();
  const eps = new Map(all.map((e) => [e.youtube_id, e]));
  // a Short's own vertical poster from its episode's package: the feed's thumbnail of a Short is a letterboxed frame
  const shortPosters = new Map(all.filter((e) => e.short_id && e.short_poster).map((e) => [e.short_id!, e.short_poster!]));
  return videos().map((v) => {
    const e = eps.get(v.youtube_id);
    return {
      ...v,
      thumbnail: e?.thumbnail ?? shortPosters.get(v.youtube_id) ?? v.thumbnail,
      meta: m.get(v.youtube_id) ?? { youtube_id: v.youtube_id, category: "explained", featured: false, pages: [] },
      episode: e?.slug,
    };
  });
}

function allEpisodes(): Episode[] {
  const dir = path.join(CONTENT, "episodes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((d) => existsSync(path.join(dir, d, "episode.json")))
    .map((d) => episodeSchema.parse(JSON.parse(readFileSync(path.join(dir, d, "episode.json"), "utf8"))));
}

/** The episodes whose video the channel has public now (WSD23, WSR12): a page for no other. */
export function episodes(): Episode[] {
  const live = new Set(videos().map((v) => v.youtube_id));
  return allEpisodes().filter((e) => live.has(e.youtube_id));
}

export function transcript(slug: string): Cue[] {
  const f = path.join(CONTENT, "episodes", slug, "transcript.vtt");
  return existsSync(f) ? parseVtt(readFileSync(f, "utf8")) : [];
}

/** "1:02:03.5", "4:09" or "00:00:07,800" in seconds. */
const stamp = (s: string) => s.trim().replace(",", ".").split(":").map(Number).reduce((acc, p) => acc * 60 + p, 0);

/** WebVTT or SRT cues: start, end and text. */
export function parseVtt(text: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of text.replace(/\r\n/g, "\n").split(/\n\n+/)) {
    const lines = block.split("\n").filter(Boolean);
    const i = lines.findIndex((l) => l.includes("-->"));
    if (i < 0) continue;
    const [a, b] = lines[i].split("-->");
    cues.push({ start: stamp(a), end: stamp(b.split(" ").filter(Boolean)[0]), text: lines.slice(i + 1).join(" ") });
  }
  return cues;
}

/** The chapters in a YouTube description: lines that start with a time, 0:00 first (YouTube's own rule). */
export function chaptersFrom(description: string): { t_s: number; title: string }[] {
  const out: { t_s: number; title: string }[] = [];
  for (const line of description.split(/\r?\n/)) {
    const m = line.match(/^\s*((?:\d+:)?\d{1,2}:\d{2})\s+[-–]?\s*(.+?)\s*$/);
    if (m) out.push({ t_s: stamp(m[1]), title: m[2] });
  }
  return out.length && out[0].t_s === 0 ? out : [];
}

export { clock, embedUrl, watchUrl } from "./youtube";

/** The description's prose for the page: its paragraphs and lists, without the chapters, hashtags and links that
 * the page shows in its own way. */
export function descriptionBlocks(description: string): { kind: "p" | "ul"; lines: string[] }[] {
  return description
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !/^#\w/.test(b) && !/https?:\/\//.test(b) && !/^(?:\d+:)?\d{1,2}:\d{2}\s/.test(b))
    .map((b) => {
      const lines = b.split("\n").map((l) => l.trim());
      const items = lines.filter((l) => l.startsWith("- "));
      if (items.length && items.length >= lines.length - 1) {
        const head = lines.filter((l) => !l.startsWith("- "));
        return { kind: "ul" as const, lines: [...head, ...items.map((l) => "\u0000" + l.slice(2))] };
      }
      return { kind: "p" as const, lines: [lines.join(" ")] };
    });
}

/** ISO 8601 duration for VideoObject: 696 -> PT11M36S. */
export const isoDuration = (s: number) => `PT${Math.floor(s / 60)}M${Math.round(s % 60)}S`;

/** A library entry, as the browser gets it: no more than the cards need. */
export type LibraryItem = {
  youtube_id: string;
  title: string;
  published: string;
  thumbnail: string;
  short: boolean;
  category: Category;
  featured: boolean;
  pages: string[];
  episode?: string;
};

export function libraryItems(): LibraryItem[] {
  return library().map((v) => ({
    youtube_id: v.youtube_id,
    title: v.title,
    published: v.published,
    thumbnail: v.thumbnail,
    short: v.short,
    category: v.meta.category,
    featured: v.meta.featured,
    pages: v.meta.pages,
    episode: v.episode,
  }));
}

/** The videos a page lists: those meta.yaml ties to it, and an episode's own products and solutions (WSD22). */
export function videosFor(pagePath: string): LibraryItem[] {
  const eps = new Map(allEpisodes().map((e) => [e.slug, e]));
  return libraryItems().filter((v) => {
    if (v.short) return false;
    if (v.pages.includes(pagePath)) return true;
    const e = v.episode ? eps.get(v.episode) : undefined;
    return !!e && [...e.products.map((p) => `/products/${p}`), ...e.solutions.map((s) => `/solutions/${s}`)].includes(pagePath);
  });
}
