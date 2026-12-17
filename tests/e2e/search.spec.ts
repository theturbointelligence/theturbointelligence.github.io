import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { OUT, pages } from "./pages";

// Site search (the owner, 2026-12-16; lib/search.ts): the index lists every page but the search page, the header's
// box searches from any page, the results link to the pages, and a word from a video's transcript finds the video.

test("the index lists every page but the search page", () => {
  const index = JSON.parse(readFileSync(path.join(OUT, "search-index.json"), "utf8")) as { path: string }[];
  const expected = pages().filter((p) => p !== "/search").map((p) => (["/privacy", "/terms"].includes(p) ? `${p}.html` : p));
  expect(index.map((d) => d.path).sort()).toEqual(expected.sort());
});

test("the header's box searches from any page, and a result opens its page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/about");
  await page.locator("[data-site-search] input").fill("compressor map");
  await page.locator("[data-site-search] input").press("Enter");
  await expect(page).toHaveURL(/\/search\?q=compressor\+map$/);
  await expect(page.locator("[data-search-input]")).toHaveValue("compressor map");
  const first = page.locator("[data-search-result]").first();
  await expect(first).toHaveAttribute("data-search-result", "/insights/articles/reading-a-compressor-map");
  await expect(first.locator("mark").first()).toBeVisible();
  await first.locator("a").click();
  await expect(page).toHaveURL(/\/insights\/articles\/reading-a-compressor-map$/);
});

test("results follow each keystroke, a transcript's word finds its video, and nothing found says so", async ({ page }) => {
  await page.goto("/search");
  await expect(page.locator("[data-search-input]")).toBeFocused();
  await expect(page.locator("[data-search-status]")).toContainText("Type a word");
  await page.locator("[data-search-input]").fill("wastegate");
  await expect(page.locator('[data-search-result="/insights/videos/turbocharger-matching"]')).toBeVisible();
  await page.locator("[data-search-input]").fill("zzqx");
  await expect(page.locator("[data-search-status]")).toHaveText('Nothing found for "zzqx".');
  await expect(page.locator("[data-search-result]")).toHaveCount(0);
});

test("on a phone the menu's box searches; between phone and desktop the magnifier opens the search page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(page.locator("[data-site-search]")).toBeHidden();
  await expect(page.locator("header [data-search-link]:visible")).toHaveCount(0);
  await page.locator("header summary").click();
  await page.locator("[data-menu-search] input").fill("surge");
  await page.locator("[data-menu-search] input").press("Enter");
  await expect(page).toHaveURL(/\/search\?q=surge$/);
  await expect(page.locator("[data-search-result]").first()).toBeVisible();
  for (const width of [640, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator("header [data-search-link]:visible").click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.locator("[data-search-input]")).toBeFocused();
  }
});
