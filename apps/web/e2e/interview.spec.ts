import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The interview lists on the Learn tab: three cards, a page for each list with filters by course
 * and company, source links that open elsewhere, and problems that open in the workspace.
 */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // Frames that run code have no storage.
    }
  });
});

test("Roadmaps show the three interview journeys and each opens with fifty problems", async ({
  page,
}) => {
  const problems = collectProblems(page);
  // The page scrolls smoothly; jumping keeps the click from landing mid-scroll on a long page.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dashboard/?tab=roadmaps");
  await expect(page.getByRole("heading", { level: 2, name: "Interview journeys" })).toBeVisible();
  for (const title of [
    "Product companies: top 50",
    "Service companies: top 50",
    "Campus placement: top 50",
  ])
    await expect(page.getByRole("button", { name: new RegExp(title) })).toBeVisible();

  await page.getByRole("button", { name: /Service companies: top 50/ }).click();
  await expect(page).toHaveURL(/interview=service/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Service companies: top 50" }),
  ).toBeVisible();
  await expect(page.getByText("Showing 50 of 50")).toBeVisible();
  await page.getByRole("button", { name: "All roadmaps" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Roadmaps" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("the filters narrow the list, name their source, and clear again", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/?tab=learn&interview=product");
  await expect(page.getByText("Showing 50 of 50")).toBeVisible();

  const company = page.getByRole("group", { name: "Company" });
  await company.getByRole("button", { name: /^Flipkart/ }).click();
  await expect(page.getByText(/Showing \d+ of 50/)).not.toHaveText("Showing 50 of 50");
  const source = page.getByRole("link", { name: /Flipkart.*source/ }).first();
  await expect(source).toHaveAttribute("target", "_blank");
  await expect(source).toHaveAttribute("href", /^https:\/\//);
  await expect(source).toHaveAttribute("rel", /noopener/);

  const course = page.getByRole("group", { name: "Course" });
  await course.getByRole("button", { name: /^PostgreSQL/ }).click();
  await expect(page.getByText("Nothing matches both filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear the filters" }).click();
  await expect(page.getByText("Showing 50 of 50")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a problem opens in the workspace, and an unknown list says so", async ({ page }) => {
  await page.goto("/dashboard/?tab=learn&interview=placement");
  const first = page.getByRole("table").getByRole("link").first();
  await first.click();
  await expect(page).toHaveURL(/task=p-/);

  await page.goto("/dashboard/?tab=learn&interview=nonsense");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("isn't here");
});

for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 390, 1280]) {
    test(`the lists pass accessibility in ${theme} at ${width}px without spilling sideways`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      for (const url of ["/dashboard/?tab=learn", "/dashboard/?tab=learn&interview=product"]) {
        await page.goto(url);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          results.violations.map(
            (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
          ),
          url,
        ).toEqual([]);
        const spill = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            (window.visualViewport?.width ?? window.innerWidth),
        );
        expect(spill, url).toBeLessThanOrEqual(0);
      }
    });
  }
}
