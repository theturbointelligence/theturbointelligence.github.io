import { defineConfig } from "@playwright/test";

// The built site in out/, served as GitHub Pages would serve it (scripts/serve-out.ts). Chrome as installed
// (locally and on GitHub's runners), so no browser download is needed.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:8731", channel: "chrome" },
  webServer: { command: "npx tsx scripts/serve-out.ts 8731", url: "http://localhost:8731", reuseExistingServer: false },
});
