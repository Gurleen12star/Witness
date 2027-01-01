import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { withEveryPlan } from "./support/plans";

/** The daily revision: a wrong answer today is asked again tomorrow, on every track. */
async function sound(page: Page, where: string) {
  await page.waitForTimeout(800);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(spill, where).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => withEveryPlan(page));

test("a question answered wrongly comes back the next day, and then later", async ({ page }) => {
  await page.goto("/fundamentals/?tab=practice&view=revision");
  await expect(page.getByText("Nothing to revise yet")).toBeVisible();
  await sound(page, "empty");
  await page.goto("/fundamentals/?tab=practice&set=os&view=questions");
  await page.getByRole("button", { name: /Start Quiz 1/ }).click();
  const radios = page.getByRole("radio");
  await radios.first().waitFor();
  // Wrong on purpose: every option until the right one locks the question.
  const total = await radios.count();
  for (let i = 0; i < total; i++) {
    if (await radios.nth(i).isDisabled()) break;
    await radios.nth(i).check();
  }
  const noted = await page.evaluate(() => localStorage.getItem("witness-revision"));
  test.skip(noted === null, "The first option was the right one.");
  await page.clock.install({ time: new Date(Date.now() + 86_400_000) });
  await page.goto("/fundamentals/");
  await page.getByRole("link", { name: /1 thing to revise today/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Daily Revision" })).toBeVisible();
  await page.clock.runFor(3000);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Revision 1 of 1")).toBeVisible();
  const answer = await page.evaluate(() => {
    const cards = JSON.parse(localStorage.getItem("witness-revision") ?? "{}") as {
      cards: Record<string, { a: number }>;
    };
    return Object.values(cards.cards)[0]?.a ?? 0;
  });
  await page.getByRole("radio").nth(answer).check();
  await page.getByRole("button", { name: "See how it went" }).click();
  await expect(page.getByText("1 of 1 right")).toBeVisible();
  await expect(page.getByText("Back in 3 days")).toBeVisible();
  await page.getByRole("button", { name: "Done for today" }).click();
  await expect(page.getByText("Nothing is due today")).toBeVisible();
});

test("full stack has it, too, with a warm-up from finished lessons", async ({ page }) => {
  await page.addInitScript(() => {
    const key = "witness-revision";
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        cards: {
          "js-2-easy": {
            kind: "task",
            title: "Count the Vowels",
            step: 1,
            due: "2026-12-01",
            misses: 2,
            at: "2026-11-28T00:00",
            page: "learn",
            query: "?task=js-2-easy",
          },
        },
        days: {},
      }),
    );
  });
  await page.goto("/dashboard/");
  await page.getByRole("link", { name: /1 thing to revise today/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Daily Revision" })).toBeVisible();
  await sound(page, "with a task");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await sound(page, "a sitting");
  await expect(page.getByRole("link", { name: /Open the task/ })).toHaveAttribute(
    "href",
    /learn.*task=js-2-easy/,
  );
  await page.getByRole("button", { name: "I needed help" }).click();
  await page.getByRole("button", { name: "See how it went" }).click();
  await expect(page.getByText("Back tomorrow")).toBeVisible();
});
