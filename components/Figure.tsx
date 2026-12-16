import { loadMedia, type Media } from "@/lib/media";

let cache: Map<string, Media> | undefined;
export const media = () => (cache ??= loadMedia());

/** A cleared picture from content/media.yaml, with its alt text and caption (WSD7). */
export function Figure({ id, caption, priority = false }: { id: string; caption?: string; priority?: boolean }) {
  const m = media().get(id);
  if (!m) throw new Error(`"${id}" is not in media.yaml`);
  if (!m.cleared) throw new Error(`"${id}" is not cleared`);
  return (
    <figure className="my-6">
      {/* eslint-disable-next-line @next/next/no-img-element -- a static export serves pictures as they are (WSD2) */}
      <img
        src={`/${m.file}`}
        alt={m.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="w-full rounded-lg border border-line bg-viewer-bg"
      />
      {(caption || m.credit) && (
        <figcaption className="mt-2 text-sm text-muted">
          {caption}
          {m.credit && <span className="ml-1">{m.credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}
