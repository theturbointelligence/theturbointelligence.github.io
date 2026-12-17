import { readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";

export const OUT = path.join(process.cwd(), "out");

/** Every page of the built site, as its URL path. */
export function pages(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name !== "_next") walk(full);
      } else if (name.endsWith(".html") && !["404.html", "_not-found.html"].includes(name) && !/^google[0-9a-f]+\.html$/.test(name) /* Search Console's file */) {
        const rel = path.relative(OUT, full).replace(/\\/g, "/");
        out.push(rel === "index.html" ? "/" : `/${rel.replace(/\.html$/, "")}`);
      }
    }
  };
  walk(OUT);
  return out.sort();
}

/** The file GitHub Pages serves for an internal link, or null. */
export function fileFor(href: string): string | null {
  const p = decodeURIComponent(href.split(/[?#]/)[0]);
  const candidates = p === "/" || p === "" ? ["index.html"] : [p.slice(1), `${p.slice(1)}.html`, `${p.slice(1)}/index.html`];
  for (const c of candidates) {
    const f = path.join(OUT, c);
    if (existsSync(f) && statSync(f).isFile()) return f;
  }
  return null;
}
