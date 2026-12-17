"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { search, type SearchDoc } from "@/lib/search";

// The search page's box and results (lib/search.ts): the index is fetched once, results follow each keystroke, and
// the address keeps the words only when the engineer presses Enter, so a link to the results works and GA4 counts
// one search, not one per keystroke (WSD11's consent still applies).
export function SearchResults() {
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<SearchDoc[] | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // The words from the header's box arrive in the address; read once, after hydration.
    const initial = new URLSearchParams(window.location.search).get("q") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable in the browser
    setQ(initial);
    box.current?.focus();
    fetch("/search-index.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: SearchDoc[]) => setIndex(d))
      .catch(() => setFailed(true));
  }, []);

  const hits = useMemo(() => (index ? search(index, q) : []), [index, q]);
  const asked = q.trim().length > 0;

  return (
    <div className="max-w-3xl" data-search>
      <form
        role="search"
        action="/search"
        onSubmit={(e) => {
          e.preventDefault();
          window.history.replaceState(null, "", q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search");
        }}
      >
        <label htmlFor="search-page-q" className="sr-only">Search the site</label>
        <input
          id="search-page-q"
          ref={box}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search pages, articles and videos"
          autoComplete="off"
          className="w-full rounded-md border border-line px-4 py-3 text-lg text-slate"
          data-search-input
        />
      </form>
      <p className="mt-4 text-sm text-muted" aria-live="polite" data-search-status>
        {failed ? "The search index could not be loaded. Please try again later." : !index ? "Loading..." : !asked ? "Type a word to search every page, article and video." : hits.length ? `${hits.length} ${hits.length === 1 ? "page" : "pages"} found` : `Nothing found for "${q.trim()}".`}
      </p>
      <ol className="mt-6 flex flex-col gap-6" data-search-results>
        {hits.map((h) => (
          <li key={h.doc.path} data-search-result={h.doc.path}>
            <p className="eyebrow text-cyan-ink">{h.doc.kind}</p>
            <Link href={h.doc.path} className="mt-1 block text-lg font-semibold text-navy hover:text-blue">{h.doc.title}</Link>
            <p className="mt-1 text-sm leading-relaxed text-slate">
              {h.snippet.map((s, i) => (s.mark ? <mark key={i} className="rounded-sm bg-highlight text-navy">{s.text}</mark> : <span key={i}>{s.text}</span>))}
            </p>
          </li>
        ))}
      </ol>
      <noscript><p className="mt-4 text-muted">Search runs in your browser and needs JavaScript.</p></noscript>
    </div>
  );
}
