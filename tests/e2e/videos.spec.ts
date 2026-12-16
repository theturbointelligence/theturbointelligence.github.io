import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { parse as parseYaml } from "yaml";

// The channel on the site (atx-website-plan.md WSD9, WSD22-WSD25). These run on what the build had: with no public
// video the library says so and the video tests are skipped; with videos, they check the facade, the chapters, the
// pages that list videos and the site with YouTube blocked.

const videos: { youtube_id: string; short: boolean }[] = JSON.parse(readFileSync("content/videos/videos.json", "utf8"));
const live = new Set(videos.map((v) => v.youtube_id));
const epDir = "content/episodes";
const episodes: { slug: string; youtube_id: string; chapters: { t_s: number }[]; facts: string[]; products: string[]; short_id?: string }[] =
  existsSync(epDir)
    ? readdirSync(epDir)
        .filter((d) => existsSync(path.join(epDir, d, "episode.json")))
        .map((d) => JSON.parse(readFileSync(path.join(epDir, d, "episode.json"), "utf8")))
        .filter((e) => live.has(e.youtube_id))
    : [];
const long = videos.filter((v) => !v.short);
const YOUTUBE = /(^|\.)(youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com|google\.com|googleapis\.com|gstatic\.com|doubleclick\.net|googletagmanager\.com|google-analytics\.com)$/;
const host = (u: string) => new URL(u).hostname;

// The embed answered by a page that records what the site's page sends it, so the seek can be checked without YouTube.
const STUB = `<!doctype html><body data-cmds=""><script>
addEventListener("message", (e) => { document.body.dataset.cmds += e.data + "\\n"; });
</script>stub player</body>`;
async function stubPlayer(page: Page) {
  await page.route(/youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ contentType: "text/html", body: STUB }));
}

test("the library lists as many videos as the channel has public", async ({ page }) => {
  await page.goto("/insights/videos");
  if (!long.length) {
    await expect(page.locator("[data-library-empty]")).toBeVisible();
    return;
  }
  await expect(page.locator("[data-video-card]")).toHaveCount(long.length);
  for (const b of await page.locator("[data-category]").all()) {
    const c = await b.getAttribute("data-category");
    await b.click();
    expect(await page.locator("[data-video-card]").count(), `category ${c} offered with no video`).toBeGreaterThan(0);
  }
  await page.locator("[data-category=all]").click();
  await page.locator("[data-library-search]").fill("zzzz no such video");
  await expect(page.locator("[data-video-card]")).toHaveCount(0);
});

test.describe("with videos", () => {
  test.skip(!long.length, "the channel has no public video at build");

  test("nothing is asked of YouTube or Google before a click; a click plays the video in place", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (r) => asked.push(r.url()));
    await stubPlayer(page);
    const target = episodes[0] ? `/insights/videos/${episodes[0].slug}` : "/insights/videos";
    await page.goto(target);
    await page.waitForLoadState("networkidle");
    expect(asked.filter((u) => YOUTUBE.test(host(u))), "requests before the click").toEqual([]);
    const facade = page.locator("[data-video-facade]").first();
    await expect(facade).toHaveAttribute("data-video-facade", "poster");
    await facade.getByRole("button").click();
    await expect(facade).toHaveAttribute("data-video-facade", "playing");
    const src = await facade.locator("iframe").getAttribute("src");
    expect(src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1&enablejsapi=1/);
  });

  test("with YouTube's and Google's hosts blocked every page renders posters and a Watch on YouTube link", async ({ page }) => {
    await page.route((u) => YOUTUBE.test(u.hostname), (r) => r.abort());
    const pages = ["/", "/insights/videos", ...episodes.map((e) => `/insights/videos/${e.slug}`)];
    for (const p of pages) {
      await page.goto(p);
      const facades = page.locator("[data-video-facade]");
      if (p === "/" && !(await facades.count())) continue;
      const img = facades.first().locator("img");
      await img.scrollIntoViewIfNeeded(); // posters below the fold load lazily
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: `${p}'s poster` }).toBeGreaterThan(0);
      await expect(page.locator("[data-watch-on-youtube]").first()).toHaveAttribute("href", /^https:\/\/www\.youtube\.com\/watch\?v=/);
    }
  });
});

