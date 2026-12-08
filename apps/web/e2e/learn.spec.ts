import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The workspace in the preview build (no API: content from the bundle, progress in this browser).
 * A student reads a lesson, answers its checks, finishes it and moves on; finds their way with the
 * course map by keyboard; and the whole thing passes WCAG 2.2 AA in both themes.
 */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

async function expectAccessible(page: Page, where: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
}

const skipTour = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));

test("a new student gets the tour, and it doesn't come back once skipped", async ({ page }) => {
  await page.goto("/learn/");
  const tour = page.getByRole("dialog", { name: "Your course map" });
  await expect(tour).toBeVisible();
  await page.getByRole("button", { name: "Skip the tour" }).click();
  await expect(tour).toBeHidden();
  await page.reload();
  await expect(page.locator("#lesson-title")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`a student reads a lesson, answers its checks and moves on (${colorScheme})`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await skipTour(page);
    const problems = collectProblems(page);
    await page.goto("/learn/");
    const title = page.locator("#lesson-title");
    await expect(title).toHaveText("What a web page is made of");
    await expectAccessible(page, "lesson");

    const finish = page.getByRole("button", { name: "Finish lesson" });
    await expect(finish).toBeDisabled();
    const check = page.getByRole("group", { name: "Check your understanding" }).first();
    await check.scrollIntoViewIfNeeded();
    // A wrong answer explains nothing away; the right one says why.
    await check.getByText("Hi", { exact: true }).click();
    await expect(check.getByText("Not quite.")).toBeVisible();
    await check.getByText("</p>", { exact: true }).click();
    await expect(check.getByText("Right.")).toBeVisible();
    await expect(page.getByText("Answer the quick check to finish.")).toBeVisible();
    const second = page.getByRole("group", { name: "Check your understanding" }).nth(1);
    await second.getByText("Welcome, as a big heading").click();
    await finish.click();
    await expect(page.getByText("Lesson done.")).toBeVisible();
    await page.getByRole("button", { name: /^Next:/ }).click();
    await expect(title).toHaveText("The boilerplate every page starts with");
    await expect(page).toHaveURL(/\?lesson=html-1-2$/);
    await expectAccessible(page, "second lesson");

    // Progress stays in this browser.
    await page.reload();
    await page.getByRole("button", { name: "Open the course map" }).click();
    await expect(
      page
        .getByRole("dialog", { name: "Your courses" })
        .getByRole("button", { name: /What a web page is made of.*\(done\)/ }),
    ).toBeVisible();
    await expectAccessible(page, "course map");
    expect(problems).toEqual([]);
  });
}

test("the course map works by keyboard and closes with Escape", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "Keyboard use on desktops and tablets");
  await skipTour(page);
  await page.goto("/learn/?lesson=html-1-1");
  await expect(page.locator("#lesson-title")).toBeVisible();
  const menu = page.getByRole("button", { name: "Open the course map" });
  await menu.focus();
  await page.keyboard.press("Enter");
  const map = page.getByRole("dialog", { name: "Your courses" });
  await expect(map).toBeVisible();
  await expect(map.getByRole("button", { name: "What a web page is made of" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  await menu.click();
  await map.getByRole("button", { name: /Headings make an outline/ }).click();
  await expect(map).toBeHidden();
  await expect(page.locator("#lesson-title")).toHaveText("Headings make an outline");
  await expect(page.locator("#lesson-title")).toBeFocused();
});

test("tasks stay closed until their module's lessons are done", async ({ page }) => {
  await skipTour(page);
  await page.goto("/learn/?task=html-1-easy");
  await expect(page.locator("#task-title")).toBeVisible();
  await expect(page.getByText("Finish this module's lessons to open its tasks.")).toBeVisible();
});

test("an unknown lesson says so and offers to try again", async ({ page }) => {
  await skipTour(page);
  await page.goto("/learn/?lesson=html-9-9");
  await expect(page.getByRole("alert")).toContainText("doesn't exist");
});
