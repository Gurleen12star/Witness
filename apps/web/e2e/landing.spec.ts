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

test("the demo lets a student write the missing line, get hints and run it", async ({ page }) => {
  await page.goto("/");
  const line = page.getByLabel("Line 5: type the missing code");
  await line.fill("total = price");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("Line 5 needs a fix.")).toBeVisible();

  await page.getByRole("button", { name: "Get a hint (3 left)" }).click();
  await expect(page.getByText(/Hint 1 of 3/)).toBeVisible();

  await line.fill("total += price;");
  await line.press("Enter");
  await expect(page.getByText("It works.")).toBeVisible();
  await expect(page.getByText("Total: ₹797")).toBeVisible();
});

test("each track has its own exercise, kept in the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Data" }).click();
  await expect(page).toHaveURL(/track=data/);
  await page.getByLabel("Line 4: type the missing code").fill("GROUP BY city");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText(/Delhi\s+412/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
});

test("track tabs work from the keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "No hardware keyboard on phones");
  await page.goto("/");
  await page.getByRole("tab", { name: "Web dev" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "AI/ML" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
});

test("a shared link opens the same track", async ({ page }) => {
  await page.goto("/?track=hft");
  await expect(page.getByText(/without copying the whole book/)).toBeVisible();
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
    await expect(page.getByText("Try it yourself. Pick a track:")).toBeVisible();
    await expect(page.getByText("Questions students ask")).toBeVisible();
  });
});
