import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkMedia, mediaRefs } from "@/lib/media";
import { tree } from "./helpers";

const list = (cleared: boolean) => `
- id: impeller
  file: media/impeller.webp
  source: ATX docs/media/demo
  date: 2026-12-15
  cleared: ${cleared}
  alt: An impeller in ATX's viewer
`;

function run(cleared: boolean, page: string, withFile = true) {
  const root = tree({ "content/media.yaml": list(cleared), "content/pages/a.mdx": page });
  if (withFile) {
    mkdirSync(path.join(root, "public/media"), { recursive: true });
    writeFileSync(path.join(root, "public/media/impeller.webp"), "x");
  }
  return checkMedia(path.join(root, "content"), path.join(root, "public"));
}

describe("the media check (WSD7)", () => {
  it("reads every media attribute in a tag", () => {
    expect(mediaRefs('<MachineViewer model="m" still="s" />').map((r) => r.id)).toEqual(["m", "s"]);
  });

  it("reads a front matter gallery", () => {
    expect(mediaRefs("gallery: [a, b-c]\n").map((r) => r.id)).toEqual(["a", "b-c"]);
  });

  it("passes a cleared, listed picture that is there", () => {
    expect(run(true, '<Figure id="impeller" />\n')).toEqual([]);
  });

  it("fails a picture that isn't cleared", () => {
    expect(run(false, '<Figure id="impeller" />\n')[0].message).toMatch(/not cleared/);
  });

  it("fails a picture that isn't listed", () => {
    expect(run(true, '<Figure id="other" />\n')[0].message).toMatch(/not in media.yaml/);
  });

  it("fails a model in public/models that isn't listed", () => {
    const root = tree({ "content/media.yaml": "[]\n", "public/models/m.gltf": "{}" });
    expect(checkMedia(path.join(root, "content"), path.join(root, "public"))[0].message).toMatch(/public\/models/);
  });

  it("fails a listed picture whose file is missing", () => {
    expect(run(true, "", false)[0].message).toMatch(/not in public/);
  });
});
