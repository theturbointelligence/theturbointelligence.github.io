import { expect, test } from "@playwright/test";

// With no WebGL the 3D machine keeps its still and says why (WSD20; atx-website-plan.md §6 Errors).
test.use({ launchOptions: { args: ["--disable-webgl", "--disable-3d-apis"] } });

test("with WebGL off the still stays, and says why", async ({ page }) => {
  await page.goto("/platform");
  await page.getByRole("button", { name: "Turn it in 3D" }).click();
  const viewer = page.locator("[data-machine-viewer]");
  await expect(viewer).toHaveAttribute("data-machine-viewer", "no-webgl");
  await expect(viewer.locator("img")).toBeVisible();
  await expect(viewer.getByRole("status")).toContainText("no WebGL");
  await expect(viewer.locator("canvas")).toHaveCount(0);
});
