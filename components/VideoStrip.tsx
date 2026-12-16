import Link from "next/link";
import type { LibraryItem } from "@/lib/videos";
import { VideoCard } from "./VideoLibrary";
import { Section } from "./Section";

/** A few videos on a page that isn't the library: Home's featured and latest, a product's or solution's own (WSD22,
 * WSD25). With none, the page shows nothing. */
export function VideoStrip({ items, title, lead, tone }: { items: LibraryItem[]; title: string; lead?: string; tone?: "paper" | "mist" }) {
  if (!items.length) return null;
  return (
    <Section title={title} lead={lead} tone={tone}>
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3" data-video-strip>
        {items.slice(0, 3).map((v) => (
          <VideoCard key={v.youtube_id} v={v} />
        ))}
      </div>
      <Link href="/insights/videos" className="mt-6 inline-block text-cyan-ink hover:underline">All engineering videos</Link>
    </Section>
  );
}
