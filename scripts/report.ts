import type { Finding } from "../lib/claims";

/** Prints the findings and fails the run when there are any. */
export function report(what: string, findings: Finding[]): void {
  if (findings.length === 0) {
    console.log(`${what}: ok`);
    return;
  }
  for (const f of findings) console.error(`${f.file}${f.line ? `:${f.line}` : ""}: ${f.message}`);
  console.error(`${what}: ${findings.length} finding${findings.length === 1 ? "" : "s"}`);
  process.exit(1);
}
