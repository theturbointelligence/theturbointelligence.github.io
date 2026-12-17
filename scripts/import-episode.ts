// npm run import-episode -- <package folder> [--facts <facts.json>] [--slug s] [--layers a,b] [--products a,b]
//   [--solutions a,b] [--out <content root>] [--public <public root>]
//
// Brings one published episode onto the site from its upload package (atx-website-plan.md WSD22, WSD23): the
// package's video\ folder (uploaded.json, youtube.json, captions.srt, thumbnail.jpg, poster.jpg, stills\,
// render.json) and its short\ folder, plus the episode's facts.json from the video plugin. It refuses a video that
// isn't public on YouTube - by its package or, since the package keeps its privacy at upload, by the channel's feed
// in content/videos/videos.json - so nothing private reaches the public repository (WSR12). The commit and push are the
// owner's (WSD15).

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { stringify } from "yaml";
import { layerId, type LayerId } from "../lib/content";
import { episodeJson, factClaims, pickFrames, pickStills, refusal, toVtt, utmLinks, type Fact, type Uploaded } from "../lib/episode";
import { chaptersFrom, clock } from "../lib/videos";
import { site } from "../lib/site";

const PLUGIN_EPISODES = "C:/Users/mikej/SoftDev/ATX_Plugin/ATX_Plugin_Video_Turbo_Intelligence/episodes";

function args(argv: string[]) {
  const o: Record<string, string> = {};
  const pos: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) o[argv[i].slice(2)] = argv[++i] ?? "";
    else pos.push(argv[i]);
  }
  return { pkg: pos[0], o };
}

const list = (s?: string) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);
// a BOM is dropped: Windows tools write one, and JSON.parse refuses it
const json = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8").replace(/^\uFEFF/, "")) as T;

