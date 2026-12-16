// Writes content/videos/videos.json and public/videos/<id>.jpg from the channel's public feed (atx-website-plan.md
// WSD9, §6 Errors). Run before every build. A feed that can't be read leaves the committed list as it is and says so:
// the build never publishes an empty library because YouTube was unreachable. A feed that answers is the truth: a
// video it no longer lists leaves the site (WSR13).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseFeed } from "../lib/feed";
import { site } from "../lib/site";

const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${site.channel.id}`;
const out = path.join(process.cwd(), "content", "videos", "videos.json");
const thumbs = path.join(process.cwd(), "public", "videos");

async function main() {
  let xml: string;
  try {
    const r = await fetch(FEED, { signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    xml = await r.text();
  } catch (e) {
    const kept = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")).length : 0;
    console.warn(`videos: the channel's feed could not be read (${e instanceof Error ? e.message : e}); kept the committed list of ${kept}`);
    return;
  }
  const feed = parseFeed(xml);
  mkdirSync(thumbs, { recursive: true });
  const list = [];
  for (const v of feed) {
    const file = path.join(thumbs, `${v.youtube_id}.jpg`);
    if (!existsSync(file) && v.thumbnail_url) {
      try {
        const r = await fetch(v.thumbnail_url, { signal: AbortSignal.timeout(20_000) });
        if (r.ok) writeFileSync(file, Buffer.from(await r.arrayBuffer()));
      } catch {
        // the card falls back to the site's own poster; a thumbnail is a side task (CLAUDE.md "Errors")
      }
    }
    const { thumbnail_url: _url, ...rest } = v;
    void _url;
    list.push({ ...rest, thumbnail: existsSync(file) ? `videos/${v.youtube_id}.jpg` : "brand/logo.webp" });
  }
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(list, null, 2) + "\n");
  console.log(`videos: ${list.length} public on the channel`);
}

main();
