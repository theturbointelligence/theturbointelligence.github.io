import { expect, test } from "@playwright/test";

// GA4 only after consent (atx-website-plan.md WSD11). Skipped when the build has no GA4 id: then there is no banner
// and no Google request at all, which the first test checks.

const GOOGLE = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/;

test("no analytics request before consent", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(asked.filter((u) => GOOGLE.test(u))).toEqual([]);
});

test("after consent, GA4 loads and counts a page view, a video play and a click to YouTube", async ({ page }) => {
  await page.goto("/");
  test.skip(!(await page.locator("[data-consent-settings]").count()), "this build has no GA4 id");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.route(GOOGLE, (r) => r.fulfill({ status: 204, body: "" })); // nothing reaches Google from a test
  await page.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: "stub" }));
  await expect(page.locator("[data-consent]")).toBeVisible();
  expect(asked.filter((u) => GOOGLE.test(u))).toEqual([]);
  await page.locator("[data-consent-accept]").click();
  await expect.poll(() => asked.some((u) => /googletagmanager\.com\/gtag\/js\?id=/.test(u))).toBe(true);
  await expect(page.locator("[data-consent]")).toHaveCount(0);
  const layer = () => page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)));
  expect(await layer()).toEqual(expect.arrayContaining([["config", expect.any(String), expect.anything()]]));
  const poster = page.locator("[data-video-facade] button").first();
  if (await poster.count()) {
    await poster.click();
    await expect.poll(async () => (await layer()).some((a) => a[0] === "event" && a[1] === "video_play")).toBe(true);
  }
  await page.evaluate(() => document.querySelectorAll('a[href*="youtube.com"]').forEach((a) => a.addEventListener("click", (e) => e.preventDefault())));
  await page.locator('footer a[href*="youtube.com"]').first().click();
  await expect.poll(async () => (await layer()).some((a) => a[0] === "event" && a[1] === "youtube_click")).toBe(true);
  // the choice is kept, and the footer reopens it
  await page.reload();
  await expect(page.locator("[data-consent]")).toHaveCount(0);
  await page.locator("[data-consent-settings]").click();
  await expect(page.locator("[data-consent]")).toBeVisible();
});

test("declining keeps Google out", async ({ page }) => {
  await page.goto("/");
  test.skip(!(await page.locator("[data-consent-settings]").count()), "this build has no GA4 id");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.locator("[data-consent-decline]").click();
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(asked.filter((u) => GOOGLE.test(u))).toEqual([]);
});