export async function importEpisode(argv: string[]): Promise<string> {
  const { pkg, o } = args(argv);
  if (!pkg) throw new Error("usage: import-episode <package folder> [--facts f] [--slug s] [--short <folder>] [--frames <folder>] [--layers a,b] ...");
  const video = existsSync(path.join(pkg, "video", "uploaded.json")) ? path.join(pkg, "video") : pkg;
  const need = (f: string) => {
    const p = path.join(video, f);
    if (!existsSync(p)) throw new Error(`the package has no ${f} (looked in ${video})`);
    return p;
  };

  // the channel's public videos now, as fetch-videos last read them from its feed (WSD23)
  const content = o.out || path.join(process.cwd(), "content");
  const feedFile = path.join(content, "videos", "videos.json");
  const publicNow = new Set<string>(existsSync(feedFile) ? json<{ youtube_id: string }[]>(feedFile).map((v) => v.youtube_id) : []);
  const up = json<Uploaded>(need("uploaded.json"));
  const no = refusal(up, site.channel.id, publicNow);
  if (no) throw new Error(`not imported: ${no}`);

  const render = existsSync(path.join(video, "render.json")) ? json<{ episode?: string; seconds?: number }>(path.join(video, "render.json")) : {};
  const episode = render.episode ?? path.basename(path.resolve(pkg));
  const slug = o.slug || episode;
  const youtube = json<{ snippet?: { title: string; description: string }; title?: string; description?: string }>(need("youtube.json"));
  const yt = youtube.snippet ?? { title: youtube.title ?? up.title ?? slug, description: youtube.description ?? "" };

  const factsFile = o.facts || path.join(PLUGIN_EPISODES, episode, "facts.json");
  if (!existsSync(factsFile)) throw new Error(`no facts.json for ${episode}: pass --facts <file> (looked for ${factsFile})`);
  const raw = json<Fact[] | Record<string, Omit<Fact, "id">>>(factsFile);
  const facts: Fact[] = Array.isArray(raw) ? raw : Object.entries(raw).map(([id, f]) => ({ id, ...f }));

  const layers = list(o.layers || "simulation,design").map((l) => layerId.parse(l)) as LayerId[];
  // the Short beside the video, or --short <folder>: a package re-uploaded keeps its earlier uploads in dated folders
  // (video-<date>, short-<date>), and the public one may be one of those
  const shortDir = o.short ? path.resolve(o.short) : path.join(path.resolve(video), "..", "short");
  const short = existsSync(path.join(shortDir, "uploaded.json")) ? json<Uploaded>(path.join(shortDir, "uploaded.json")) : null;
  const shortId = short && !refusal(short, site.channel.id, publicNow) ? short.videoId : undefined;

  const out = path.join(content, "episodes", slug);
  const pub = path.join(o.public || path.join(process.cwd(), "public"), "episodes", slug);
  mkdirSync(out, { recursive: true });
  mkdirSync(pub, { recursive: true });

  // the pictures as WebP: the thumbnail, the poster for the player, three to six stills (WSD23)
  await sharp(need("thumbnail.jpg")).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(pub, "thumbnail.webp"));
  if (existsSync(path.join(video, "poster.jpg"))) {
    await sharp(path.join(video, "poster.jpg")).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(pub, "poster.webp"));
  }
  let shortPoster: string | undefined;
  if (shortId && existsSync(path.join(shortDir, "poster.jpg"))) {
    await sharp(path.join(shortDir, "poster.jpg")).resize({ width: 540, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(pub, "short.webp"));
    shortPoster = `episodes/${slug}/short.webp`;
  }
  const stillsDir = path.join(video, "stills");
  const picked = existsSync(stillsDir) ? pickStills(readdirSync(stillsDir)) : [];
  const stills: { file: string; alt: string }[] = [];
  for (const f of picked) {
    const name = f.replace(/-60\.\w+$/, "");
    await sharp(path.join(stillsDir, f)).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(pub, `${name}.webp`));
    stills.push({ file: `episodes/${slug}/${name}.webp`, alt: `${yt.title}: ${name.replace(/^[a-z]+-/, "").replace(/-/g, " ")}` });
  }
  // frames named f-<second>.jpg: the render's, or --frames <folder> where the package has too few to choose from
  const framesDir = o.frames ? path.resolve(o.frames) : path.join(video, "frames");
  if (!stills.length && existsSync(framesDir)) {
    for (const f of pickFrames(readdirSync(framesDir), chaptersFrom(yt.description))) {
      const name = `frame-${f.t}`;
      await sharp(path.join(framesDir, f.file)).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(pub, `${name}.webp`));
      stills.push({ file: `episodes/${slug}/${name}.webp`, alt: `${yt.title}: ${f.chapter}, at ${clock(f.t)}` });
    }
  }

  const claims = factClaims(slug, episode, facts);
  const vtt = toVtt(readFileSync(need("captions.srt"), "utf8"));
  const ep = episodeJson({
    slug,
    up,
    youtube: yt,
    duration_s: render.seconds,
    shortId,
    shortPoster,
    layers,
    products: list(o.products || "atx"),
    solutions: list(o.solutions),
    stills,
    facts: claims.map((c) => c.id),
  });

  writeFileSync(path.join(out, "episode.json"), JSON.stringify(ep, null, 2) + "\n");
  writeFileSync(path.join(out, "transcript.vtt"), vtt);
  writeFileSync(
    path.join(out, "claims.yaml"),
    `# The episode's numbers, from ${path.basename(factsFile)} (TurboTides runs through ATX); written by import-episode.\n` +
      stringify(claims),
  );
  writeFileSync(path.join(out, "youtube-links.txt"), utmLinks(site.url, slug).markdown);
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]).replace(/\.ts$/, "") === path.resolve(import.meta.filename ?? "").replace(/\.ts$/, "");
if (isMain) {
  importEpisode(process.argv.slice(2))
    .then((out) => console.log(`import-episode: wrote ${path.relative(process.cwd(), out)}`))
    .catch((e) => {
      console.error(`import-episode: ${e instanceof Error ? e.message : e}`);
      process.exit(1);
    });
}
