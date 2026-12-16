// The site's three events (atx-website-plan.md WSD11): a demo request, a video play and a click to YouTube. They
// reach GA4 only after the visitor consents; before that, and with GA4 not configured, there is no gtag and they go
// nowhere.

export type SiteEvent = "demo_request" | "video_play" | "youtube_click";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function track(name: SiteEvent, params: Record<string, string | number> = {}) {
  if (typeof window !== "undefined" && window.gtag) window.gtag("event", name, params);
}
