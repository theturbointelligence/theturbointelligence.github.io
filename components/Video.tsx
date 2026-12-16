import { episodes } from "@/lib/videos";
import { VideoFacade } from "./VideoFacade";

/** An episode's video inside an article (WSP6): the same click-to-load player as its page, linked to that page. */
export function Video({ episode }: { episode: string }) {
  const e = episodes().find((x) => x.slug === episode);
  if (!e) throw new Error(`no public episode "${episode}": import it, and make sure the channel lists it, first`);
  return (
    <figure className="not-prose my-8">
      <VideoFacade id={e.youtube_id} title={e.title} poster={e.thumbnail.replace(/thumbnail\.webp$/, "poster.webp")} />
      <figcaption className="mt-1 text-sm text-muted">
        <a href={`/insights/videos/${e.slug}`} className="text-cyan-ink hover:underline">{e.title}</a>: the video, its chapters and its transcript
      </figcaption>
    </figure>
  );
}
