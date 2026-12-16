import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The newer features, in the preview build: an own roadmap from a pasted syllabus, placement
 * sheets, a repo round solved in the workspace with Witty's Plan mode, and the logic, syntax and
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

test("a syllabus becomes a roadmap the student can edit, open and delete", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/?tab=roadmaps");
  await page.getByRole("button", { name: /From my syllabus/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Roadmap from your syllabus");
  await expectAccessible(page, "syllabus builder");
  await page.getByLabel("Roadmap name").fill("FSD lab");
  await page.getByLabel("Or paste the syllabus").fill(SYLLABUS);
  await page.getByRole("button", { name: "Read my syllabus" }).click();
  await expect(page.getByText(/topics matched in 3 units/)).toBeVisible();
  const steps = page.getByRole("article");
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0).getByText("CSS: Flexbox")).toBeVisible();
  await expect(steps.nth(2).getByText(/Kubernetes basics/)).toBeVisible();
  await expectNoSpill(page, "syllabus preview");
  await page.getByRole("button", { name: "Save my roadmap" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "FSD lab" })).toBeVisible();
  await expect(
    page.getByText("Not on Witness yet: study these from your college notes"),
  ).toBeVisible();
  await expectAccessible(page, "own roadmap");
  await expectNoSpill(page, "own roadmap");

  // It's on the Roadmaps tab after a reload, and can be deleted.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "FSD lab" })).toBeVisible();
  await page.getByRole("button", { name: "All roadmaps" }).click();
  await page.getByRole("button", { name: /Open my roadmap/ }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete roadmap" }).click();
  await expect(page.getByRole("heading", { name: "Create your own roadmap" })).toBeVisible();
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

test("a repo round: the brief, the repository in the workspace, and Witty's Plan mode", async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/");
  await page
    .getByRole("navigation", { name: "Dashboard" })
    .locator("visible=true")
    .getByRole("link", { name: "Repo round" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Repo round" })).toBeVisible();
  await expectAccessible(page, "repo index");
  await expectNoSpill(page, "repo index");
  await page.getByRole("button", { name: /Fix the late fine bug/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /LibraryHub/ })).toBeVisible();
  await expect(page.getByText("services/fines.js")).toBeVisible();
  await expect(page.getByText("Opens when your change passes the tests.")).toBeVisible();
  await expectAccessible(page, "repo round");

  await page.getByRole("link", { name: "Start the round" }).click();
  await expect(page).toHaveURL(/learn\/\?task=r-libraryhub-fines/);
  await expect(
    page.getByRole("heading", { name: /LibraryHub: Fix the late fine bug/ }),
  ).toBeVisible();

  // Witty works like the round's AI: Plan gives the steps one at a time.
  const witty = page.getByRole("radiogroup", { name: "How Witty helps" });
  if (!(await witty.isVisible())) {
    await page.getByRole("button", { name: /Witty/ }).first().click();
  }
  await witty.getByRole("radio", { name: "Plan" }).click();
  await page.getByRole("button", { name: "Plan the ticket" }).click();
  await expect(page.getByText(/Step 1 of 5: Reproduce each bug/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("beside a task: build the logic, syntax cards, and a locked step-by-step solution", async ({
  page,
}) => {
  await page.goto("/learn/?task=js-2-medium");
  const helpers = page.getByRole("tablist", { name: "Ways to get unstuck" });
  await expect(helpers).toBeVisible();
  await helpers.getByRole("tab", { name: "Build the logic" }).click();
  await page.getByLabel("Step 1").fill("Read the marks");
  await page.getByLabel("Step 1").press("Enter");
  await page.getByLabel("Step 2").fill("If the marks are missing, say invalid");
  await page.getByRole("button", { name: "Check my logic" }).click();
  await expect(page.getByText("Says what goes in")).toBeVisible();

  await helpers.getByRole("tab", { name: "Syntax" }).click();
  await page.getByText("If and else", { exact: true }).click();
  await expect(page.getByText("=== compares value and type")).toBeVisible();

  await helpers.getByRole("tab", { name: "Step-by-step solution" }).click();
  await expect(
    page.getByText(/Opens once you solve it, or after 2 honest submissions/),
  ).toBeVisible();
  await expectAccessible(page, "task helpers");

  // The steps are kept on this device.
  await page.reload();
  await page.getByRole("tab", { name: "Build the logic" }).click();
  await expect(page.getByLabel("Step 1")).toHaveValue("Read the marks");
});
