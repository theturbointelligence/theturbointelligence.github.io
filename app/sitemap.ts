import type { MetadataRoute } from "next";
import { articles, products, solutions } from "@/lib/content";
import { legal as legalPaths, site } from "@/lib/site";
import { episodes } from "@/lib/videos";

export const dynamic = "force-static";

// Every page, at its one canonical address (atx-website-plan.md WSD12); generated at build, so a new product,
// solution or episode is listed without editing this.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/platform",
    "/products",
    ...products().map((p) => `/products/${p.slug}`),
    "/solutions",
    ...solutions().map((p) => `/solutions/${p.slug}`),
    "/insights",
    "/insights/videos",
    ...episodes().map((e) => `/insights/videos/${e.slug}`),
    "/insights/articles",
    ...articles().map((a) => `/insights/articles/${a.slug}`),
    "/about",
    "/contact",
    "/search",
    legalPaths.uploader,
    legalPaths.privacy,
    legalPaths.terms,
  ];
  return paths.map((p) => ({ url: `${site.url}${p === "/" ? "" : p}` }));
}
