import { expect, test } from "@playwright/test";

// What Google's OAuth review reads, ported from the video repository's tests/test_site.py (WSD17, WSD18).
const APP = "The Turbo Intelligence Uploader";
const CHANNEL = "https://www.youtube.com/@TheTurboIntelligence";

const text = async (page: import("@playwright/test").Page) => (await page.locator("body").innerText()).replace(/\s+/g, " ");
const hrefs = (page: import("@playwright/test").Page) => page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));

test("the home page leaves the uploader to its own page (the owner, 2026-12-15)", async ({ page }) => {
  await page.goto("/");
  expect(await page.locator("main #uploader").count()).toBe(0);
  expect(await page.locator("main").innerText()).not.toContain("youtube.force-ssl");
  expect(await page.locator(`footer a[href="/uploader"]`).count()).toBe(1);
});

test("the uploader's page names the app and why it needs each scope", async ({ page }) => {
  await page.goto("/uploader");
  const t = await text(page);
  expect(t).toContain(APP);
  expect(await page.locator("#uploader").count()).toBe(1);
  for (const words of ["private draft", "captions", "thumbnail", "refuses to upload unless it is The Turbo Intelligence", "youtube.upload", "youtube.force-ssl"]) {
    expect(t, words).toContain(words);
  }
  const h = await hrefs(page);
  expect(h).toContain("/privacy.html");
  expect(h).toContain("/terms.html");
  expect(h.some((x) => x.endsWith("?sub_confirmation=1"))).toBe(true);
});

test("the privacy policy says what Google reviews, at privacy.html", async ({ page }) => {
  await page.goto("/privacy.html");
  const t = await text(page);
  for (const words of ["YouTube API Services", "https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl", "only on the owner's own computer", "including the Limited Use requirements", "not sold"]) {
    expect(t, words).toContain(words);
  }
  const h = await hrefs(page);
  for (const link of ["https://developers.google.com/terms/api-services-user-data-policy", "https://myaccount.google.com/permissions", "https://www.youtube.com/t/terms", "https://policies.google.com/privacy", CHANNEL]) {
    expect(h, link).toContain(link);
  }
});

test("the terms name YouTube's terms and the channel, at terms.html", async ({ page }) => {
  await page.goto("/terms.html");
  expect(await text(page)).toContain(APP);
  const h = await hrefs(page);
  expect(h).toContain("https://www.youtube.com/t/terms");
  expect(h).toContain(CHANNEL);
});
