import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { expect, test } from "@playwright/test";

// Articles and case studies (atx-website-plan.md WSP6): each links its video and at least one product and one
// solution page, and those pages link back. With no article the list says so.

const DIR = "content/articles";
const list = existsSync(DIR)
  ? readdirSync(DIR)
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => ({ slug: f.replace(/\.mdx$/, ""), front: matter(readFileSync(path.join(DIR, f), "utf8")).data as { video?: string; products?: string[]; solutions?: string[] } }))
  : [];

test("the list shows every article, or says there is none yet", async ({ page }) => {
  await page.goto("/insights/articles");
  if (!list.length) await expect(page.locator("[data-articles-empty]")).toBeVisible();
  else await expect(page.locator("[data-articles] a")).toHaveCount(list.length);
});

for (const a of list) {
  test(`${a.slug} links its video, products and solutions, and they link back`, async ({ page }) => {
    await page.goto(`/insights/articles/${a.slug}`);
    const links = page.locator("[data-article-links]");
    if (a.front.video) await expect(links.locator(`a[data-link=video][href="/insights/videos/${a.front.video}"]`)).toHaveCount(1);
    expect(a.front.products?.length, "products").toBeGreaterThan(0);
    expect(a.front.solutions?.length, "solutions").toBeGreaterThan(0);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    expect(ld.some((j) => j["@type"] === "Article")).toBe(true);
    const back = [
      ...(a.front.products ?? []).map((p) => `/products/${p}`),
      ...(a.front.solutions ?? []).map((s) => `/solutions/${s}`),
      ...(a.front.video ? [`/insights/videos/${a.front.video}`] : []),
    ];
    for (const p of back) {
      await expect(links.locator(`a[href="${p}"]`), p).toHaveCount(1);
      await page.goto(p);
      await expect(page.locator(`[data-articles] a[href="/insights/articles/${a.slug}"]`), `${p} links back`).toHaveCount(1);
      await page.goto(`/insights/articles/${a.slug}`);
    }
  });
}
