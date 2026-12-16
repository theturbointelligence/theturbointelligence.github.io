import { expect, test } from "@playwright/test";

// The 3D machine on Platform (atx-website-plan.md WSD20): nothing of it loads with the page, it loads on click, turns
// under a drag and sections through its axis.

test("the 3D model loads only on click, then turns and sections", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/platform");
  const viewer = page.locator("[data-machine-viewer]");
  await expect(viewer).toHaveAttribute("data-machine-viewer", "still");
  await expect(viewer.locator("img")).toBeVisible();
  expect(asked.some((u) => u.endsWith(".gltf")), "the model before the click").toBe(false);

  await page.getByRole("button", { name: "Turn it in 3D" }).click();
  await expect(viewer).toHaveAttribute("data-machine-viewer", "ready", { timeout: 30_000 });
  expect(asked.some((u) => u.endsWith("/models/impeller.gltf"))).toBe(true);
  const canvas = viewer.locator("canvas");
  await expect(canvas).toBeVisible();

  const shot = async () => (await canvas.screenshot()).toString("base64");
  await page.waitForTimeout(800);
  const before = await shot();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 200, box.y + box.height / 2 + 40, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  const turned = await shot();
  expect(turned, "a drag turns the machine").not.toEqual(before);

  await page.getByRole("slider", { name: /Section the machine/ }).fill("40");
  await page.waitForTimeout(500);
  expect(await shot(), "the slider sections the machine").not.toEqual(turned);
});
