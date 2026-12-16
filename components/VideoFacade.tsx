"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { embedUrl, watchUrl } from "@/lib/youtube";

// A click-to-load player (atx-website-plan.md WSD9): the page shows a local poster and asks nothing of YouTube until
// the visitor clicks; then a youtube-nocookie embed plays in place. Chapters and transcript lines seek it with a
// "video-seek" event; once it plays, the seek goes to the player through its JavaScript API (enablejsapi=1).

export const SEEK = "video-seek";
export type SeekDetail = { id: string; t: number };

export function seek(id: string, t: number) {
  window.dispatchEvent(new CustomEvent<SeekDetail>(SEEK, { detail: { id, t } }));
}

export function VideoFacade({ id, title, poster, vertical = false, priority = false, dark = false }: {
  id: string;
  title: string;
  poster: string;
  vertical?: boolean;
  priority?: boolean;
  dark?: boolean; // on the channel's graphite band, where the link needs a light colour
}) {
  const [start, setStart] = useState<number | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const { id: target, t } = (e as CustomEvent<SeekDetail>).detail;
      if (target !== id) return;
      box.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      const win = frame.current?.contentWindow;
      if (!win) {
        track("video_play", { video_id: id, start: t });
        return setStart(t);
      }
      for (const [func, args] of [["seekTo", [t, true]], ["playVideo", []]] as const) {
        win.postMessage(JSON.stringify({ event: "command", func, args }), "*");
      }
      box.current?.setAttribute("data-seeked", String(t));
    };
    window.addEventListener(SEEK, on);
    return () => window.removeEventListener(SEEK, on);
  }, [id]);

  return (
    <div>
      <div
        ref={box}
        className={`relative overflow-hidden rounded-lg border border-viewer-line bg-viewer-bg ${vertical ? "aspect-[9/16]" : "aspect-video"}`}
        data-video-facade={start === null ? "poster" : "playing"}
        data-video-id={id}
        data-seeked={start ?? undefined}
      >
        {start === null ? (
          <button type="button" onClick={() => { track("video_play", { video_id: id }); setStart(0); }} className="group absolute inset-0 h-full w-full" aria-label={`Play: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a local poster, so nothing is asked of YouTube (WSD9) */}
            <img src={`/${poster}`} alt="" loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-black/10 transition group-hover:bg-black/25">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-channel-red/90 text-paper shadow-lg">
                <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7" aria-hidden="true">
                  <path d="M8 5v14l11-7z" fill="currentColor" />
                </svg>
              </span>
            </span>
          </button>
        ) : (
          <iframe
            ref={frame}
            src={embedUrl(id, start)}
            title={title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        )}
      </div>
      <a href={watchUrl(id)} className={`mt-2 inline-block text-sm underline-offset-2 hover:underline ${dark ? "text-channel-steel" : "text-cyan-ink"}`} data-watch-on-youtube>
        Watch on YouTube
      </a>
    </div>
  );
}

/** A button that seeks the player: a chapter or a transcript line. */
export function SeekButton({ id, t, children, className }: { id: string; t: number; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={() => seek(id, t)} className={className} data-seek={t}>
      {children}
    </button>
  );
}
