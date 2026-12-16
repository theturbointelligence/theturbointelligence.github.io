import { existsSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { OUT, pages } from "./pages";

// WSP2's acceptance over the built site (atx-website-plan.md WSD5, WSD7, WSD28, WSD30, WSD31).
const ALL = pages();

test("every product page shows three or more cleared pictures of the platform at work (WSD7)", async ({ page }) => {
  for (const slug of ["atx", "optipro", "ffs"]) {
    await page.goto(`/products/${slug}`);
    const n = await page.locator("[data-gallery] img").count();
    expect(n, slug).toBeGreaterThanOrEqual(3);
  }
});

test("the company's name and mission read the same on About, Home, the footer and the JSON-LD (WSD28)", async ({ page }) => {
  const seen: Record<string, { intro: string[]; mission: string[]; ld: { name: string; description: string; slogan: string } }> = {};
  for (const p of ["/", "/about"]) {
    await page.goto(p);
    const intro = await page.locator("[data-intro]").allTextContents();
    const mission = await page.locator("[data-mission]").allTextContents();
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    seen[p] = { intro, mission, ld };
    expect(intro.length, `${p}: the page and the footer`).toBeGreaterThanOrEqual(2);
  }
  const intros = new Set(Object.values(seen).flatMap((s) => [...s.intro, s.ld.description]));
  const missions = new Set(Object.values(seen).flatMap((s) => [...s.mission, s.ld.slogan]));
  expect([...intros]).toHaveLength(1);
  expect([...missions]).toHaveLength(1);
  expect(seen["/"].ld.name).toBe("The Turbo Intelligence");
  expect([...intros][0]).toContain("The Turbo Intelligence");
});

test("every page links to Platform, and Products, Solutions and Insights name the layers they use (WSD30)", async ({ page }) => {
  for (const p of ALL) {
    await page.goto(p);
    expect(await page.locator('a[href="/platform"]').count(), p).toBeGreaterThan(0);
  }
  for (const p of ["/products", "/solutions", "/insights"]) {
    await page.goto(p);
    expect(await page.locator('a[href^="/platform#"]').count(), p).toBeGreaterThan(0);
  }
});

test("TurboTides is the partner on Home, Platform, About and the footer, with no product page (WSD31)", async ({ page }) => {
  for (const p of ["/", "/platform", "/about"]) {
    await page.goto(p);
    await expect(page.locator("main"), p).toContainText("TurboTides");
    await expect(page.locator("footer"), p).toContainText("in collaboration with TurboTides");
  }
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "TurboTides" })).toBeVisible();
  expect(existsSync(path.join(OUT, "products", "turbotides.html"))).toBe(false);
});

test("the Vision shows each step with its state and its claim (WSD28)", async ({ page }) => {
  await page.goto("/platform");
  const steps = page.locator("ol li[data-claim]");
  expect(await steps.count()).toBeGreaterThanOrEqual(5);
  const states = await steps.locator("span:first-child").allTextContents();
  expect(new Set(states)).toEqual(new Set(["Built and checked", "In development", "Planned"]));
  for (const t of await steps.locator("span:last-child").allTextContents()) expect(t.length).toBeGreaterThan(20);
});
