import { describe, expect, it } from "vitest";
import { docFrom, kindOf, search, snippet, words, type SearchDoc } from "@/lib/search";

const SUFFIXES = [" - ATX - The Turbo Intelligence", " | The Turbo Intelligence"];

describe("the search index (lib/search.ts)", () => {
  it("reads a page's title, description, headings and main text, not its scripts or header", () => {
    const html = `<html><head><title>Surge or choke - ATX - The Turbo Intelligence</title>
      <meta name="description" content="Which limit &amp; why"></head><body><header>Platform Products</header>
      <main id="main"><h1>Surge or <em>choke</em></h1><p>The compressor&#x27;s map at <span class="claim" title="Built and checked in ATX, 2026-12-16">140,000 rpm</span>.</p>
      <script>self.__next_f.push("secret")</script><svg><text>axis</text></svg></main><footer>Privacy</footer></body></html>`;
    const d = docFrom("/insights/articles/surge", html, SUFFIXES);
    expect(d).toEqual({
      path: "/insights/articles/surge",
      title: "Surge or choke",
      kind: "Article",
      description: "Which limit & why",
      headings: "Surge or choke",
      body: "Surge or choke The compressor's map at 140,000 rpm .",
    });
  });

  it("names each kind of page", () => {
    expect(["/products/atx", "/solutions/x", "/insights/videos/y", "/insights/articles/z", "/insights", "/"].map(kindOf)).toEqual(
      ["Product", "Solution", "Video", "Article", "Page", "Page"],
    );
  });
});

describe("searching (lib/search.ts)", () => {
  const doc = (path: string, title: string, body: string, headings = "", description = ""): SearchDoc => ({ path, title, kind: kindOf(path), description, headings, body });
  const index = [
    doc("/products/atx", "ATX", "Design a compressor and its map, then optimise it."),
    doc("/insights/articles/map", "Reading a compressor map", "Speed lines, surge and choke on one map.", "The two limits"),
    doc("/about", "About", "The Turbo Intelligence delivers ATX in collaboration with TurboTides."),
  ];

  it("splits the words, ignoring case, accents and punctuation", () => {
    expect(words("  Compressor MAP, Écoulement! 78 %")).toEqual(["compressor", "map", "ecoulement", "78", "%"]);
  });

  it("finds pages with every word, best first: the title counts most", () => {
    expect(search(index, "compressor map").map((h) => h.doc.path)).toEqual(["/insights/articles/map", "/products/atx"]);
    expect(search(index, "surge").map((h) => h.doc.path)).toEqual(["/insights/articles/map"]);
    expect(search(index, "limits").map((h) => h.doc.path)).toEqual(["/insights/articles/map"]);
    expect(search(index, "compressor turbotides")).toEqual([]);
    expect(search(index, "   ")).toEqual([]);
  });

  it("marks the words in a snippet cut at spaces", () => {
    const body = `${"word ".repeat(40)}the surge line runs along the left of the speed lines ${"tail ".repeat(60)}`;
    const parts = snippet(body, ["surge", "speed"]);
    expect(parts.filter((p) => p.mark).map((p) => p.text)).toEqual(["surge", "speed"]);
    expect(parts[0].text).toBe("... ");
    expect(parts.at(-1)?.text).toBe(" ...");
    expect(parts.map((p) => p.text).join("").length).toBeLessThanOrEqual(210);
  });
});
