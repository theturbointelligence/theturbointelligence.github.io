import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadClaims } from "@/lib/claims";
import { collection, pageSchema, productSchema, solutionSchema } from "@/lib/content";

// Each page names the decks and plans its words come from, and each claim its source (WSD21, WSD4). Both must exist
// in ATX's repository. That repository is private, so the test runs where ATX_REPO points at a checkout of it and is
// skipped elsewhere (GitHub's runners).
const repo = process.env.ATX_REPO;
const FILE = /(?:^|[\s;(])((?:[\w.-]+\/)*[\w.-]+\.(?:md|py|pptx|yaml))\b/g;

describe.skipIf(!repo)("the sources named exist in ATX's repository (WSD4, WSD21)", () => {
  it("every page's sources", () => {
    const docs = [
      ...collection("pages", pageSchema),
      ...collection("products", productSchema),
      ...collection("solutions", solutionSchema),
    ];
    const missing = docs.flatMap((d) => d.front.sources.filter((s) => !existsSync(path.join(repo!, s))).map((s) => `${d.slug}: ${s}`));
    expect(missing).toEqual([]);
  });

  it("every claim's files", () => {
    const missing: string[] = [];
    for (const c of loadClaims().values()) {
      for (const m of c.source.ref.matchAll(FILE)) if (!existsSync(path.join(repo!, m[1]))) missing.push(`${c.id}: ${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
});
