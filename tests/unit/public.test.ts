import { describe, expect, it } from "vitest";
import { scanText } from "@/lib/public";

const scan = (text: string, emails = true) => scanText("f", text, { emails }).map((f) => f.message);

describe("the public check (WSD14, WSD27)", () => {
  it("refuses private addresses, the Gitea host and ATX's ports", () => {
    expect(scan("http://192.168.1.20/x")).toEqual(["a private network address"]);
    expect(scan("http://23.91.84.211:3000/TurboTides")).toEqual(["the company's Gitea host"]);
    expect(scan("ATX_URL=http://localhost:8200")).toEqual(["a port of ATX's services"]);
  });

  it("refuses keys", () => {
    expect(scan("key=AIza" + "a".repeat(35))).toEqual(["a Google API key"]);
    expect(scan("-----BEGIN RSA PRIVATE KEY-----")).toEqual(["a private key"]);
  });

  it("refuses an email address on a page, but not the channel's handle", () => {
    expect(scan("write to someone@example.com")).toEqual(["an email address"]);
    expect(scan("https://www.youtube.com/@TheTurboIntelligence")).toEqual([]);
  });

  it("leaves ordinary text alone", () => {
    expect(scan("ATX, the AI-native turbo design digital platform, version 0.3.23")).toEqual([]);
  });
});
