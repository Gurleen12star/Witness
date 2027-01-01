import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The questionnaire after sign-up, in the preview build (no accounts API): every question, the
 * set-up and the plan must be usable by keyboard alone, pass WCAG 2.2 AA in both themes, and
 * hydrate without a warning.
 */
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

async function expectAccessible(page: Page, where: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
}

const question = (page: Page) => page.getByRole("heading", { level: 1 });

for (const colorScheme of ["light", "dark"] as const) {
  test(`a student answers every question by keyboard and gets a plan (${colorScheme})`, async ({
    page,
  }) => {
    // Ten questions and five accessibility scans: more than the default 30 seconds on a busy machine.
    test.setTimeout(120_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const problems = collectProblems(page);
    await page.goto("/start/");
    await expect(question(page)).toHaveText("What are you here for?");
    await expectAccessible(page, "intent");

    // Tab to the first answer, choose it with Space, continue with Enter.
    const choose = async (name: RegExp, next: string) => {
      const answer = page.getByRole("radio", { name });
      await answer.focus();
      await page.keyboard.press("Space");
      await expect(answer).toBeChecked();
      await page.keyboard.press("Enter");
      await expect(question(page)).toHaveText(next);
      await expect(question(page)).toBeFocused();
    };
    await choose(/Start learning/, "Which track do you want to learn?");
    await expectAccessible(page, "track");
    await choose(/Full stack web development/, "How much code have you written?");
    await choose(/I know the basics/, "How well do you know web development?");
    await choose(/HTML and CSS/, "What do you want from full stack?");

    const goal = page.getByRole("checkbox", { name: /Land an internship/ });
    await goal.focus();
    await page.keyboard.press("Space");
    await expectAccessible(page, "goals");
    await page.keyboard.press("Enter");
    await expect(question(page)).toHaveText("Which companies are you aiming for?");

    await choose(/Service companies/, "How do you like to learn?");
    await choose(/Project based/, "How much time can you give each day?");
    await choose(/1 hour/, "When do you want to finish?");
    await choose(/No deadline/, "Your language and stack");

    const mine = page.getByRole("radio", { name: /I'll choose/ });
    await mine.focus();
    await page.keyboard.press("Space");
    for (const name of [/Vue/, /Python and Django/, /MongoDB/]) {
      const part = page.getByRole("radio", { name });
      await part.focus();
      await page.keyboard.press("Space");
      await expect(part).toBeChecked();
    }
    await expectAccessible(page, "stack");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", { name: "How should we make your roadmap?" }),
    ).toBeVisible();
    await page.getByRole("radio", { name: /Plan it from my answers/ }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Enter");

    await expect(page.getByRole("heading", { name: "Your workspace is ready" })).toBeVisible();
    // Some HTML and CSS already: those go on the fast track, and the stack is the student's own.
    await expect(page.getByText("HTML, fast track", { exact: true })).toBeVisible();
    const path = page.getByRole("region", { name: "Your path" });
    await expect(path.getByRole("listitem").filter({ hasText: "CSS" })).toContainText("Fast track");
    const stack = page.getByRole("region", { name: "Your stack" });
    for (const item of ["Vue", "Python and Django", "MongoDB"]) {
      await expect(stack.getByText(item, { exact: true })).toBeVisible();
    }
    await expect(page.getByText("Your own pace")).toBeVisible();
    await expectAccessible(page, "plan");

    // Continue goes to the dashboard, which shows the plan that was just made.
    await page.getByRole("link", { name: "Go to my dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard\//);
    const plan = page.getByRole("region", { name: "Your plan" });
    await expect(plan).toBeVisible();
    await expect(plan.getByText("Start here")).toBeVisible();
    await expect(plan.getByRole("list", { name: "Your stack" }).getByText("Vue")).toBeVisible();
    await expect(
      plan.getByRole("list", { name: "Your milestones" }).getByRole("listitem"),
    ).not.toHaveCount(0);
    await expect(plan.getByRole("link", { name: "Open the editor" })).toBeVisible();
    expect(problems).toEqual([]);
  });
}

test("a tight deadline offers the daily time that meets it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/start/");
  for (const [name, next] of [
    [/Start learning/, "Which track"],
    [/Full stack web development/, "How much code"],
    [/None yet/, "How well do you know"],
    [/New to it/, "What do you want"],
  ] as const) {
    // Tap the card, as a person does: the radio inside it is visually hidden.
    await page.locator("form label").filter({ hasText: name }).first().click();
    await expect(question(page)).toContainText(next);
  }
  await page.getByRole("checkbox", { name: /Get placed/ }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  for (const [name, next] of [
    [/Product companies/, "How do you like"],
    [/Code first/, "How much time"],
    [/30 minutes/, "When do you want"],
    [/In 3 months/, "Your language and stack"],
  ] as const) {
    // Tap the card, as a person does: the radio inside it is visually hidden.
    await page.locator("form label").filter({ hasText: name }).first().click();
    await expect(question(page)).toContainText(next);
  }
  await page
    .locator("form label")
    .filter({ hasText: /Decide for me/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("heading", { name: "How should we make your roadmap?" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /Plan it from my answers/ }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Tight", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Make it 2 hours or more a day" }).click();
  await expect(page.getByText("On track", { exact: true })).toBeVisible();
});
