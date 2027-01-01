import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { avoidFirefoxAriaReflectionCrash } from "./support/firefox";

test("loads without console errors or hydration warnings", async ({ page }) => {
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
  await page.goto("/auth/?mode=login");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await expect(page.locator("canvas.line-art")).toHaveAttribute("data-ready", "true");
  expect(problems).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`meets WCAG 2.2 AA in the ${theme} theme`, async ({ page, browserName }) => {
    await avoidFirefoxAriaReflectionCrash(page, browserName);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/auth/");
    await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark)/);
    // Check the form with its error messages showing too.
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByLabel("Full name")).toBeFocused();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
}

test("Try now and Log in on the landing page open the right form", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("main").getByRole("link", { name: "Try now" }).first().click();
  await expect(page).toHaveURL(/\/auth\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible();

  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("AI can write code");

  // The header's Log in link shows from tablet width; on phones it's in the menu.
  const login = page.getByRole("banner").getByRole("link", { name: "Log in" });
  if (!(await login.isVisible())) await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Log in" }).first().click();
  await expect(page).toHaveURL(/\/auth\/\?mode=login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
});

test("a student can fill in the sign-up form and is told honestly what happened", async ({
  page,
}) => {
  await page.goto("/auth/");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();

  await page.getByLabel("Full name").fill("Priya Sharma");
  await page.getByLabel("Email").fill("priya@college.edu");
  await page.getByLabel("Date of birth").fill("2004-05-17");
  await expect(page.getByText(/^You're \d+\.$/)).toBeVisible();
  await page.getByLabel("I am a").selectOption("professional");
  await page.getByLabel("Do you work in tech?").selectOption("tech");
  await page.getByLabel("Your role").selectOption("software_developer");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("loops2026");
  await page.getByRole("button", { name: "Show password" }).first().click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByLabel("Confirm password").fill("loops2026");
  await page.getByRole("checkbox", { name: /I agree to the Terms of Use/ }).check();

  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status").filter({ hasText: "nothing was sent" })).toBeVisible();

  await page.getByRole("tab", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\?mode=login$/);
  await expect(page.getByLabel("Email")).toHaveValue("priya@college.edu");
});

test("the story plays the student before and after Witness by itself, and can be paused", async ({
  page,
}) => {
  await page.goto("/auth/");
  const figure = page.getByRole("figure");
  // The story only plays while it is on screen; on phones it sits below the form.
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.getByText("Before Witness.", { exact: true })).toBeVisible();
  await expect(figure.getByText("After Witness.", { exact: true })).toBeVisible({
    timeout: 15_000,
  });

  await page.getByRole("button", { name: "Pause the story" }).click();
  await expect(page.getByRole("img", { name: /before and after Witness/ })).toHaveAttribute(
    "data-paused",
    "true",
  );
  await page.getByRole("button", { name: "Play the story" }).click();
  await expect(figure.getByText("Before Witness.", { exact: true })).toBeVisible({
    timeout: 15_000,
  });
});

test("the story waits to be played when less motion is asked for", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/");
  await expect(page.getByRole("button", { name: "Play the story" })).toBeVisible();
  await expect(
    page.getByRole("figure").getByText("Before Witness.", { exact: true }),
  ).toBeVisible();
});

test("students with a college account log in with their college's details", async ({
  page,
  browserName,
}) => {
  await avoidFirefoxAriaReflectionCrash(page, browserName);
  await page.goto("/auth/");
  await page.getByRole("tab", { name: "College" }).click();
  await expect(page).toHaveURL(/\?mode=institution$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Log in with your college" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /with Google/ })).toHaveCount(0);

  await page.getByLabel("College email").fill("riya@gmail.com");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText(/not a personal one like Gmail/)).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
});

test("Google, Microsoft and GitHub are offered for personal accounts", async ({ page }) => {
  await page.goto("/auth/?mode=login");
  for (const name of ["Google", "Microsoft", "GitHub"]) {
    await expect(page.getByRole("button", { name: `Log in with ${name}` })).toBeVisible();
  }
  await page.getByRole("button", { name: "Log in with Google" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Google sign-in" })).toBeVisible();
});
