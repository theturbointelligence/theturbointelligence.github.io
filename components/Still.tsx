import { episodes } from "@/lib/videos";

/** A still of a public episode, from its imported frames (public/episodes/<slug>/), with its alt text as caption. */
export function Still({ episode, frame }: { episode: string; frame: string }) {
  const e = episodes().find((x) => x.slug === episode);
  const s = e?.stills.find((x) => x.file.endsWith(`/${frame}.webp`));
  if (!s) throw new Error(`no still "${frame}" of a public episode "${episode}"`);
  return (
    <figure className="not-prose my-8">
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves pictures as they are (WSD2) */}
      <img src={`/${s.file}`} alt="" loading="lazy" decoding="async" className="w-full rounded-lg border border-line bg-viewer-bg" />
      <figcaption className="mt-2 text-sm text-muted">{s.alt}</figcaption>
    </figure>
  );
}
