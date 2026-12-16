import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkClaims, findFigures } from "@/lib/claims";
import { tree } from "./helpers";

const claims = `
- id: tools
  text: The MCP tools an agent outside ATX can call
  value: 90 MCP tools
  source: { kind: readme, ref: "ATX README.md, AI's role", state: built }
  date: 2026-12-15
- id: understanding-mode
  text: An understanding mode for imported CAD
  source: { kind: plan, ref: understanding-mode-plan.md, state: planned }
  date: 2026-12-15
`;

const run = (files: Record<string, string>) => {
  const root = tree({ "claims.yaml": claims, ...files });
  return checkClaims(root, path.join(root, "claims.yaml"));
};

describe("figures", () => {
  it("finds a number standing on its own, and a percentage", () => {
    expect(findFigures("The wheel has 20 blades and reaches 4.7 at 87 % efficiency.").map((f) => f.figure)).toEqual(["20", "4.7", "87 %"]);
  });

  it("leaves names with digits, list markers, code, links and tags alone", () => {
    const text = "1. A 3D view of sCO2 and N2 cycles, T-3100, `x = 5`, [link](/a/2), <Figure id=\"a-1\" />";
    expect(findFigures(text)).toEqual([]);
  });

  it("leaves a claim's own number alone", () => {
    expect(findFigures('An agent can call <Claim id="tools" />.')).toEqual([]);
  });
});

describe("the claims check (WSD4)", () => {
  it("passes content whose figures are all claims", () => {
    expect(run({ "pages/a.mdx": '---\ntitle: A\n---\n\nAn agent can call <Claim id="tools" />.\n' })).toEqual([]);
  });

  it("fails a figure written outside a claim, naming the file and line", () => {
    const f = run({ "pages/a.mdx": "---\ntitle: A\n---\n\nThe wheel has 20 blades.\n" });
    expect(f).toHaveLength(1);
    expect(f[0].message).toMatch(/figure "20"/);
    expect(f[0].line).toBe(5);
  });

  it("fails a figure in front matter", () => {
    expect(run({ "pages/a.mdx": "---\ntitle: A\ndescription: Solves in 10 s\n---\n" })[0].message).toMatch(/front matter/);
  });

  it("fails a claim that isn't in claims.yaml", () => {
    expect(run({ "pages/a.mdx": '<Claim id="nope" />\n' })[0].message).toMatch(/not in claims.yaml/);
  });

  it("fails a planned claim outside a vision, and passes it inside one (WSD28)", () => {
    expect(run({ "pages/a.mdx": '<Claim id="understanding-mode" />\n' })[0].message).toMatch(/planned, not built/);
    expect(run({ "pages/a.mdx": '<Vision>\n<Step claim="understanding-mode" />\n</Vision>\n' })).toEqual([]);
  });

  it("fails a claim without a source", () => {
    const root = tree({ "claims.yaml": "- id: x\n  text: X\n  date: 2026-12-15\n" });
    expect(checkClaims(root, path.join(root, "claims.yaml"))[0].message).toMatch(/source/);
  });
});
