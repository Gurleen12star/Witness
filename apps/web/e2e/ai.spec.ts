import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Witness AI in the preview build: the questionnaire builds a plan, every tab and view opens
 * without errors, passes WCAG 2.2 AA in both themes and never spills sideways, labs respond to
 * their sliders, and problems open in the LeetCode-style room.
 */

const PLAN = {
  answers: {
    track: "ai_ml",
    goals: ["placement"],
    role: "ml_engineer",
    companies: ["flipkart"],
    knows: ["python"],
    start: "known",
    hours: "h10",
    deadline: "m6",
    style: "visual_first",
    compute: "colab",
  },
  completedAt: "2026-12-01T00:00:00.000Z",
};

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    // Python downloads from a CDN; offline test machines refuse it, which the page handles.
    if (
      message.type() === "error" &&
      !/jsdelivr|pyodide|ERR_|Failed to load resource/i.test(message.text())
    )
      problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

async function expectAccessible(page: Page, where: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Monaco's own hidden textarea and its decorations are checked upstream.
    .exclude(".monaco-editor")
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page, where: string) {
  const spill = await page.evaluate(
    () =>
      document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth),
  );
  expect(spill, where).toBeLessThanOrEqual(0);
}

async function withPlan(page: Page) {
  await page.addInitScript((plan) => {
    try {
      localStorage.setItem("witness-ai-track", JSON.stringify(plan));
    } catch {
      // Storage refused: the test will fail on the questionnaire, which is the right signal.
    }
  }, PLAN);
}

