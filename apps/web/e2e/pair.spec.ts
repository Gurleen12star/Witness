import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { withEveryPlan } from "./support/plans";

/**
 * The AI coding rounds: a student reads the code, catches two planted mistakes with tests of their
 * own, explains the result and gets a report. And one who keeps everything sees what was wrong.
 */
async function sound(page: Page, where: string) {
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude(".monaco-editor")
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(spill, where).toBeLessThanOrEqual(0);
}

/** On a phone, the three parts are tabs; on a wide screen, they stand side by side. */
async function show(page: Page, part: "Task" | "Code" | "Assistant") {
  const tab = page.getByRole("tab", { name: part });
  if (await tab.isVisible()) await tab.click();
}
async function say(page: Page, text: string) {
  await show(page, "Assistant");
  await page.getByLabel("Message to the assistant").fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}
async function answer(page: Page, options: string[]) {
  for (const [at, option] of options.entries())
    await page
      .getByRole("group", { name: new RegExp(`^${String(at + 1)}\\.`) })
      .getByRole("radio", { name: option, exact: true })
      .check();
  await page.getByRole("button", { name: "To the code" }).click();
}
async function next(page: Page, button = "Next step") {
  await show(page, "Task");
  await page.getByRole("button", { name: button }).click();
  await page.getByRole("button", { name: "Yes, go on" }).click();
}

test.beforeEach(async ({ page }) => withEveryPlan(page));

test("a full stack round: both mistakes are caught, and the report says so", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => {
    if (!/sandboxed/.test(error.message)) problems.push(error.message);
  });
  await page.goto("/dashboard/?tab=hiring");
  await page.getByRole("link", { name: /AI coding rounds/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "AI Coding Rounds" })).toBeVisible();
  await sound(page, "the shelf");
  await page.getByRole("link", { name: /A Cart With Coupons/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "A Cart With Coupons" })).toBeVisible();
  await sound(page, "the lobby");
  await page.getByRole("button", { name: "Start the round" }).click();
  await answer(page, ["NaN", "0", "No, it only reads it"]);

  await say(page, "Write applyCoupon(amount, code). FLAT100 must work from 500 on, never below.");
  await expect(page.getByRole("button", { name: "Keep it" })).toBeVisible();
  await sound(page, "an open change");
  await show(page, "Task");
  await page.getByLabel("Call").fill('applyCoupon(500, "FLAT100")');
  await page.getByLabel("Should give").fill("400");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await show(page, "Assistant");
  await page.getByRole("button", { name: "Test it first" }).click();
  await expect(page.getByText("4 of 5 tests pass with the assistant's change")).toBeVisible();
  await expect(page.getByText(/gives 500, should be 400/)).toBeVisible();
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/pair-${String(page.viewportSize()?.width)}.png`,
    });
  await say(page, "That's wrong for exactly 500, it should give 400");
  await expect(page.getByText(/500 itself belongs in/)).toBeVisible();
  await show(page, "Assistant");
  await page.getByRole("button", { name: "Keep it" }).click();
  await show(page, "Code");
  await page.getByRole("button", { name: "Run the tests" }).click();
  await expect(page.getByText("5 of 5 tests pass with your code")).toBeVisible();
  await next(page);

  await say(page, "Write mergeLines(items), and don't change the cart that's passed in.");
  await page.getByRole("button", { name: "Keep it" }).waitFor();
  await say(page, "This is a problem: it changes the original cart");
  await expect(page.getByText(/Now each line is a copy/)).toBeVisible();
  await page.getByRole("button", { name: "Keep it" }).click();
  // A reload loses nothing.
  await page.waitForTimeout(600);
  await page.reload();
  await page.getByRole("button", { name: "Continue where you stopped" }).click();
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await next(page);
  await say(page, "Change total(items, code): coupon first, and only then delivery.");
  await page.getByRole("button", { name: "Keep it" }).click();
  await next(page, "Finish the code");
  await page
    .getByLabel(/The shop goes live tomorrow/)
    .fill(
      "An unknown product gives NaN. The price must be worked out again on the server. And I'd round to whole paise.",
    );
  await page.getByRole("button", { name: "Hand in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "100 of 100" })).toBeVisible();
  await expect(page.getByText("You caught it")).toHaveCount(2);
  await sound(page, "the report");
  await page.getByRole("button", { name: "All AI coding rounds" }).click();
  await expect(page.getByText("Best 100 of 100")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a Python round where everything is kept: the report shows what was missed", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await page.goto("/hft/?tab=hiring&view=pair-profit");
  await page.getByRole("button", { name: "Start the round" }).click();
  await answer(page, ["15", "12", "900"]);
  for (const button of ["Next step", "Next step", "Finish the code"]) {
    await say(page, "do it");
    await page.getByRole("button", { name: "Keep it" }).click();
    await next(page, button);
  }
  await page.getByRole("button", { name: "Hand in" }).click();
  await expect(page.getByText("It was still in there when you handed in")).toHaveCount(2, {
    timeout: 90_000,
  });
  await expect(page.getByText("Nothing was wrong here")).toBeVisible();
  await sound(page, "a weak report");
});
