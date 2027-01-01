import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { avoidFirefoxAriaReflectionCrash } from "./support/firefox";

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      (message.type() === "warning" &&
        !message.text().startsWith("Service Worker registration blocked"))
    )
      problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

const audit = (page: Page) =>
  new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

test.describe("the continue page", () => {
  test("hydrates without warnings and shows the step from the link", async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto("/auth/continue/?step=forgot");
    await expect(
      page.getByRole("heading", { level: 1, name: "Forgot your password?" }),
    ).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("takes a link's token out of the address bar straight away", async ({ page }) => {
    await page.goto(`/auth/continue/?step=reset#token=${"A".repeat(43)}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Choose a new password" }),
    ).toBeVisible();
    expect(new URL(page.url()).hash).toBe("");
    expect(new URL(page.url()).search).toBe("?step=reset");
  });

  test("prerenders a neutral wait, never another step's form", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/auth/continue/?step=verify");
    await expect(page.getByRole("status")).toContainText("One moment");
    await expect(page.getByRole("textbox")).toHaveCount(0);
    // Playwright stops scripts but its parser still treats <noscript> as scripted, so check the
    // markup: a browser with JavaScript off shows this.
    expect(await page.content()).toContain("<noscript><p");
    expect(await page.content()).toContain("Turn on JavaScript in your browser to continue.");
    await context.close();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`meets WCAG 2.2 AA in the ${theme} theme, with errors showing`, async ({
      page,
      browserName,
    }) => {
      await avoidFirefoxAriaReflectionCrash(page, browserName);
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto("/auth/continue/?step=reset");
      // Without a token the link has expired; check the forgot form with an error instead.
      await page.goto("/auth/continue/?step=forgot");
      await page.getByRole("button", { name: "Send the link" }).click();
      await expect(page.getByLabel("Email")).toBeFocused();
      expect((await audit(page)).violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});

test.describe("the legal page", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`meets WCAG 2.2 AA in the ${theme} theme`, async ({ page, browserName }) => {
      await avoidFirefoxAriaReflectionCrash(page, browserName);
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto("/legal/");
      await expect(
        page.getByRole("heading", { level: 1, name: "Terms and privacy" }),
      ).toBeVisible();
      expect((await audit(page)).violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }

  test("opens at the document a link names", async ({ page }) => {
    const problems = collectProblems(page);
    await page.goto("/legal/#privacy");
    await expect(page.getByRole("heading", { level: 2, name: "Privacy Notice" })).toBeInViewport();
    expect(problems).toEqual([]);
  });

  test("is linked from the sign-up form, in a new tab", async ({ page, context }) => {
    await page.goto("/auth/");
    const [legal] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: "Privacy Notice" }).click(),
    ]);
    await expect(legal.getByRole("heading", { level: 2, name: "Privacy Notice" })).toBeVisible();
    // The sign-up form is still there with whatever the student typed.
    await expect(
      page.getByRole("heading", { level: 1, name: "Create your account" }),
    ).toBeVisible();
  });
});
