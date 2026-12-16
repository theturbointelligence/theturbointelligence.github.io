import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/** A throwaway content tree: { "pages/x.mdx": "...", "claims.yaml": "..." }. */
export function tree(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), "tti-site-"));
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(root, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text, "utf8");
  }
  return root;
}
