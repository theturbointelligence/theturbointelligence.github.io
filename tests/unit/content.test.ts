import { describe, expect, it } from "vitest";
import { layers, page, products, solutions } from "@/lib/content";

describe("content loaders", () => {
  it("load every page the routes read", () => {
    for (const n of ["home", "platform", "products", "solutions", "insights", "videos", "articles", "about", "contact"]) {
      expect(page(n).front.title.length).toBeGreaterThan(0);
    }
  });

  it("load the products and solutions in order", () => {
    expect(products().map((p) => p.slug)).toEqual(["atx", "optipro", "ffs"]);
    expect(solutions()).toHaveLength(5);
  });

  it("load the platform's four layers (WSD30)", () => {
    expect(layers().map((l) => l.id)).toEqual(["simulation", "design", "intelligence", "agentic"]);
  });
});
