import { expect, test } from "@playwright/test";

// The demo request (atx-website-plan.md WSD10): checked in the page, each missing field named; with no Firebase
// project in the build it says it isn't connected and sends nothing.

test("a missing field is refused with the field named, and nothing is sent", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/contact");
  const form = page.locator("[data-contact-form]");
  await form.getByRole("button", { name: "Request a demo" }).click();
  for (const [k, words] of [["name", "Your name is required"], ["organisation", "Organisation is required"], ["email", "Work email is required"], ["interest", "Interested in is required"]]) {
    await expect(form.locator(`[data-error="${k}"]`)).toHaveText(words);
    await expect(form.locator(`[name="${k}"]`)).toHaveAttribute("aria-invalid", "true");
  }
  await expect(form.locator("[data-error=message]")).toHaveCount(0);
  await form.locator("[name=name]").fill("A. Engineer");
  await form.locator("[name=organisation]").fill("A company");
  await form.locator("[name=email]").fill("not-an-address");
  await form.locator("[name=interest]").selectOption("atx");
  await form.getByRole("button", { name: "Request a demo" }).click();
  await expect(form.locator("[data-error=email]")).toHaveText("Work email is not an email address");
  await expect(form.locator("[data-error=name]")).toHaveCount(0);
  expect(asked.filter((u) => /firestore|firebase|googleapis|recaptcha/.test(u))).toEqual([]);
});

test("with no Firebase project in the build, a valid request says the form isn't connected", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator("[data-contact-form]");
  test.skip((await form.getAttribute("data-form-state")) !== "offline", "this build has a Firebase project");
  await form.locator("[name=name]").fill("A. Engineer");
  await form.locator("[name=organisation]").fill("A company");
  await form.locator("[name=email]").fill("someone@example.org");
  await form.locator("[name=interest]").selectOption("ffs");
  await form.getByRole("button", { name: "Request a demo" }).click();
  await expect(form.getByRole("status")).toContainText("The form is not connected yet");
});
