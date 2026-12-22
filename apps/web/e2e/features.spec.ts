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

  await expect(page.getByRole("link", { name: "Start the test" })).toBeVisible();
  await page.getByRole("link", { name: "Start practising" }).click();
  await expect(page).toHaveURL(/learn\/\?task=r-libraryhub-fines/);
  // A calm three-part room: the brief, the repository and the AI assistant.
  await expect(page.getByRole("link", { name: "Repo rounds" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Run checks" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit", exact: true })).toBeVisible();
  const panes = page.getByRole("navigation", { name: "Workspace" });
  const phone = await panes.isVisible();
  const brief = page.getByRole("region", { name: "Brief" });
  await expect(brief.locator("#task-title")).toHaveText(/LibraryHub: Fix the late fine bug/);
  // The ticket reads as numbered requirements, with the API the checks call and the checks.
  await expect(brief.getByText("R1", { exact: true })).toBeVisible();
  await expect(brief.getByRole("heading", { name: "API contract" })).toBeVisible();
  await expect(brief.getByText("POST", { exact: true }).first()).toBeVisible();
  await expect(brief.getByRole("heading", { name: "Supplied checks" })).toBeVisible();
  await expectAccessible(page, "repo brief");
  await expectNoSpill(page, "repo brief");

  // The repository's map in the brief opens a file in the editor.
  await brief.getByRole("button", { name: /services\/fines\.js/ }).click();
  await expect(
    page.getByRole("tab", { name: "fines.js in services", selected: true }),
  ).toBeVisible();
  // The whole repository is open in an explorer, like an editor (a file picker on a phone).
  const tree = page.getByRole("tree", { name: "Files" });
  if (await tree.isVisible()) {
    for (const name of ["README.md", "package.json", "fines.js", "dates.js", "store.js"]) {
      await expect(tree.getByRole("button", { name, exact: true })).toBeVisible();
    }
    await tree.getByRole("button", { name: "dates.js", exact: true }).click();
  } else {
    await page.getByLabel("File", { exact: true }).selectOption("utils/dates.js");
  }
  const dates = page.getByRole("tab", { name: "dates.js in utils" });
  await expect(dates).toHaveAttribute("aria-selected", "true");
  // Only opened files have tabs, and each closes: Delete from the keyboard, × with the mouse.
  await dates.focus();
  await page.keyboard.press("Delete");
  await expect(dates).toHaveCount(0);
  await page.locator('[data-close-tab="services/fines.js"]').click();
  await expect(page.getByRole("tab", { name: "fines.js in services" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "README.md" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expectAccessible(page, "repo workspace");
  await expectNoSpill(page, "repo workspace");

  // Submissions have their own tab in the brief.
  if (phone) await panes.getByRole("button", { name: "Brief" }).click();
  await brief.getByRole("tab", { name: "Submissions" }).click();
  await expect(brief.getByText("Nothing submitted yet")).toBeVisible();

  // Witty works like the round's AI: Plan gives the steps one at a time.
  if (phone) await panes.getByRole("button", { name: "Assistant" }).click();
  const witty = page.getByRole("radiogroup", { name: "How Witty helps" });
  await witty.getByRole("radio", { name: "Plan" }).click();
  await page.getByRole("button", { name: "Plan the ticket" }).click();
  await expect(page.getByText(/Step 1 of 5: Reproduce each bug/)).toBeVisible();
  expect(problems).toEqual([]);
});

test("a repo round shows its architecture, has a playground, and runs as a timed test", async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto("/learn/?task=r-libraryhub-fines");
  const panes = page.getByRole("navigation", { name: "Workspace" });
  const brief = page.getByRole("region", { name: "Brief" });
  await expect(brief.locator("#task-title")).toBeVisible({ timeout: 30_000 });
  const phone = await panes.isVisible();

  // The architecture is read from the files' own requires.
  await brief.getByRole("tab", { name: "Architecture" }).click();
  await expect(brief.getByRole("heading", { name: "How the code fits together" })).toBeVisible();
  const diagram = brief.getByRole("group", { name: /Files by layer/ });
  await expect(diagram.getByRole("button", { name: "fines.js services" })).toBeVisible();
  await expectAccessible(page, "repo architecture");
  await brief.getByRole("radio", { name: "Request flow" }).click();
  await expect(brief.getByRole("list", { name: /^Files for / }).first()).toBeVisible();
  await brief.getByRole("radio", { name: "Diagram" }).click();
  await diagram.getByRole("button", { name: "fines.js services" }).click();
  await expect(
    page.getByRole("tab", { name: "fines.js in services", selected: true }),
  ).toBeVisible();
  if (phone) await panes.getByRole("button", { name: "Brief" }).click();

  // The playground runs JavaScript away from the repository.
  await brief.getByRole("tab", { name: "Playground" }).click();
  await brief.getByRole("button", { name: "Run", exact: true }).click();
  await expect(brief.getByRole("log", { name: "Playground output" })).toContainText("Total: 2048");
  await brief.getByLabel("Playground code").fill("while (true) {}");
  await brief.getByRole("button", { name: "Run", exact: true }).click();
  await expect(brief.getByRole("log", { name: "Playground output" })).toContainText(
    "Stopped after 3 seconds",
    { timeout: 8000 },
  );
  await expectAccessible(page, "playground");

  // The same round as a test: a clock, no hints, and the assistant only explains.
  await page.goto("/learn/?task=r-libraryhub-fines&round=test");
  await expect(page.getByRole("timer")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Test", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hint/ })).toBeDisabled();
  if (phone) await panes.getByRole("button", { name: "Assistant" }).click();
  const witty = page.getByRole("radiogroup", { name: "How Witty helps" });
  await expect(witty.getByRole("radio")).toHaveCount(1);
  await expect(witty.getByRole("radio", { name: "Ask" })).toBeVisible();
  if (phone) await panes.getByRole("button", { name: "Brief" }).click();
  await expect(page.getByText(/Test mode: the step-by-step help is off/)).toBeVisible();
  await expectAccessible(page, "repo test");
  expect(problems).toEqual([]);
});

test("the round browser searches and filters every generated round", async ({ page }) => {
  await page.goto("/dashboard/?tab=repo");
  await expect(page.getByRole("heading", { name: /^\d{3} rounds$/ })).toBeVisible();
  await expect(page.getByText(/^Showing 24 of \d{3}$/)).toBeVisible();
  await page.getByRole("radio", { name: /^Fix a bug/ }).click();
  await page.getByLabel("Company").selectOption("ShelfWise");
  await expect(page.getByText("Showing 3 of 3")).toBeVisible();
  await page.getByLabel("Search rounds").fill("pages");
  await expect(page.getByText("Showing 1 of 1")).toBeVisible();
  await page.getByRole("button", { name: /Fix the books pages/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "ShelfWise: Fix the books pages" }),
  ).toBeVisible();
  await expectAccessible(page, "generated round");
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

  await helpers.getByRole("tab", { name: "Step-by-step solution" }).click();
  await expect(
    page.getByText(/Opens once you solve it, or after 2 honest submissions/),
  ).toBeVisible();
  await expectAccessible(page, "task helpers");

  // The plan is kept on this device.
  await page.reload();
  await page.getByRole("tab", { name: "Plan with Witty" }).click();
  await expect(page.getByLabel("Your plan, in plain words")).toHaveValue(
    "Read the marks then return the grade",
  );
});
