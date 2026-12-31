import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The newer features, in the preview build: an own roadmap from a pasted syllabus, placement
 * sheets, a repo round in its room, and the logic, syntax and
 * step-by-step helpers beside a task. Each page passes WCAG 2.2 AA and doesn't spill sideways.
 */
function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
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

async function expectNoSpill(page: Page, where: string) {
  const spill = await page.evaluate(
    () =>
      document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth),
  );
  expect(spill, where).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // Frames that run code have no storage.
    }
  });
});

const SYLLABUS = `Full Stack Lab
Unit 1: HTML5 semantic tags, forms and tables; CSS box model, flexbox
Unit 2: JavaScript loops, functions, DOM manipulation, events
Experiment 3: Kubernetes basics, microservices`;

test("a syllabus becomes a roadmap Witty customises, that opens, reloads and deletes", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const problems = collectProblems(page);
  await page.goto("/dashboard/?tab=roadmaps");
  await page.getByRole("button", { name: /^Create your roadmap/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Create your roadmap");
  await expectAccessible(page, "create your roadmap");
  await page.getByLabel(/Roadmap name/).fill("FSD lab");
  await page.getByLabel(/Your syllabus/).fill(SYLLABUS);
  await page.getByRole("button", { name: /Next: a few questions/ }).click();

  // Witty's questions, from what it read.
  await expect(page.getByText(/I found 3 units/)).toBeVisible();
  await page.getByLabel("No fixed date").check();
  await page.getByRole("button", { name: "10 a week" }).click();
  await page.getByRole("radio", { name: /Be placement-ready/ }).click();
  await page.getByRole("list", { name: "Hard units" }).getByRole("button").nth(1).click();
  await expectAccessible(page, "witty's questions");
  await expectNoSpill(page, "witty's questions");
  await page.getByRole("button", { name: /Customize my roadmap/ }).click();

  // The customising screen, then the roadmap it made.
  await expect(page.getByRole("region", { name: /customising your roadmap/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "FSD lab" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { name: "Witty's plan for you" })).toBeVisible();
  await expect(page.getByText("Hard for you: extra time")).toBeVisible();
  await expect(
    page.getByText("Not on Witness yet: study these from your college notes"),
  ).toBeVisible();
  await expectAccessible(page, "own roadmap");
  await expectNoSpill(page, "own roadmap");

  // It's on the Roadmaps tab after a reload, and can be deleted.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "FSD lab" })).toBeVisible();
  await page.getByRole("button", { name: "All roadmaps" }).click();
  await expect(page.getByText("Customised by Witty")).toBeVisible();
  await page.getByRole("button", { name: /Open my roadmap/ }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete roadmap" }).click();
  await expect(page.getByRole("heading", { name: "Create your roadmap" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("placement sheets open from Practice and list problems in the student's stack", async ({
  page,
}) => {
  await page.goto("/dashboard/?tab=practice");
  await expect(page.getByRole("heading", { name: "Placement sheets" })).toBeVisible();
  await page
    .getByRole("button", { name: /Placement series/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Placement series" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Week 1/ })).toBeVisible();
  await expectAccessible(page, "sheet");
  await expectNoSpill(page, "sheet");
  await page.getByRole("button", { name: "All practice" }).click();
  await page.getByRole("button", { name: /^Amazon/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Reported at Amazon" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Source:/ }).first()).toBeVisible();
});

/** The steps of a room are drawn twice, for wide and narrow screens: the one that shows. */
const screen = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Screens" })
    .getByRole("button", { name })
    .locator("visible=true");

test("a full-stack round: the client, the live app, the whiteboard, the tests and the report", async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/");
  await page
    .getByRole("navigation", { name: "Dashboard" })
    .locator("visible=true")
    .getByRole("link", { name: "Repo round" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Repo rounds" })).toBeVisible();
  await expectAccessible(page, "repo index");
  await expectNoSpill(page, "repo index");
  await page.getByRole("link", { name: /Save a Song for Later/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Save a Song for Later" })).toBeVisible({
    timeout: 30_000,
  });
  await expectAccessible(page, "repo lobby");
  await page.getByRole("button", { name: "Start practice" }).click();

  // The client answers what the ticket leaves out.
  await expect(page.getByRole("heading", { level: 1, name: "Question" })).toBeVisible();
  await page.getByRole("textbox").first().fill("Do people sign in?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(/For now there's one list/)).toBeVisible();
  await expectAccessible(page, "repo question");

  // The app and its server run together, and their requests show between them.
  await screen(page, "Playground").click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const app = page.frameLocator('iframe[title="Your app"]').frameLocator("iframe");
  await expect(app.getByText("Slow Rain")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("/api/songs", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "GET /api/shortlist", exact: true }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/404/).first()).toBeVisible();
  await expectAccessible(page, "repo playground");
  await expectNoSpill(page, "repo playground");

  await screen(page, "Whiteboard").click();
  await page.getByRole("button", { name: "Page or route" }).click();
  await expect(page.getByRole("textbox", { name: "Page or route: what is it?" })).toBeVisible();

  await screen(page, "Tests").click();
  await page.getByRole("button", { name: "Run all tests" }).click();
  await expect(page.getByText(/0 of 5|5 fail/).first()).toBeVisible({ timeout: 60_000 });
  await expectAccessible(page, "repo tests");

  await page.getByRole("button", { name: "Finish", exact: true }).click();
  await page.getByRole("button", { name: "Hand it in" }).click();
  await expect(page.getByRole("heading", { name: "Part by part" })).toBeVisible({
    timeout: 60_000,
  });
  await expectNoSpill(page, "repo report");
  await page.getByRole("button", { name: "Leave the room" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Repo rounds" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("an old link to a repo round leads to its room", async ({ page }) => {
  await page.goto("/learn/?task=r-libraryhub-fines");
  await expect(page).toHaveURL(/dashboard\/\?tab=repo&round=r-libraryhub-fines/);
  await expect(page.getByRole("heading", { level: 1, name: /Late Fine/ })).toBeVisible({
    timeout: 30_000,
  });
});

test("the round browser searches and filters every round", async ({ page }) => {
  await page.goto("/dashboard/?tab=repo");
  await page.getByRole("radio", { name: "Backend" }).click();
  await expect(page.getByText(/^Showing 24 of \d{3}$/)).toBeVisible();
  await page.getByRole("radio", { name: "Fix a bug" }).click();
  await page.getByLabel("Company").selectOption("ShelfWise");
  await expect(page.getByText("Showing 3 of 3")).toBeVisible();
  await page.getByLabel("Search rounds").fill("fix the books pages");
  await expect(page.getByText("Showing 1 of 1")).toBeVisible();
  // Nothing on this side, but something on another.
  await page.getByLabel("Search rounds").fill("both sides are right");
  await expect(page.getByText(/there are some under Full Stack/)).toBeVisible();
});

test("beside a task: plan with Witty, syntax cards, and a locked step-by-step solution", async ({
  page,
}) => {
  await page.goto("/learn/?task=js-2-medium");
  const helpers = page.getByRole("tablist", { name: "Ways to get unstuck" });
  await expect(helpers).toBeVisible();
  await helpers.getByRole("tab", { name: "Plan with Witty" }).click();
  const plan = page.getByLabel("Your plan, in plain words");
  await plan.fill("Read the marks then return the grade");
  await page.getByRole("button", { name: "Review my plan" }).click();
  // Witty splits the plan into steps, names each kind, and asks about what's missing.
  await expect(page.getByText("Your steps, as Witty reads them")).toBeVisible();
  await expect(page.getByText("Read the marks", { exact: true })).toBeVisible();
  await expect(page.getByText("Witty asks")).toBeVisible();
  await expect(page.getByText(/Plan readiness: \d+%/)).toBeVisible();
  await expectAccessible(page, "logic coach");
  // The plan becomes the flowchart, from the student's own words.
  await page.getByRole("button", { name: "Draw it as my flowchart" }).click();
  await expect(page.getByRole("complementary", { name: "Flowchart" })).toBeVisible();
  const taskPane = page.getByRole("button", { name: "Task", exact: true });
  if (await taskPane.isVisible()) {
    // On a phone or a portrait tablet the drawing opens in the code pane; go back to the task.
    await taskPane.click();
  } else {
    await expect(page.getByText(/Drawn from your steps/)).toBeVisible();
  }

  await helpers.getByRole("tab", { name: "Syntax" }).click();
  await page.getByText("If and else", { exact: true }).click();
  await expect(page.getByText("=== compares value and type")).toBeVisible();

  // The solution has a tab of its own beside the problem.
  await page.getByRole("tab", { name: /^Solution/ }).click();
  await expect(
    page.getByText(/Opens once you solve it, or after 2 honest submissions/),
  ).toBeVisible();
  await expectAccessible(page, "task helpers");

  // The plan is kept on this device.
  await page.goto("/learn/?task=js-2-medium");
  await page.getByRole("tab", { name: "Plan with Witty" }).click();
  await expect(page.getByLabel("Your plan, in plain words")).toHaveValue(
    "Read the marks then return the grade",
  );
});
