// The claims register (docs/designs/presentations/atx-website-plan.md WSD4): every capability statement and number
// on the site is a claim with a source and a date. The check fails the build on a figure written outside a claim, a
// claim that doesn't exist or has no source, and a claim whose source isn't built - except inside <Vision>, where
// each step shows its state (WSD28).

import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { CONTENT, contentFiles } from "./content";

export const claimState = z.enum(["built", "building", "planned"]);

export const claimSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  text: z.string().min(1),
  value: z.string().optional(),
  source: z.object({
    kind: z.enum(["plan", "commit", "demo", "facts", "readme"]),
    // a neutral reference when the source's own name carries a customer's (WSD27)
    ref: z.string().min(1),
    state: claimState,
  }),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type Claim = z.infer<typeof claimSchema>;

/** The episodes' own registers, content/episodes/<slug>/claims.yaml, written by import-episode from each episode's
 * facts.json (WSD22): their ids carry the episode's slug, so they never meet the site's. */
export function episodeClaimFiles(root: string): string[] {
  const dir = path.join(root, "episodes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((d) => path.join(dir, d, "claims.yaml"))
    .filter((f) => existsSync(f));
}

export function loadClaims(file = path.join(CONTENT, "claims.yaml")): Map<string, Claim> {
  const map = new Map<string, Claim>();
  for (const f of [file, ...episodeClaimFiles(path.dirname(file))]) {
    const data = existsSync(f) ? parseYaml(readFileSync(f, "utf8")) ?? [] : [];
    const rel = path.relative(path.dirname(file), f);
    for (const c of z.array(claimSchema).parse(data)) {
      if (map.has(c.id)) throw new Error(`${rel}: claim "${c.id}" is listed twice`);
      map.set(c.id, c);
    }
  }
  return map;
}

export type Finding = { file: string; line: number; message: string };

// A figure is a number standing on its own: "20 blades", "4.7", "99 %". Digits inside a word are names, not figures
// ("3D", "sCO2", "N2", "T-3100"), and so are ordered-list markers at the start of a line.
const FIGURE = /(?<![\p{L}\p{N}_.\-/#])\d[\d,.]*(?:\s?%)?(?![\p{L}\p{N}_\-/])/gu;

/** Blanks out what isn't prose, keeping line breaks so findings keep their line numbers. */
export function proseOnly(text: string): string {
  const blank = (m: string) => m.replace(/[^\n]/g, " ");
  return text
    .replace(/^---\n[\s\S]*?\n---\n/, (m) => blank(m)) // front matter is checked as values, separately
    .replace(/```[\s\S]*?```/g, blank) // fenced code
    .replace(/`[^`\n]*`/g, blank) // inline code
    .replace(/<Claim\b[^>]*\/>/g, blank) // a claim carries its own number
    .replace(/<[A-Za-z][^>]*>|<\/[A-Za-z][^>]*>/g, blank) // other tags and their attributes
    .replace(/\]\([^)]*\)/g, (m) => "]" + blank(m.slice(1))) // link targets
    .replace(/^\s*\d+\.\s/gm, blank); // ordered-list markers
}

export function findFigures(text: string): { line: number; figure: string }[] {
  const out: { line: number; figure: string }[] = [];
  proseOnly(text)
    .split("\n")
    .forEach((ln, i) => {
      for (const m of ln.matchAll(FIGURE)) out.push({ line: i + 1, figure: m[0].trim() });
    });
  return out;
}

/** Ranges (line numbers) of <Vision>...</Vision> blocks, where claims may be in development or planned. */
function visionLines(text: string): Set<number> {
  const lines = new Set<number>();
  let open = -1;
  text.split("\n").forEach((ln, i) => {
    if (/<Vision\b/.test(ln)) open = i + 1;
    if (open > 0) lines.add(i + 1);
    if (/<\/Vision>/.test(ln)) open = -1;
  });
  return lines;
}

// Front-matter and YAML fields that hold names, paths and numbers that aren't claims.
const EXEMPT_KEYS = new Set([
  "sources", "order", "layers", "image", "gallery", "href", "locale", "id", "youtube_id", "category", "pages", "article",
  "date", "video", "products", "solutions", "kind",
]);

/** The prose string values of parsed YAML, skipping fields that hold names, paths and orders. */
function stringValues(data: unknown): string[] {
  const out: string[] = [];
  const walk = (v: unknown, key?: string) => {
    if (key && EXEMPT_KEYS.has(key)) return;
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => walk(x));
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  walk(data);
  return out;
}

function frontMatter(text: string): unknown {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  return m ? parseYaml(m[1]) ?? {} : {};
}

export function checkClaims(contentRoot = CONTENT, claimsFile = path.join(contentRoot, "claims.yaml")): Finding[] {
  const findings: Finding[] = [];
  let claims: Map<string, Claim>;
  try {
    claims = loadClaims(claimsFile);
  } catch (e) {
    return [{ file: claimsFile, line: 0, message: String(e instanceof Error ? e.message : e) }];
  }
  for (const file of contentFiles(contentRoot)) {
    // a register is the claims, not prose: the site's and each episode's
    if (path.resolve(file) === path.resolve(claimsFile) || path.basename(file) === "claims.yaml") continue;
    const rel = path.relative(process.cwd(), file);
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    if (/\.ya?ml$/.test(file)) {
      // YAML content (the platform's layers) is prose in values: each string value's figures are checked
      for (const v of stringValues(parseYaml(text))) {
        for (const f of findFigures(v)) findings.push({ file: rel, line: 0, message: `figure "${f.figure}" outside a claim in "${v}"` });
      }
      continue;
    }
    for (const v of stringValues(frontMatter(text))) {
      for (const f of findFigures(v)) findings.push({ file: rel, line: 1, message: `figure "${f.figure}" outside a claim in front matter: "${v}"` });
    }
    for (const f of findFigures(text)) findings.push({ file: rel, line: f.line, message: `figure "${f.figure}" outside a claim` });
    const vision = visionLines(text);
    text.split("\n").forEach((ln, i) => {
      for (const m of ln.matchAll(/<Step\b[^>]*\bclaim="([^"]+)"/g)) {
        if (!claims.has(m[1])) findings.push({ file: rel, line: i + 1, message: `vision step's claim "${m[1]}" is not in claims.yaml` });
      }
      for (const m of ln.matchAll(/<Claim\b[^>]*\bid="([^"]+)"/g)) {
        const c = claims.get(m[1]);
        if (!c) findings.push({ file: rel, line: i + 1, message: `claim "${m[1]}" is not in claims.yaml` });
        else if (c.source.state !== "built" && !vision.has(i + 1)) {
          findings.push({ file: rel, line: i + 1, message: `claim "${m[1]}" is ${c.source.state}, not built: only a <Vision> step may show it` });
        }
      }
    });
  }
  return findings;
}
