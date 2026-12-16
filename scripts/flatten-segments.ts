// Next.js 16's static export writes each route's prefetch segments as nested folders
// (out/platform/__next.platform/__PAGE__.txt), while the browser asks for one dot-joined name
// (out/platform/__next.platform.__PAGE__.txt). A static host can't rewrite one into the other, so each nested file is
// also written under its flat name; otherwise every link's prefetch is a 404 on GitHub Pages (WSD2, WSD13).
import { copyFileSync, existsSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");
let written = 0;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const f = path.join(dir, n);
    return statSync(f).isDirectory() ? files(f) : [f];
  });
}

function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (!statSync(full).isDirectory() || name === "_next") continue;
    if (name.startsWith("__next.")) {
      for (const f of files(full)) {
        const flat = path.join(dir, [name, ...path.relative(full, f).split(path.sep)].join("."));
        if (!existsSync(flat)) {
          copyFileSync(f, flat);
          written++;
        }
      }
    } else {
      walk(full);
    }
  }
}

if (existsSync(OUT)) walk(OUT);

// The video and article routes' placeholders, made only while there is none (app/insights/*/[slug]/page.tsx): a
// static export needs one page per dynamic route, but the site serves none for it.
for (const route of ["videos", "articles"]) {
  const none = path.join(OUT, "insights", route, "_none");
  for (const f of [`${none}.html`, `${none}.txt`, none]) if (existsSync(f)) rmSync(f, { recursive: true, force: true });
}
console.log(`segments: ${written} flat name${written === 1 ? "" : "s"} written`);
