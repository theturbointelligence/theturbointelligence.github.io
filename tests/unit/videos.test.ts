import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { parse as parseYaml } from "yaml";
import { describe, expect, it } from "vitest";
import { checkClaims, loadClaims } from "@/lib/claims";
import { factClaims, pickFrames, pickStills, refusal, toVtt, utmLinks } from "@/lib/episode";
import { parseFeed } from "@/lib/feed";
import { chaptersFrom, descriptionBlocks, isoDuration, parseVtt } from "@/lib/videos";
import { importEpisode } from "../../scripts/import-episode";
import { tree } from "./helpers";

const CHANNEL = "UCEvi0Rl51GkbqRN_WAE6hEg";

describe("the channel's feed (WSD9)", () => {
  const xml = readFileSync(path.join(__dirname, "fixtures", "feed.xml"), "utf8");

  it("lists the videos newest first, with titles unescaped and Shorts marked", () => {
    const v = parseFeed(xml);
    expect(v.map((x) => x.youtube_id)).toEqual(["BBBBBBBBBB2", "AAAAAAAAAA1"]);
    expect(v.find((x) => x.youtube_id === "AAAAAAAAAA1")?.title).toContain("&");
    expect(v.map((x) => x.short)).toEqual([true, false]);
  });

  it("refuses what isn't a feed, so the build keeps the committed list", () => {
    expect(() => parseFeed("<html>sorry</html>")).toThrow();
  });
});

describe("chapters and transcripts", () => {
  const description = "Intro line.\n\n0:00 Overview\n0:40 The design challenge\n10:17 Conclusion\n\nhttps://x.y";

  it("reads YouTube's chapter lines, 0:00 first", () => {
    expect(chaptersFrom(description)).toEqual([
      { t_s: 0, title: "Overview" },
      { t_s: 40, title: "The design challenge" },
      { t_s: 617, title: "Conclusion" },
    ]);
    expect(chaptersFrom("0:40 Not from the start")).toEqual([]);
  });

  it("parses SRT and turns it into WebVTT with the same cues", () => {
    const srt = "1\n00:00:07,500 --> 00:00:09,800\nA small turbojet.\n\n2\n00:01:02,000 --> 00:01:04,250\nTwo lines\nof text.\n";
    const cues = parseVtt(srt);
    expect(cues).toEqual([
      { start: 7.5, end: 9.8, text: "A small turbojet." },
      { start: 62, end: 64.25, text: "Two lines of text." },
    ]);
    const vtt = toVtt(srt);
    expect(vtt.startsWith("WEBVTT\n")).toBe(true);
    expect(vtt).toContain("00:01:02.000 --> 00:01:04.250");
    expect(parseVtt(vtt)).toEqual(cues);
  });

  it("keeps the description's prose and lists, not its chapters, hashtags or links", () => {
    const blocks = descriptionBlocks("First.\n\nIt covers:\n- one\n- two\n\n#tag #other\n\n0:00 A\n0:10 B\n\nFollow: https://x.y");
    expect(blocks).toEqual([
      { kind: "p", lines: ["First."] },
      { kind: "ul", lines: ["It covers:", "\u0000one", "\u0000two"] },
    ]);
    expect(isoDuration(696)).toBe("PT11M36S");
  });
});

