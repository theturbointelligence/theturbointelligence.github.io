// Content loaders and their schemas (docs/designs/presentations/atx-website-plan.md WSD3). Every page's words live
// in content/ as Markdown/MDX with YAML front matter, or as YAML; the schemas fail the build on a malformed file.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

export const CONTENT = path.join(process.cwd(), "content");

export const layerId = z.enum(["simulation", "design", "intelligence", "agentic"]);
export type LayerId = z.infer<typeof layerId>;

const base = {
  title: z.string().min(1),
  description: z.string().min(1),
  locale: z.literal("en").default("en"),
  // the decks and plans in ATX's docs/ the page's words are rewritten from (WSD21)
  sources: z.array(z.string()).default([]),
};

export const pageSchema = z.object({
  ...base,
  eyebrow: z.string().optional(),
  headline: z.string().optional(),
  lead: z.string().optional(),
  actions: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
  // the platform's layers the page uses, named in a strip under its header (WSD30)
  layers: z.array(layerId).default([]),
  // section headings and leads, so a page's words stay in content/ rather than in its code
  sections: z.record(z.string(), z.object({ title: z.string(), lead: z.string().optional() })).default({}),
});

export const productSchema = z.object({
  ...base,
  name: z.string(),
  order: z.number().int(),
  summary: z.string(),
  layers: z.array(layerId).min(1),
  image: z.string().optional(),
  // cleared pictures from media.yaml of the platform doing this work (WSD7); a product shows three or more
  gallery: z.array(z.string()).default([]),
});

export const solutionSchema = productSchema;

// An article or a case study (WSD3, WSP6): tied to the video it writes up, the products and solutions it shows, and
// the layers it used; its numbers are claims, usually the episode's own (content/episodes/<slug>/claims.yaml). Case
// studies name no customer unless the owner says so (WSD27).
export const articleSchema = z.object({
  ...base,
  kind: z.enum(["article", "case-study"]).default("article"),
  // gray-matter reads a bare date as a Date
  date: z.preprocess((d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  summary: z.string(),
  video: z.string().optional(), // an episode's slug
  products: z.array(z.string()).default([]),
  solutions: z.array(z.string()).default([]),
  layers: z.array(layerId).default([]),
  image: z.string().optional(), // a media.yaml id or a path under public/ for the card
});

export const layerSchema = z.object({
  id: layerId,
  name: z.string(),
  part: z.string(),
  summary: z.string(),
});

export type Page = z.infer<typeof pageSchema>;
export type Product = z.infer<typeof productSchema>;
export type Layer = z.infer<typeof layerSchema>;
export type Article = z.infer<typeof articleSchema>;

export type Doc<T> = { slug: string; file: string; front: T; body: string };

function load<T>(file: string, schema: z.ZodType<T>): Doc<T> {
  const raw = readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`${path.relative(process.cwd(), file)}: ${z.prettifyError(parsed.error)}`);
  }
  return { slug: path.basename(file).replace(/\.mdx?$/, ""), file, front: parsed.data, body: content };
}

export function collection<T>(dir: string, schema: z.ZodType<T>): Doc<T>[] {
  const full = path.join(CONTENT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => load(path.join(full, f), schema));
}

export function page(name: string): Doc<Page> {
  return load(path.join(CONTENT, "pages", `${name}.mdx`), pageSchema);
}

export function products(): Doc<Product>[] {
  return collection("products", productSchema).sort((a, b) => a.front.order - b.front.order);
}

export function solutions(): Doc<Product>[] {
  return collection("solutions", solutionSchema).sort((a, b) => a.front.order - b.front.order);
}

export function articles(): Doc<Article>[] {
  return collection("articles", articleSchema).sort((a, b) => b.front.date.localeCompare(a.front.date));
}

/** The articles that name a page: a product, a solution or a video, by its path. */
export function articlesFor(pagePath: string): Doc<Article>[] {
  return articles().filter((a) =>
    [...a.front.products.map((p) => `/products/${p}`), ...a.front.solutions.map((s) => `/solutions/${s}`), a.front.video && `/insights/videos/${a.front.video}`].includes(pagePath),
  );
}

export function layers(): Layer[] {
  const data = parseYaml(readFileSync(path.join(CONTENT, "platform", "layers.yaml"), "utf8"));
  return z.array(layerSchema).length(4).parse(data);
}

export function legal(
  name: "privacy" | "terms" | "uploader",
  on: { form: false | "formspree" | "firebase"; analytics: boolean } = { form: false, analytics: false },
): string {
  const html = readFileSync(path.join(CONTENT, "legal", `${name}.html`), "utf8");
  if (name !== "privacy") return html;
  // the website section says what this build has switched on and nothing more (WSD10, WSD11)
  const part = (p: string) => readFileSync(path.join(CONTENT, "legal", `website-${p}.html`), "utf8");
  const website = [part("base"), on.form === "formspree" ? part("formspree") : on.form === "firebase" ? part("form") : "", on.analytics ? part("analytics") : ""].join("      ");
  return html.replace(/<!-- website:[^>]*-->/, website.trim());
}

/** Every content file, for the checks: Markdown, MDX and YAML under content/. */
export function contentFiles(root: string = CONTENT): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(mdx?|ya?ml)$/.test(name)) out.push(full);
    }
  };
  if (existsSync(root)) walk(root);
  return out;
}
