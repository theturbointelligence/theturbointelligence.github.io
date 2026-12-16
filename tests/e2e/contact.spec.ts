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

// With a Formspree form in the build (the owner, 2026-12-15): the request goes to Formspree, which mails it; a stand-in
// answers here, so no test request reaches the company's inbox.
async function fill(page: import("@playwright/test").Page) {
  const form = page.locator("[data-contact-form]");
  await form.locator("[name=name]").fill("A. Engineer");
  await form.locator("[name=organisation]").fill("A company");
  await form.locator("[name=email]").fill("someone@example.org");
  await form.locator("[name=interest]").selectOption("optipro");
  await form.locator("[name=message]").fill("A two-stage compressor");
  return form;
}

test("a valid request goes to the Formspree form with every field, and the visitor is thanked", async ({ page }) => {
  await page.goto("/contact?utm_source=youtube");
  test.skip((await page.locator("[data-contact-form]").getAttribute("data-form-route")) !== "formspree", "this build has no Formspree form");
  const sent: Record<string, string>[] = [];
  await page.route(/formspree\.io\/f\//, async (r) => {
    sent.push(r.request().postDataJSON());
    await r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, next: "/thanks" }) });
  });
  const form = await fill(page);
  await form.getByRole("button", { name: "Request a demo" }).click();
  await expect(page.locator("[data-form-state=sent]")).toContainText("Your request has reached us");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    name: "A. Engineer",
    organisation: "A company",
    email: "someone@example.org",
    interest: "optipro",
    message: "A two-stage compressor",
    page: "/contact?utm_source=youtube",
    _replyto: "someone@example.org",
    _subject: "Demo request: A. Engineer (A company)",
    _gotcha: "",
  });
});

test("when Formspree refuses the request, the visitor is told it wasn't sent", async ({ page }) => {
  await page.goto("/contact");
  test.skip((await page.locator("[data-contact-form]").getAttribute("data-form-route")) !== "formspree", "this build has no Formspree form");
  await page.route(/formspree\.io\/f\//, (r) =>
    r.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ errors: [{ field: "email", message: "should be an email" }] }) }),
  );
  const form = await fill(page);
  await form.getByRole("button", { name: "Request a demo" }).click();
  await expect(form.getByRole("alert")).toContainText("The request could not be sent");
  await expect(form).toHaveAttribute("data-form-state", "failed");
});
