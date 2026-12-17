import { expect, test } from "@playwright/test";
import { fileFor, pages } from "./pages";

const WIDTHS = [1440, 1024, 768, 375];
const ALL = pages();

test("the seven primary pages and the uploader's pages are built (WSD16, WSD17)", () => {
  for (const p of ["/", "/platform", "/products", "/solutions", "/insights", "/about", "/contact", "/privacy", "/terms", "/uploader"]) {
    expect(ALL, p).toContain(p);
  }
});

for (const width of WIDTHS) {
  test(`every page fits ${width} px with no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const p of ALL) {
      await page.goto(p);
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scroll, `${p} at ${width} px`).toBeLessThanOrEqual(client + 1);
    }
  });
}

test("the header keeps the company's name and every control on one line, at every width", async ({ page }) => {
  for (const width of [...WIDTHS, 1023, 640]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const lines = await page.$$eval("header a, header summary, header input", (els) =>
      els.filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => {
        const r = e.getBoundingClientRect();
        const line = parseFloat(getComputedStyle(e).lineHeight) || r.height;
        return { what: e.textContent?.trim() || e.getAttribute("aria-label") || e.tagName, wraps: r.height > line * 1.5 + 20 };
      }));
    expect(lines.filter((l) => l.wraps), `${width} px`).toEqual([]);
    const name = await page.locator('header a[href="/"] span').boundingBox();
    const line = await page.locator('header a[href="/"] span').evaluate((e) => parseFloat(getComputedStyle(e).lineHeight));
    expect(name!.height, `the name at ${width} px`).toBeLessThan(line * 1.5);
  }
});

test("every internal link resolves, anchors included", async ({ page }) => {
  for (const p of ALL) {
    await page.goto(p);
    const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      const target = href.startsWith("#") ? p + href : href;
      expect(fileFor(target), `${p}: ${href}`).not.toBeNull();
      const anchor = target.split("#")[1];
      if (anchor) {
        const page2 = await page.context().newPage();
        await page2.goto(target.split("#")[0] || "/");
        expect(await page2.locator(`[id="${anchor}"]`).count(), `${p}: ${href} has no #${anchor}`).toBeGreaterThan(0);
        await page2.close();
      }
    }
  }
});

test("no page shows an email address", async ({ page }) => {
  for (const p of ALL) {
    await page.goto(p);
    const text = (await page.locator("body").innerText()).replace(/@TheTurboIntelligence/gi, "");
    expect(text, p).not.toMatch(/[\w.+-]+@[\w-]+\.[A-Za-z][\w.]*/);
    expect(await page.locator('a[href^="mailto:"]').count(), p).toBe(0);
  }
});

test("no page asks the server for something it doesn't have (prefetches, icon)", async ({ page }) => {
  test.setTimeout(120_000);
  const missing: string[] = [];
  page.on("response", (r) => {
    if (r.url().startsWith("http://localhost:8731") && r.status() >= 400) missing.push(`${r.status()} ${r.url()}`);
  });
  for (const p of ALL) {
    await page.goto(p);
    // links prefetch their segments as they come into view: scroll to the end, then let the requests settle
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForLoadState("networkidle");
  }
  expect(missing).toEqual([]);
});
