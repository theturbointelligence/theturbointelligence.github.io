// YouTube's addresses, with no Node imports, so the browser's components share them with the build (WSD9).
export const watchUrl = (id: string, t = 0) => `https://www.youtube.com/watch?v=${id}${t ? `&t=${t}s` : ""}`;
export const shortUrl = (id: string) => `https://www.youtube.com/shorts/${id}`;
export const embedUrl = (id: string, start = 0) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&enablejsapi=1&rel=0${start ? `&start=${start}` : ""}`;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const categories = {
  explained: "Turbomachinery explained",
  technology: "Engineering technology",
  industry: "Industry applications",
  "atx-in-action": "ATX in action",
} as const;
export type Category = keyof typeof categories;
