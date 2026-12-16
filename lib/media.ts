// The media list (docs/designs/presentations/atx-website-plan.md WSD7): every picture or model the site shows is in
// content/media.yaml with its source, its date and whether it is cleared - no customer's name or logo, no Chinese
// interface on an English page, no personal data. The check fails the build on a picture that isn't listed, isn't
// cleared, or isn't there.

import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { CONTENT, contentFiles } from "./content";
import type { Finding } from "./claims";

export const mediaSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  file: z.string().regex(/^(media|models)\//), // under public/: pictures in media/, 3D models in models/ (WSD20)
  source: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cleared: z.boolean(),
  alt: z.string().min(1),
  credit: z.string().optional(),
});

export type Media = z.infer<typeof mediaSchema>;

export function loadMedia(file = path.join(CONTENT, "media.yaml")): Map<string, Media> {
  const data = existsSync(file) ? parseYaml(readFileSync(file, "utf8")) ?? [] : [];
  const map = new Map<string, Media>();
  for (const m of z.array(mediaSchema).parse(data)) {
    if (map.has(m.id)) throw new Error(`media.yaml: "${m.id}" is listed twice`);
    map.set(m.id, m);
  }
  return map;
}

/** The media ids content refers to: <Figure id="..."/>, <MachineViewer model="..." still="..."/>, image: and gallery: [...] in front matter. */
export function mediaRefs(text: string): { line: number; id: string }[] {
  const out: { line: number; id: string }[] = [];
  text.split("\n").forEach((ln, i) => {
    for (const tag of ln.matchAll(/<(?:Figure|MachineViewer)\b([^>]*)>/g)) {
      for (const a of tag[1].matchAll(/\b(?:id|model|still)="([^"]+)"/g)) out.push({ line: i + 1, id: a[1] });
    }
    const fm = ln.match(/^image:\s*["']?([a-z0-9-]+)["']?\s*$/);
    if (fm) out.push({ line: i + 1, id: fm[1] });
    const gallery = ln.match(/^gallery:\s*\[([^\]]*)\]\s*$/);
    if (gallery) for (const id of gallery[1].split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean)) out.push({ line: i + 1, id });
  });
  return out;
}

function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...filesUnder(full));
    else out.push(full);
  }
  return out;
}

export function checkMedia(contentRoot = CONTENT, publicRoot = path.join(process.cwd(), "public")): Finding[] {
  const findings: Finding[] = [];
  const listFile = path.join(contentRoot, "media.yaml");
  let media: Map<string, Media>;
  try {
    media = loadMedia(listFile);
  } catch (e) {
    return [{ file: listFile, line: 0, message: String(e instanceof Error ? e.message : e) }];
  }
  for (const m of media.values()) {
    if (!existsSync(path.join(publicRoot, m.file))) findings.push({ file: listFile, line: 0, message: `"${m.id}": ${m.file} is not in public/` });
  }
  for (const file of contentFiles(contentRoot)) {
    if (path.resolve(file) === path.resolve(listFile)) continue;
    const rel = path.relative(process.cwd(), file);
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    for (const ref of mediaRefs(text)) {
      const m = media.get(ref.id);
      if (!m) findings.push({ file: rel, line: ref.line, message: `"${ref.id}" is not in media.yaml` });
      else if (!m.cleared) findings.push({ file: rel, line: ref.line, message: `"${ref.id}" is not cleared` });
    }
  }
  const listed = new Set([...media.values()].map((m) => path.resolve(publicRoot, m.file)));
  for (const dir of ["media", "models"]) {
    for (const f of filesUnder(path.join(publicRoot, dir))) {
      if (!listed.has(path.resolve(f))) findings.push({ file: path.relative(process.cwd(), f), line: 0, message: `a file in public/${dir} that media.yaml doesn't list` });
    }
  }
  return findings;
}