describe("an episode's import (WSD23)", () => {
  const up = { videoId: "OHxvysZ65-I", privacy: "private", channel: { id: CHANNEL } };

  it("refuses a video that isn't public, naming its privacy", () => {
    expect(refusal(up, CHANNEL)).toMatch(/is private on YouTube/);
    expect(refusal({ ...up, privacy: "unlisted" }, CHANNEL)).toMatch(/unlisted/);
    expect(refusal({ ...up, privacy: "public" }, CHANNEL)).toBeNull();
    expect(refusal({ ...up, privacy: "public", channel: { id: "UCother" } }, CHANNEL)).toMatch(/another channel/);
    // the package says private, the channel's feed lists it: public now
    expect(refusal(up, CHANNEL, new Set(["OHxvysZ65-I"]))).toBeNull();
  });

  it("makes a claim of each shown fact, with its run and trust, and skips facts with nothing to show", () => {
    const c = factClaims("jet", "jet-case", [
      { id: "pr", show: "pressure ratio 3", source: { run: "R1", trust: "settled", version: "v11", date: "2026-12-15T19:48:26Z" } },
      { id: "to_surge", show: "surge margin 47 %", source: { trust: "settled", date: "2026-12-15T19:48:26Z" } },
      { id: "cmap", source: { trust: "partly converged" } },
    ]);
    expect(c.map((x) => x.id)).toEqual(["jet-pr", "jet-to-surge"]);
    expect(c[0]).toMatchObject({ text: "Design point: pressure ratio 3", value: "pressure ratio 3", date: "2026-12-15" });
    expect(c[0].source).toEqual({ kind: "facts", ref: "episodes/jet-case/facts.json#pr (TurboTides run R1, design version v11, trust settled)", state: "built" });
    expect(c[1].text).toBe("Take-off: surge margin 47 %");
    expect(factClaims("jet", "jet-case", [{ id: "to_tit", show: "690 °C", source: {} }])[0].text).toBe("Take-off: turbine inlet temperature 690 °C");
    const tc = factClaims("tc", "tc", [
      { id: "t_comp", show: "67 °C", from: "line:compressor-intercooler.temperature", source: {} },
      { id: "p_amb", show: "101 kPa", from: "line:intake-air.pressure", source: {} },
      { id: "power", show: "4 kW", from: "machine:compressor.power", source: {} },
      { id: "eta_t", show: "efficiency 91 %", from: "machine:turbine.efficiency", source: {} },
      { id: "full_teta", show: "efficiency 91 %", from: "full.t.eta", source: {} },
      { id: "full_wg", show: "60 % bypassed", from: "full.flow:Flow_point_2", source: {} },
    ]);
    expect(tc.map((c) => c.text)).toEqual([
      "Design point: temperature after the compressor 67 °C",
      "Design point: intake air pressure 101 kPa",
      "Design point: compressor power 4 kW",
      "Design point, turbine: efficiency 91 %",
      "Full power, turbine: efficiency 91 %",
      "Full power: wastegate 60 % bypassed",
    ]);
    // the gas turbine's paths: bare at the design point, or under an operating condition
    const gt = factClaims("gt", "gt", [
      { id: "t_comp", show: "450 °C", from: "state:compressor.temperature", source: {} },
      { id: "net", show: "5.1 MW", from: "netShaftPower", source: {} },
      { id: "comp_share", show: "63 % to the compressor", from: "compressorPower", source: {} },
      { id: "amb_hot", show: "45 °C", from: "t45.tamb", source: {} },
      { id: "nc_hot", show: "95 % corrected speed", from: "t45.c.nc", source: {} },
      { id: "p_hot", show: "59 % of rating", from: "t45.netShaftPower", source: {} },
      { id: "choke_iso", show: "choke margin 3 %", from: "iso.c.choke", source: {} },
      { id: "tpr_iso", show: "expansion ratio 15.4", from: "iso.t.pr", source: {} },
      { id: "eta_iso", show: "efficiency 77 %", from: "iso.eta", source: {} },
      { id: "eff_iso", show: "efficiency 37 %", from: "iso.netShaftPower", source: {} },
    ]);
    expect(gt.map((c) => c.text)).toEqual([
      "Design point: temperature after the compressor 450 °C",
      "Design point: net power 5.1 MW",
      "Design point: 63 % to the compressor",
      "The site's ambient range: ambient temperature 45 °C",
      "Ambient 45 °C, compressor: 95 % corrected speed",
      "Ambient 45 °C: net power 59 % of rating",
      "Standard day (ISO), compressor: choke margin 3 %",
      "Standard day (ISO), turbine: expansion ratio 15.4",
      "Standard day (ISO), compressor: efficiency 77 %",
      "Standard day (ISO): efficiency 37 %",
    ]);
  });

  it("picks one mid-beat still a group, at most six", () => {
    const files = ["a-x-20.jpg", "a-x-60.jpg", "a-y-60.jpg", "c-z-60.jpg", "c-z-95.jpg", "dc-p-60.jpg", "m-q-60.jpg"];
    expect(pickStills(files)).toEqual(["a-x-60.jpg", "c-z-60.jpg", "dc-p-60.jpg", "m-q-60.jpg"]);
  });

  it("without stills, takes the render's frames between the overview and the closing", () => {
    const chapters = [{ t_s: 0, title: "Overview" }, { t_s: 28, title: "The design challenge" }, { t_s: 101, title: "The machine" }, { t_s: 581, title: "Conclusion" }];
    const files = ["f-4.jpg", "f-8.jpg", "f-30.jpg", "f-104.jpg", "f-215.jpg", "f-610.jpg", "f-654.jpg", "sheet.jpg"];
    expect(pickFrames(files, chapters)).toEqual([
      { file: "f-30.jpg", t: 30, chapter: "The design challenge" },
      { file: "f-104.jpg", t: 104, chapter: "The machine" },
      { file: "f-215.jpg", t: 215, chapter: "The machine" },
    ]);
  });

  it("tags the page's address for GA4", () => {
    expect(utmLinks("https://s.io", "jet").tagged).toBe("https://s.io/insights/videos/jet?utm_source=youtube&utm_medium=video&utm_campaign=jet");
  });

  const jpg = () => sharp({ create: { width: 64, height: 36, channels: 3, background: "#123456" } }).jpeg().toBuffer();

  async function pkg(privacy: string) {
    const img = await jpg();
    const root = tree({
      "pkg/video/uploaded.json": JSON.stringify({ ...up, privacy, uploaded: "2026-12-15T22:04:59+00:00" }),
      "pkg/video/youtube.json": JSON.stringify({ snippet: { title: "A jet", description: "What it is.\n\n0:00 Overview\n0:40 The machine" } }),
      "pkg/video/render.json": JSON.stringify({ episode: "jet-case", seconds: 696 }),
      "pkg/video/captions.srt": "1\n00:00:00,000 --> 00:00:02,000\nOne.\n\n2\n00:00:40,000 --> 00:00:42,000\nTwo.\n",
      "pkg/short/uploaded.json": JSON.stringify({ videoId: "gUVxVk1E7a0", privacy: "private", channel: { id: CHANNEL } }),
      "facts.json": JSON.stringify([{ id: "pr", show: "pressure ratio 3", source: { run: "R1", trust: "settled", date: "2026-12-15T00:00:00Z" } }]),
      "content/claims.yaml": "[]\n",
    });
    const { writeFileSync, mkdirSync } = await import("node:fs");
    for (const f of ["thumbnail.jpg", "poster.jpg", "stills/a-one-60.jpg", "stills/c-two-60.jpg", "stills/c-two-20.jpg"]) {
      mkdirSync(path.dirname(path.join(root, "pkg/video", f)), { recursive: true });
      writeFileSync(path.join(root, "pkg/video", f), img);
    }
    const argv = [path.join(root, "pkg"), "--facts", path.join(root, "facts.json"), "--out", path.join(root, "content"), "--public", path.join(root, "public")];
    return { root, argv };
  }

  it("on a private package writes nothing and says why", async () => {
    const { root, argv } = await pkg("private");
    await expect(importEpisode(argv)).rejects.toThrow(/not imported: the video OHxvysZ65-I is private on YouTube/);
    expect(existsSync(path.join(root, "content", "episodes"))).toBe(false);
  });

  it("on a public package writes the page's content, and its numbers join the claims register", async () => {
    const { root, argv } = await pkg("public");
    const out = await importEpisode(argv);
    expect(out).toBe(path.join(root, "content", "episodes", "jet-case"));
    const ep = JSON.parse(readFileSync(path.join(out, "episode.json"), "utf8"));
    expect(ep).toMatchObject({ slug: "jet-case", youtube_id: "OHxvysZ65-I", duration_s: 696, facts: ["jet-case-pr"], layers: ["simulation", "design"] });
    expect(ep.chapters).toEqual([{ t_s: 0, title: "Overview" }, { t_s: 40, title: "The machine" }]);
    expect(ep.short_id).toBeUndefined(); // the Short is private, so the page doesn't name it
    expect(ep.stills.map((s: { file: string }) => s.file)).toEqual(["episodes/jet-case/a-one.webp", "episodes/jet-case/c-two.webp"]);
    expect(parseVtt(readFileSync(path.join(out, "transcript.vtt"), "utf8"))).toHaveLength(2);
    for (const f of ["thumbnail.webp", "poster.webp", "a-one.webp"]) expect(existsSync(path.join(root, "public/episodes/jet-case", f))).toBe(true);
    expect(readFileSync(path.join(out, "youtube-links.txt"), "utf8")).toContain("utm_campaign=jet-case");
    expect(parseYaml(readFileSync(path.join(out, "claims.yaml"), "utf8"))[0].id).toBe("jet-case-pr");
    const claims = loadClaims(path.join(root, "content", "claims.yaml"));
    expect(claims.get("jet-case-pr")?.source.state).toBe("built");
    expect(checkClaims(path.join(root, "content"))).toEqual([]); // the register itself is not prose with figures
  });

  it("names the public Short from --short, when it is one of the package's earlier uploads", async () => {
    const { root, argv } = await pkg("public");
    const { writeFileSync, mkdirSync } = await import("node:fs");
    mkdirSync(path.join(root, "pkg/short-20261216"), { recursive: true });
    writeFileSync(path.join(root, "pkg/short-20261216/uploaded.json"), JSON.stringify({ videoId: "Fhm_ZsYcndU", privacy: "public", channel: { id: CHANNEL } }));
    writeFileSync(path.join(root, "pkg/short-20261216/poster.jpg"), await jpg());
    const out = await importEpisode([...argv, "--short", path.join(root, "pkg/short-20261216")]);
    const ep = JSON.parse(readFileSync(path.join(out, "episode.json"), "utf8"));
    expect(ep.short_id).toBe("Fhm_ZsYcndU");
    expect(ep.short_poster).toBe("episodes/jet-case/short.webp");
  });
});
