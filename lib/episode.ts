// Turning an upload package into an episode's page content (atx-website-plan.md WSD22, WSD23): pure functions, so
// scripts/import-episode.ts stays thin and the tests reach them without a package on disk.

import { chaptersFrom, parseVtt, type Cue } from "./videos";
import type { LayerId } from "./content";

export type Uploaded = { videoId: string; privacy: string; title?: string; uploaded?: string; channel?: { id?: string } };
export type Fact = {
  id: string;
  show?: string;
  value?: unknown;
  unit?: string;
  source: { kind?: string; trust?: string; run?: string; version?: string; date?: string };
};

/** The refusal WSD23 names: a video goes on the site only once the owner has made it public on YouTube. */
export function refusal(up: Uploaded, channelId: string): string | null {
  if (up.channel?.id && up.channel.id !== channelId) return `the video ${up.videoId} is on another channel (${up.channel.id})`;
  if (up.privacy !== "public") {
    return `the video ${up.videoId} is ${up.privacy} on YouTube: make it public in YouTube Studio, then import it again`;
  }
  return null;
}

export function toVtt(srt: string): string {
  const cues = parseVtt(srt);
  const t = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = (s % 60).toFixed(3).padStart(6, "0");
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${sec}`;
  };
  return "WEBVTT\n\n" + cues.map((c: Cue) => `${t(c.start)} --> ${t(c.end)}\n${c.text}`).join("\n\n") + "\n";
}

const WHEN: [RegExp, string][] = [
  [/^(pr|tit|design_.*)$/, "Design point"],
  [/^c_/, "Design point, compressor"],
  [/^t_/, "Design point, turbine"],
  [/^to_/, "Take-off"],
  [/^climb_/, "Climb"],
  [/^cruise_/, "Cruise"],
  [/^descent_/, "Descent"],
  [/^approach_/, "Approach"],
  [/^idle_/, "Ground idle"],
];

// What a bare number measures, by the fact id's last word, for facts whose words start with the number
// ("1,080 °C" is the turbine inlet temperature).
const QUANTITY: Record<string, string> = { tit: "turbine inlet temperature", rpm: "shaft speed", flow: "air flow" };

/** The episode's numbers as claims on its facts.json (WSD4): each with the TurboTides run and trust it came from. */
export function factClaims(slug: string, episode: string, facts: Fact[]) {
  return facts
    .filter((f) => f.show)
    .map((f) => {
      const when = WHEN.find(([re]) => re.test(f.id))?.[1];
      const src = [f.source.run && `TurboTides run ${f.source.run}`, f.source.version && `design version ${f.source.version}`, f.source.trust && `trust ${f.source.trust}`]
        .filter(Boolean)
        .join(", ");
      const q = /^\d/.test(f.show!) ? QUANTITY[f.id.split("_").pop()!] : undefined;
      const words = q ? `${q} ${f.show}` : f.show!;
      return {
        id: `${slug}-${f.id.replace(/_/g, "-")}`,
        text: when ? `${when}: ${words}` : words,
        value: f.show!,
        source: { kind: "facts" as const, ref: `episodes/${episode}/facts.json#${f.id}${src ? ` (${src})` : ""}`, state: "built" as const },
        date: (f.source.date ?? new Date().toISOString()).slice(0, 10),
      };
    });
}

/** Three to six stills, one a chapter: the mid-beat frame (-60) of each beat prefix, in the package's order. */
export function pickStills(files: string[], max = 6): string[] {
  const mids = files.filter((f) => /-60\.(jpe?g|png)$/i.test(f)).sort();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of mids) {
    const group = f.split("-")[0];
    if (seen.has(group)) continue;
    seen.add(group);
    out.push(f);
  }
  return out.slice(0, max);
}

/** The text the owner pastes into the video's description and pinned comment (WSD24): its page, tagged for GA4. */
export function utmLinks(siteUrl: string, slug: string) {
  const page = `${siteUrl}/insights/videos/${slug}`;
  const tagged = `${page}?utm_source=youtube&utm_medium=video&utm_campaign=${slug}`;
  return {
    page,
    tagged,
    markdown: `# Links for YouTube - ${slug}

Paste into the video's description, above the chapters:

    The full case, its numbers and its transcript: ${tagged}

Pin as the first comment:

    The case written out, with every number and where it came from: ${tagged}

The link names no product, so it keeps the channel's brand rule (WSD24).
`,
  };
}

export function episodeJson(o: {
  slug: string;
  up: Uploaded;
  youtube: { title: string; description: string };
  duration_s?: number;
  shortId?: string;
  shortPoster?: string;
  layers: LayerId[];
  products: string[];
  solutions: string[];
  stills: { file: string; alt: string }[];
  facts: string[];
}) {
  return {
    slug: o.slug,
    youtube_id: o.up.videoId,
    title: o.youtube.title,
    description: o.youtube.description,
    published: o.up.uploaded ?? "",
    duration_s: o.duration_s,
    chapters: chaptersFrom(o.youtube.description),
    ...(o.shortId ? { short_id: o.shortId, ...(o.shortPoster ? { short_poster: o.shortPoster } : {}) } : {}),
    layers: o.layers,
    products: o.products,
    solutions: o.solutions,
    thumbnail: `episodes/${o.slug}/thumbnail.webp`,
    stills: o.stills,
    facts: o.facts,
  };
}
