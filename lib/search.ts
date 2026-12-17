// Site search (the owner, 2026-12-16): an index of every page's own words, made after the build from the exported
// HTML (scripts/build-search.ts), and searched in the browser, as the video library is (atx-website-plan.md WSD9).
// Reading the export rather than the content means a page is found by exactly what it shows: its claims' values,
// its chapters and its transcript included. No dependency and no service: the index is one static JSON file.

export type SearchDoc = { path: string; title: string; kind: string; description: string; headings: string; body: string };
export type SearchHit = { doc: SearchDoc; score: number; snippet: { text: string; mark: boolean }[] };

/** The longest body kept per page, so one long transcript doesn't make the index heavy. */
export const BODY_MAX = 20000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: "...", deg: "°" };

export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

const text = (html: string) => decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** What a section of a path is, for the result's label. */
export function kindOf(p: string): string {
  if (/^\/products\/./.test(p)) return "Product";
  if (/^\/solutions\/./.test(p)) return "Solution";
  if (/^\/insights\/videos\/./.test(p)) return "Video";
  if (/^\/insights\/articles\/./.test(p)) return "Article";
  return "Page";
}

/** One exported page as a search record: its title without the site's suffix, description, headings and main text. */
export function docFrom(p: string, html: string, suffixes: string[]): SearchDoc {
  let title = text(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? p);
  for (const s of suffixes) if (title.endsWith(s)) title = title.slice(0, -s.length).trim();
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? "");
  let main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  main = main.replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, " ");
  const headings = [...main.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map((m) => text(m[1])).filter(Boolean).join(" · ");
  return { path: p, title, kind: kindOf(p), description, headings, body: text(main).slice(0, BODY_MAX) };
}

/** Lower case without accents, so "Ecole" finds "École". */
export const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function words(q: string): string[] {
  return [...new Set(fold(q).split(/[^\p{L}\p{N}%.-]+/u).map((w) => w.replace(/^[.-]+|[.-]+$/g, "")).filter((w) => w.length > 0))];
}

/** The pages that contain every word, best first: a word in the title counts most, then headings, description, body. */
export function search(index: SearchDoc[], q: string, limit = 20): SearchHit[] {
  const ws = words(q);
  if (!ws.length) return [];
  const hits: SearchHit[] = [];
  for (const doc of index) {
    const f = { title: fold(doc.title), headings: fold(doc.headings), description: fold(doc.description), body: fold(doc.body) };
    let score = 0;
    let all = true;
    for (const w of ws) {
      const s = (f.title.includes(w) ? 10 : 0) + (f.headings.includes(w) ? 5 : 0) + (f.description.includes(w) ? 3 : 0) + Math.min(count(f.body, w), 5);
      if (!s) { all = false; break; }
      score += s;
    }
    if (all) hits.push({ doc, score, snippet: snippet(doc.body || doc.description, ws) });
  }
  return hits.sort((a, b) => b.score - a.score || a.doc.path.localeCompare(b.doc.path)).slice(0, limit);
}

function count(s: string, w: string): number {
  let n = 0;
  for (let i = s.indexOf(w); i >= 0 && n < 5; i = s.indexOf(w, i + w.length)) n++;
  return n;
}

/** About 200 characters around the first word found, cut at spaces, with each word marked. */
export function snippet(body: string, ws: string[], width = 200): { text: string; mark: boolean }[] {
  const f = fold(body);
  const at = Math.min(...ws.map((w) => f.indexOf(w)).filter((i) => i >= 0), Infinity);
  let start = at === Infinity ? 0 : Math.max(0, at - 60);
  let end = Math.min(body.length, start + width);
  if (start > 0) start = body.indexOf(" ", start) + 1 || start;
  if (end < body.length) end = body.lastIndexOf(" ", end) > start ? body.lastIndexOf(" ", end) : end;
  const piece = body.slice(start, end);
  const fp = fold(piece);
  const parts: { text: string; mark: boolean }[] = [];
  let i = 0;
  while (i < piece.length) {
    let next = -1;
    let len = 0;
    for (const w of ws) {
      const j = fp.indexOf(w, i);
      if (j >= 0 && (next < 0 || j < next)) { next = j; len = w.length; }
    }
    if (next < 0) { parts.push({ text: piece.slice(i), mark: false }); break; }
    if (next > i) parts.push({ text: piece.slice(i, next), mark: false });
    parts.push({ text: piece.slice(next, next + len), mark: true });
    i = next + len;
  }
  if (start > 0) parts.unshift({ text: "... ", mark: false });
  if (end < body.length) parts.push({ text: " ...", mark: false });
  return parts;
}
