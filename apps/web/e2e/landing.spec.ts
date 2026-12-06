import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

test("loads without console errors or hydration warnings", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(page.locator("canvas.line-art")).toHaveAttribute("data-ready", "true");
  expect(problems).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`meets WCAG 2.2 AA in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark)/);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
}

test("the explorer shows every track and mode, and keeps the choice in the URL", async ({
  page,
}) => {
  await page.goto("/");
  const panel = page.getByRole("tabpanel");
  await expect(panel).toContainText("Web development, prepare");

  await page.getByRole("tab", { name: "HFT" }).click();
  await page.getByRole("tab", { name: "Build" }).click();
  await expect(panel).toContainText("HFT and low-level, build");
  await expect(page).toHaveURL(/track=hft/);
  await expect(page).toHaveURL(/mode=build/);

  await page.reload();
  await expect(page.getByRole("tabpanel")).toContainText("HFT and low-level, build");
});

test("explorer tabs work from the keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "No hardware keyboard on phones");
  await page.goto("/");
  await page.getByRole("tab", { name: "Web dev" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "AI/ML" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "AI/ML" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Data" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Data analyst");
});

test("a shared link opens the same explorer view", async ({ page }) => {
  await page.goto("/?track=system-design&mode=learn");
  await expect(page.getByRole("tabpanel")).toContainText("System design, learn");
});

test("the theme toggle switches and remembers the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all content is readable", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("AI can write code.");
    await expect(page.getByText("Web development, prepare")).toBeVisible();
    await expect(page.getByText("Questions students ask")).toBeVisible();
  });
});