test("the questionnaire builds a plan and lands on the AI home", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("ai/");
  await expect(page.getByRole("heading", { name: "Which track do you want?" })).toBeVisible();
  await page.waitForTimeout(900); // The title writes itself in; check contrast once it has.
  await expectAccessible(page, "questionnaire");
  const next = page.getByRole("button", { name: "Continue" });
  await expect(next).toBeDisabled();

  await page
    .locator("label")
    .filter({ hasText: /AI and machine learning/ })
    .first()
    .click();
  await next.click();
  await page
    .locator("label")
    .filter({ hasText: /Crack a specific company/ })
    .first()
    .click();
  await expect(next).toBeDisabled();
  await page.getByRole("checkbox", { name: "Swiggy" }).click();
  // The desk beside the questions fills in: the whiteboard shows the track, the sticky note
  // the company.
  const desk = page.getByRole("img", { name: "Your desk, set up from your answers so far" });
  await expect(desk).toBeVisible();
  await expect(desk).toContainText("AI & ML");
  await expect(desk).toContainText("Swiggy");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/ai-desk.png` });
  await next.click();
  await page
    .locator("label")
    .filter({ hasText: /AI engineer/ })
    .first()
    .click();
  await expect(desk).toContainText("AI engineer");
  await next.click();
  // Nothing ticked is a fine answer; the overall level is still needed.
  await expect(next).toBeDisabled();
  await page
    .locator("label")
    .filter({ hasText: /New to it/ })
    .first()
    .click();
  await next.click();
  await page
    .locator("label")
    .filter({ hasText: /Straight to one course/ })
    .first()
    .click();
  await expect(next).toBeDisabled();
  await page.getByRole("radio", { name: "Natural language processing" }).click();
  await next.click();
  await page
    .locator("label")
    .filter({ hasText: /About 6 hours/ })
    .first()
    .click();
  await page
    .locator("label")
    .filter({ hasText: /No deadline/ })
    .first()
    .click();
  await next.click();
  await page
    .locator("label")
    .filter({ hasText: /Logic first/ })
    .first()
    .click();
  await page
    .locator("label")
    .filter({ hasText: /Just my laptop/ })
    .first()
    .click();
  await expect(next).toBeDisabled();
  await page
    .locator("label")
    .filter({ hasText: /^PyTorch/ })
    .first()
    .click();
  await next.click();
  await expect(page.getByText("Start here")).toBeVisible();
  await expectNoSidewaysScroll(page, "plan");
  await page.getByRole("button", { name: "Build my roadmap" }).click();

  // The roadmap is shown once, then the dashboard.
  await expect(page.getByRole("heading", { name: "Your roadmap is ready" })).toBeVisible();
  await page.waitForTimeout(900);
  await expectAccessible(page, "roadmap reveal");
  await expectNoSidewaysScroll(page, "roadmap reveal");
  await page.getByRole("button", { name: "Go to my dashboard" }).click();

  await expect(page.getByRole("heading", { name: "Pick up where you left off" })).toBeVisible();
  await expect(page.getByText("Next lesson in Natural language processing")).toBeVisible();
  expect(problems).toEqual([]);
});

test("every tab and view opens cleanly in both themes", async ({ page }) => {
  test.setTimeout(240_000);
  await withPlan(page);
  const problems = collectProblems(page);
  const views = [
    ["", "home"],
    ["?tab=learn", "learn"],
    ["?tab=learn&course=nlp", "a course"],
    ["?tab=learn&lesson=ai-gen-1-l1", "a lesson with a lab"],
    ["?tab=roadmaps", "roadmaps"],
    ["?tab=roadmaps&roadmap=goal-gate", "the GATE roadmap"],
    ["?tab=practice", "practice"],
    ["?tab=practice&task=ai-nlp-1-easy", "a problem"],
    ["?tab=interview", "interview"],
    ["?tab=interview&company=flipkart", "a company sheet"],
    ["?tab=interview&topic=llm", "a topic sheet"],
    ["?tab=practice&project=patterns", "a project"],
    ["?tab=progress", "progress"],
    ["?tab=profile", "profile"],
  ] as const;
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const [query, name] of views) {
      await page.goto(`ai/${query}`);
      await expect(page.locator("[data-view-heading]").first()).toBeVisible();
      await page.waitForTimeout(1100); // Let entrance animations settle before contrast checks.
      await expectNoSidewaysScroll(page, `${name}, ${theme}`);
      await expectAccessible(page, `${name}, ${theme}`);
    }
  }
  expect(problems).toEqual([]);
});

test("labs answer their sliders", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=learn&lesson=ai-gen-1-l1");
  const lab = page.getByRole("figure").filter({ hasText: "Softmax and temperature" });
  await expect(lab).toBeVisible();
  const top = lab.getByText("Top class").locator("..");
  await expect(top).toContainText("cat");
  await lab.getByRole("slider", { name: "Score for fish" }).fill("4");
  await expect(top).toContainText("fish");
  await lab.getByRole("button", { name: "Reset" }).click();
  await expect(top).toContainText("cat");
});

test("a lesson marks done and moves on", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=learn&lesson=ai-nlp-1-l1");
  await page.getByRole("button", { name: "Mark done and continue" }).click();
  await expect(page.getByRole("heading", { name: "Bag of words" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
});

test("the problem room has the statement, a numbered editor and tests", async ({
  page,
  isMobile,
}) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice&task=ai-gen-1-easy");
  await expect(page.getByRole("heading", { name: "Softmax with temperature" })).toBeVisible();
  await page.getByRole("tab", { name: "Hints" }).click();
  await page.getByRole("button", { name: "Show hint 1" }).click();
  await expect(page.getByText("Hint 1")).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: "Write the code" }).click();
  await expect(page.getByText("Equal logits, equal chances")).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit" })).toBeVisible();
  await expectNoSidewaysScroll(page, "problem room");
});

test("practice filters by stack, level and search", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const all = await rows.count();
  expect(all).toBeGreaterThan(20);
  await page.getByRole("radio", { name: "Natural language processing" }).click();
  await expect(rows).toHaveCount(9);
  await page.getByLabel("Difficulty").selectOption("hard");
  await expect(rows).toHaveCount(3);
  await page.getByLabel("Search problems").fill("analog");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Analogies by vector arithmetic");
});

test("interview sheets run a timed mock", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=interview");
  await expect(page.getByRole("button", { name: /Flipkart/ })).toContainText("Yours");
  await page.getByRole("button", { name: /^Statistics and experiments/ }).click();
  await page.getByRole("button", { name: "Mock interview" }).click();
  await expect(page.getByText("Question 1 of")).toBeVisible();
  await page.getByRole("button", { name: /show the outline/ }).click();
  await expect(page.getByRole("button", { name: "Next question" })).toBeVisible();
});

test("the track switch links the dashboard and the AI page both ways", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "The switch sits in the dashboard bar from tablet width up.");
  await withPlan(page);
  await page.goto("ai/");
  await page
    .getByRole("navigation", { name: "Tracks" })
    .getByRole("link", { name: /Data science|Data/ })
    .click();
  await expect(page.getByRole("link", { name: /Data science|Data/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.goto("ai/?tab=learn");
  await expect(page.getByRole("heading", { name: "Data science courses" })).toBeVisible();
});

test("a project scores an uploaded predictions file", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice");
  await page.getByRole("button", { name: /Price a flat/ }).click();
  await expect(page.getByRole("heading", { name: "Price a flat" })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Test data/ }).click();
  expect((await download).suggestedFilename()).toBe("flat-prices-test.csv");
  const rows = Array.from({ length: 1000 }, (_, i) => `${i},60`).join("\n");
  await page.locator("#project-upload").setInputFiles({
    name: "predictions.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`id,prediction\n${rows}\n`),
  });
  await expect(page.getByText("This try")).toBeVisible();
  await expect(page.getByText("(you)")).toBeVisible();
  await page.locator("#project-upload").setInputFiles({
    name: "broken.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("id,prediction\n0,1\n"),
  });
  await expect(page.getByRole("alert")).toContainText("Id 1 has no prediction");
  await expectNoSidewaysScroll(page, "project");
});

test("after sign-up, picking AI/ML on the track question opens its own questionnaire", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("start/");
  await page
    .locator("form label")
    .filter({ hasText: /Start learning/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Which track");
  await page
    .locator("form label")
    .filter({ hasText: /AI and machine learning/ })
    .first()
    .click();
  await page.waitForURL(/\/ai\/.*setup=1/);
  // The track is already chosen, so the AI questionnaire starts at goals.
  await expect(page.getByRole("heading", { name: "What are you working towards?" })).toBeVisible();
  await expect(page.getByText("Step 2 of 8")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio", { name: /AI and machine learning/ })).toBeChecked();
});

test("Witness can choose the roadmap from companies, level and timeline", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("ai/?setup=1&track=ai_ml");
  const next = page.getByRole("button", { name: "Continue" });
  const pick = (text: RegExp) => page.locator("label").filter({ hasText: text }).first().click();
  await pick(/Get placed/);
  await page.getByRole("checkbox", { name: "Flipkart" }).click();
  await next.click();
  await pick(/ML engineer/);
  await next.click();
  await pick(/^Python/);
  await pick(/Confident/);
  await next.click();
  await pick(/Let Witness choose/);
  await next.click();
  await pick(/About 10 hours/);
  await pick(/In about 6 months/);
  await next.click();
  await pick(/Visual first/);
  await pick(/free Colab/);
  await pick(/No preference/);
  await next.click();
  await expect(page.getByText("Your target companies use it")).toBeVisible();
  await page.getByRole("button", { name: "Build my roadmap" }).click();
  await expect(page.getByRole("heading", { name: "Your roadmap is ready" })).toBeVisible();
  await expect(page.getByText(/Witness chose it from your role/)).toBeVisible();
  await expect(page.getByText("Flipkart")).toBeVisible();
  await page.getByRole("button", { name: "Go to my dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Pick up where you left off" })).toBeVisible();
});
