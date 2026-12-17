import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

// SEO from the content (atx-website-plan.md WSD12): the sitemap lists every page the export has, each page names
// its one canonical address, robots.txt points to the sitemap, and every page has the Open Graph card.

const SITE = "https://theturbointelligence.github.io";
function pages(dir = "out", base = ""): string[] {
  return readdirSync(dir).flatMap((n) => {
    const f = path.join(dir, n);
    if (statSync(f).isDirectory()) return n.startsWith("_") || n.startsWith("__") ? [] : pages(f, `${base}/${n}`);
    // Search Console's ownership file (public/google<token>.html) is served, but it is not a page
    if (!n.endsWith(".html") || n === "404.html" || n === "_not-found.html" || /^google[0-9a-f]+\.html$/.test(n)) return [];
    const p = `${base}/${n.replace(/\.html$/, "")}`;
    return [p === "/index" ? "/" : ["/privacy", "/terms"].includes(p) ? `${p}.html` : p];
  });
}

test("the sitemap lists every page, and robots.txt points to it", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/");
  expect(listed.sort()).toEqual(pages().sort());
  expect(await (await request.get("/robots.txt")).text()).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test("every page names its canonical address and has the Open Graph card", async ({ page }) => {
  for (const p of pages()) {
    await page.goto(p);
    await expect(page.locator('link[rel="canonical"]'), p).toHaveAttribute("href", p === "/" ? SITE : `${SITE}${p}`);
    await expect(page.locator('meta[property="og:image"]').first(), p).toHaveAttribute("content", /^https:\/\/theturbointelligence\.github\.io\/.+\.(png|webp|jpg)/);
  }
});

test("a product page carries its SoftwareApplication data", async ({ page }) => {
  await page.goto("/products/atx");
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  expect(ld.find((j) => j["@type"] === "SoftwareApplication")).toMatchObject({ name: "ATX", url: `${SITE}/products/atx` });
});
