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
  from?: string; // the TurboTides path the number was read from
  source: { kind?: string; trust?: string; run?: string; version?: string; date?: string };
};

/** The refusal WSD23 names: a video goes on the site only once the owner has made it public on YouTube. */
// uploaded.json is the privacy at upload; the channel's feed is the privacy now (WSD23): a video the feed lists is
// public, whatever the package says.
export function refusal(up: Uploaded, channelId: string, publicNow: ReadonlySet<string> = new Set()): string | null {
  if (up.channel?.id && up.channel.id !== channelId) return `the video ${up.videoId} is on another channel (${up.channel.id})`;
  if (up.privacy !== "public" && !publicNow.has(up.videoId)) {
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
  [/^low_/, "Low engine speed"],
  [/^mid_/, "Mid engine speed"],
  [/^full_/, "Full power"],
  [/^over_/, "Over-revved"],
  [/_c$/, "Design point, compressor"],
  [/_t$/, "Design point, turbine"],
];

// What a bare number measures, by the fact id's last word, for facts whose words start with the number
// ("1,080 °C" is the turbine inlet temperature).
const QUANTITY: Record<string, string> = {
  tit: "turbine inlet temperature",
  rpm: "shaft speed",
  flow: "air flow",
  back: "back pressure",
  wg: "wastegate",
};

// Otherwise the fact's TurboTides path names it: a machine's property, or a line's from the machine before it
// ("line:compressor-intercooler.temperature" is the temperature after the compressor).
const PROPERTY: Record<string, string> = { pressure: "pressure", temperature: "temperature", power: "power", rpm: "shaft speed" };
// A cycle's own figures, bare (at the design point) or under an operating condition ("t45.netShaftPower" is the net
// power at 45 °C ambient, "iso.c.choke" the compressor's choke margin on the standard day): the gas turbine's paths.
const PERFORMANCE: Record<string, string> = { netShaftPower: "net power", turbinePower: "turbine power", tamb: "ambient temperature", nc: "corrected speed" };
const condition = (c: string) => (c === "iso" ? "Standard day (ISO)" : `Ambient ${c.slice(1)} °C`);
function fromPath(from?: string): { quantity?: string; point?: string } {
  if (!from) return {};
  const bare = from.match(/^(\w+)$/);
  if (bare && PERFORMANCE[bare[1]]) return { point: "Design point", quantity: PERFORMANCE[bare[1]] };
  if (bare) return { point: "Design point" };
  const at = from.match(/^(iso|t\d+)\.(?:([ct])\.)?(\w+)$/);
  if (at) {
    if (at[3] === "tamb") return { point: "The site's ambient range", quantity: PERFORMANCE.tamb };
    // a bare "eta" under a condition is the compressor's (it matches the design compressor's); the unit's own
    // efficiency comes from its net power and stays unqualified
    return { point: condition(at[1]) + (at[3] === "eta" ? ", compressor" : machineOf(from)), quantity: PERFORMANCE[at[3]] };
  }
  const state = from.match(/^state:([\w-]+)\.(\w+)$/);
  if (state && PROPERTY[state[2]]) return { point: "Design point", quantity: `${PROPERTY[state[2]]} after the ${state[1]}` };
  const m = from.match(/^(machine|line):([\w-]+)\.(\w+)$/);
  if (!m) return {};
  const prop = PROPERTY[m[3]];
  // a machine's own figure (its efficiency, its pressure ratio) names the machine in the point
  if (!prop) return { point: m[1] === "machine" ? `Design point, ${m[2]}` : "Design point" };
  if (m[1] === "machine") return { point: "Design point", quantity: m[3] === "rpm" ? prop : `${m[2]} ${prop}` };
  const [a] = m[2].split("-");
  return { point: "Design point", quantity: m[2] === "intake-air" ? `intake air ${prop}` : `${prop} after the ${a}` };
}

// a point's compressor or turbine, from the path's ".c." or ".t."
const machineOf = (from?: string) => (from?.match(/\.c\./) ? ", compressor" : from?.match(/\.t\./) ? ", turbine" : "");

/** The episode's numbers as claims on its facts.json (WSD4): each with the TurboTides run and trust it came from. */
export function factClaims(slug: string, episode: string, facts: Fact[]) {
  return facts
    .filter((f) => f.show)
    .map((f) => {
      const path = fromPath(f.from);
      // the TurboTides path decides where it has one; the id's prefix only for facts without
      const when = path.point ?? WHEN.find(([re]) => re.test(f.id))?.[1]?.concat(machineOf(f.from));
      const src = [f.source.run && `TurboTides run ${f.source.run}`, f.source.version && `design version ${f.source.version}`, f.source.trust && `trust ${f.source.trust}`]
        .filter(Boolean)
        .join(", ");
      const q = /^\d/.test(f.show!) ? (QUANTITY[f.id.split("_").pop()!] ?? path.quantity) : undefined;
      // a figure that already says what it is ("101 % corrected speed") isn't named twice
      const words = q && !f.show!.includes(q) ? `${q} ${f.show}` : f.show!;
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

/** A package with no mid-beat stills keeps frames of the render itself, frames/f-<second>.jpg: those from the second
 * chapter's start (after the opening card and overview) to the last chapter's start (before the closing and its
 * bridge to another case), at most six, evenly spread. */
export function pickFrames(files: string[], chapters: { t_s: number; title: string }[], max = 6): { file: string; t: number; chapter: string }[] {
  if (chapters.length < 3) return [];
  const from = chapters[1].t_s;
  const to = chapters[chapters.length - 1].t_s;
  const frames = files
    .map((f) => ({ file: f, t: Number(f.match(/^f-(\d+)\.(?:jpe?g|png)$/i)?.[1] ?? NaN) }))
    .filter((f) => Number.isFinite(f.t) && f.t >= from && f.t < to)
    .sort((a, b) => a.t - b.t);
  const pick = frames.length <= max ? frames : Array.from({ length: max }, (_, i) => frames[Math.round((i * (frames.length - 1)) / (max - 1))]);
  return pick.map((f) => ({ ...f, chapter: [...chapters].reverse().find((c) => c.t_s <= f.t)!.title }));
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