for (const e of episodes) {
  test.describe(`the video page ${e.slug}`, () => {
    test("every chapter seeks the player, before and after it plays", async ({ page }) => {
      await stubPlayer(page);
      await page.goto(`/insights/videos/${e.slug}`);
      const facade = page.locator(`[data-video-facade][data-video-id="${e.youtube_id}"]`);
      const chapters = page.locator("[data-chapters] [data-seek]");
      await expect(chapters).toHaveCount(e.chapters.length);
      // before it plays, a chapter starts the player at its time
      const second = e.chapters[1] ?? e.chapters[0];
      await page.locator(`[data-chapters] [data-seek="${second.t_s}"]`).click();
      await expect(facade).toHaveAttribute("data-video-facade", "playing");
      expect(await facade.locator("iframe").getAttribute("src")).toContain(second.t_s ? `&start=${second.t_s}` : "autoplay=1");
      const frame = page.frameLocator(`[data-video-id="${e.youtube_id}"] iframe`);
      await expect(frame.locator("body")).toHaveText(/stub player/);
      // once it plays, each chapter sends seekTo with its time
      for (const c of e.chapters) {
        await page.locator(`[data-chapters] [data-seek="${c.t_s}"]`).click();
        await expect(frame.locator("body")).toHaveAttribute("data-cmds", new RegExp(`"func":"seekTo","args":\\[${c.t_s},true\\]`));
      }
    });

    test("its transcript, its numbers as claims, the platform it was made on, its JSON-LD", async ({ page }) => {
      await page.goto(`/insights/videos/${e.slug}`);
      const cues = readFileSync(path.join(epDir, e.slug, "transcript.vtt"), "utf8").split("-->").length - 1;
      await expect(page.locator("[data-transcript]")).toHaveAttribute("data-transcript", String(cues));
      await expect(page.locator("[data-transcript] li")).toHaveCount(cues);
      await expect(page.locator("[data-facts] [data-claim]")).toHaveCount(e.facts.length);
      await expect(page.locator("[data-made-on] a[href^='/platform#']").first()).toBeVisible();
      await expect(page.locator("[data-subscribe]").first()).toHaveAttribute("href", /sub_confirmation=1/);
      const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
      const video = ld.map((t) => JSON.parse(t)).find((j) => j["@type"] === "VideoObject");
      expect(video.hasPart).toHaveLength(e.chapters.length);
      expect(video.hasPart.map((c: { startOffset: number }) => c.startOffset)).toEqual(e.chapters.map((c) => c.t_s));
      if (e.short_id && live.has(e.short_id)) await expect(page.locator(`[data-short="${e.short_id}"]`)).toBeVisible();
    });

    test("its product pages list it", async ({ page }) => {
      for (const p of e.products) {
        await page.goto(`/products/${p}`);
        await expect(page.locator(`[data-video-strip] [data-video-card="${e.youtube_id}"]`)).toBeVisible();
      }
    });
  });
}

const meta: { youtube_id: string; featured?: boolean; pages?: string[] }[] = existsSync("content/videos/meta.yaml")
  ? (parseYaml(readFileSync("content/videos/meta.yaml", "utf8")) ?? []).filter((m: { youtube_id: string }) => live.has(m.youtube_id))
  : [];

test("a video meta.yaml features shows on Home, and one it ties to a page shows there", async ({ page }) => {
  test.skip(!meta.some((m) => m.featured || m.pages?.length), "meta.yaml features no public video and ties none to a page");
  for (const m of meta) {
    if (m.featured) {
      await page.goto("/");
      await expect(page.locator(`[data-video-strip] [data-video-card="${m.youtube_id}"]`)).toBeVisible();
    }
    for (const p of m.pages ?? []) {
      await page.goto(p);
      await expect(page.locator(`[data-video-strip] [data-video-card="${m.youtube_id}"]`)).toBeVisible();
    }
  }
});
