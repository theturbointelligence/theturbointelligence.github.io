// The site search's index (lib/search.ts): after the build, every exported page's own words into out/search-index.json,
// which the search page fetches. The search page itself, the 404 page and Search Console's file are not pages to find.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { docFrom, type SearchDoc } from "../lib/search";
import { site } from "../lib/site";

const OUT = path.join(process.cwd(), "out");
const SKIP = new Set(["404.html", "_not-found.html", "search.html"]);

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name.startsWith("_") ? [] : pages(full);
    return name.endsWith(".html") && !SKIP.has(name) && !/^google[0-9a-f]+\.html$/.test(name) ? [full] : [];
  });
}

const suffixes = [` - ${site.platform} - ${site.company}`, ` | ${site.company}`];
const docs: SearchDoc[] = pages(OUT).map((f) => {
  const rel = path.relative(OUT, f).replace(/\\/g, "/");
  const p = rel === "index.html" ? "/" : rel === "privacy.html" || rel === "terms.html" ? `/${rel}` : `/${rel.replace(/\.html$/, "")}`;
  const d = docFrom(p, readFileSync(f, "utf8"), suffixes);
  return p === "/" ? { ...d, title: "Home" } : d;
});
docs.sort((a, b) => a.path.localeCompare(b.path));
const json = JSON.stringify(docs);
writeFileSync(path.join(OUT, "search-index.json"), json);
console.log(`search: ${docs.length} pages, ${Math.round(json.length / 1024)} kB`);
