// The channel's public uploads from its RSS feed (atx-website-plan.md WSD9, §13 spike 1): no key, the latest 15
// public videos. Parsed with a few patterns rather than an XML library: the feed's shape is YouTube's and fixed.

export type FeedVideo = {
  youtube_id: string;
  title: string;
  description: string;
  published: string;
  thumbnail_url: string;
  short: boolean;
};

const unescape = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? unescape(m[1].trim()) : "";
};

/** The feed's entries, newest first, as the site keeps them. A Short is told by its link (/shorts/) or its title. */
export function parseFeed(xml: string): FeedVideo[] {
  if (!/<feed[\s>]/.test(xml)) throw new Error("not a YouTube channel feed");
  const out: FeedVideo[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const id = tag(e, "yt:videoId");
    if (!id) continue;
    const link = e.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "";
    const title = tag(e, "title");
    out.push({
      youtube_id: id,
      title,
      description: tag(e, "media:description"),
      published: tag(e, "published"),
      thumbnail_url: unescape(e.match(/<media:thumbnail[^>]*url="([^"]+)"/)?.[1] ?? ""),
      short: link.includes("/shorts/") || /#shorts\b/i.test(title),
    });
  }
  return out.sort((a, b) => b.published.localeCompare(a.published));
}
