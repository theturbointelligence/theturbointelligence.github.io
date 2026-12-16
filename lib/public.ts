// The repository is public and so is everything built from it (docs/designs/presentations/atx-website-plan.md WSD14,
// WSD27): no address of ATX's services or of the company's network, no API key or private key, and no email address on
// a page (the owner, 2026-12-15: questions go through the channel).

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import type { Finding } from "./claims";

const RULES: { name: string; re: RegExp }[] = [
  { name: "a private network address", re: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/ },
  { name: "the company's Gitea host", re: /\b23\.91\.84\.211\b/ },
  { name: "a port of ATX's services", re: /(?:localhost|127\.0\.0\.1|\b[\w-]+):(?:8200|8300|8400)\b/ },
  { name: "a Google API key", re: /AIza[0-9A-Za-z_-]{35}/ },
  { name: "a private key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
];

// Email addresses are refused in what visitors read: pages and content (the channel's handle is not one).
const EMAIL = /mailto:|[\w.+-]+@[\w-]+\.[A-Za-z][\w.]*/;

const TEXT = /\.(html?|css|js|mjs|cjs|json|txt|xml|ya?ml|mdx?|tsx?|webmanifest)$/;
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "test-results", "playwright-report"]);
const SKIP_FILES = new Set(["package-lock.json"]);

export function textFiles(root: string, skip: Set<string> = SKIP_DIRS): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (TEXT.test(name) && !SKIP_FILES.has(name)) out.push(full);
    }
  };
  if (existsSync(root)) walk(root);
  return out;
}

export function scanText(file: string, text: string, opts: { emails: boolean }): Finding[] {
  const findings: Finding[] = [];
  text.split("\n").forEach((ln, i) => {
    for (const r of RULES) if (r.re.test(ln)) findings.push({ file, line: i + 1, message: r.name });
    if (opts.emails && EMAIL.test(ln.replace(/@TheTurboIntelligence/gi, ""))) findings.push({ file, line: i + 1, message: "an email address" });
  });
  return findings;
}

/** Scans the repository's text files and the built site. Emails are looked for in pages and content only. */
export function checkPublic(repo: string, out: string): Finding[] {
  const findings: Finding[] = [];
  const outAbs = path.resolve(out);
  for (const f of textFiles(repo, new Set([...SKIP_DIRS, path.basename(outAbs)]))) {
    const rel = path.relative(repo, f);
    // this file and its test name the patterns they look for
    if (/^lib[\\/]public\.ts$|^tests[\\/]unit[\\/]public\.test\.ts$/.test(rel)) continue;
    const emails = /^(content|app|components)[\\/]/.test(rel) || /\.html?$/.test(rel);
    findings.push(...scanText(rel, readFileSync(f, "utf8"), { emails }));
  }
  for (const f of textFiles(outAbs)) {
    const rel = path.join(path.basename(outAbs), path.relative(outAbs, f));
    findings.push(...scanText(rel, readFileSync(f, "utf8"), { emails: /\.html?$/.test(f) }));
  }
  return findings;
}
