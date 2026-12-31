import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { settled } from "./support/settled";

/**
 * Witness AI in the preview build: the questionnaire builds a plan, every tab and view opens
 * without errors, passes WCAG 2.2 AA in both themes and never spills sideways, labs respond to
 * their sliders, problems open in the coding workspace, and drills, papers, rounds and the company
 * check work from start to end.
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
  await settled(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Monaco's own hidden textarea and its decorations are checked upstream.
    .exclude(".monaco-editor")
    // A film's words fade in; the same words are beside it as text.
    .exclude("[data-film]")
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
      localStorage.setItem("witness-desk", JSON.stringify(plan));
    } catch {
      // Storage refused: the test will fail on the questionnaire, which is the right signal.
    }
  }, PLAN);
}

test("the questionnaire builds a plan and lands on the AI home", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("ai/");
  await expect(page.getByRole("heading", { name: "What are you working towards?" })).toBeVisible();
  await page.waitForTimeout(900); // The title writes itself in; check contrast once it has.
  await expectAccessible(page, "questionnaire");
  const next = page.getByRole("button", { name: "Continue" });
  await expect(next).toBeDisabled();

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
  await page.getByRole("radio", { name: /Natural Language Processing/i }).click();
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

  await expect(
    page.getByRole("heading", { level: 1, name: /Good (morning|afternoon|evening)|Up late/ }),
  ).toBeVisible();
  await expect(page.getByText(/Continue in Natural Language Processing/i)).toBeVisible();
  expect(problems).toEqual([]);
});

const VIEWS = [
  ["", "home"],
  ["?tab=learn", "learn"],
  ["?tab=learn&view=level-advanced", "a level"],
  ["?tab=learn&view=tools", "every language and tool"],
  ["?tab=learn&tool=langgraph", "a tool"],
  ["?tab=learn&course=nlp", "a course"],
  ["?tab=learn&course=agents&view=m13", "a course open at a module"],
  ["?tab=learn&lesson=ai-gen-1-l1", "a lesson with a lab"],
  ["?tab=roadmaps", "roadmaps"],
  ["?tab=roadmaps&roadmap=goal-gate", "the GATE roadmap"],
  ["?tab=practice", "practice"],
  ["?tab=practice&set=ml", "a practice set"],
  ["?tab=practice&set=all", "every problem"],
  ["?tab=practice&set=ml&view=questions", "a practice set's questions"],
  ["?tab=learn&lesson=ai-mth-8-l1", "a full lesson"],
  ["?tab=learn&lesson=ai-zero-1-check", "a module's questions"],
  ["?tab=learn&course=llm_scratch", "a course with companions"],
  ["?tab=learn&lesson=ai-ml-6-l1", "a lesson of the notes"],
  ["?tab=learn&lesson=ai-bas-1-start", "an easy start with a flowchart"],
  ["?tab=learn&lesson=ai-dl-3-deep", "a deep dive with formulas"],
  ["?tab=lab&lab=lab-entropy", "a newer lab module"],
  ["?tab=practice&view=drills", "drills"],
  ["?tab=practice&view=drills&drill=graph-roc", "a graph drill"],
  ["?tab=practice&view=drills&drill=bug-zero-grad", "a fix-the-model drill"],
  ["?tab=practice&view=drills&drill=hand-bayes", "a drill by hand"],
  ["?tab=practice&view=papers", "papers"],
  ["?tab=simulation", "repo rounds"],
  ["?tab=simulation&round=sim-agent-mailroom", "an AI agent round's lobby"],
  ["?tab=lab&lab=studio-regression", "the regression studio"],
  ["?tab=lab&lab=studio-descent", "the 3D studio"],
  ["?tab=lab&lab=studio-classify", "the classifier studio"],
  ["?tab=lab&lab=studio-network", "the network studio"],
  ["?tab=lab&lab=studio-clusters", "the clustering studio"],
  ["?tab=lab&lab=studio-pca", "the PCA studio"],
  ["?tab=lab&lab=studio-filters", "the filter studio"],
  ["?tab=lab&lab=studio-flowcharts", "the flowcharts"],
  ["?tab=simulation&round=sim-next-word", "a round's lobby"],
  ["?tab=lab", "the lab"],
  ["?tab=lab&lab=lab-gradient-descent", "a lab module"],
  ["?tab=hiring", "companies"],
  ["?tab=hiring&view=roles", "role paths"],
  ["?tab=hiring&round=ai-flipkart", "a company's journey"],
  ["?tab=hiring&role=ml_engineer", "a role path"],
  ["?tab=hiring&view=check", "the company check"],
  ["?tab=hiring&view=topics", "questions by topic"],
  ["?tab=interview&company=flipkart", "a company sheet"],
  ["?tab=interview&topic=llm", "a topic sheet"],
  ["?tab=practice&project=patterns", "a project"],
  ["?tab=progress", "progress"],
  ["?tab=profile", "profile"],
] as const;

// Four tests, so that none of them runs for ten minutes on a slow machine.
for (const theme of ["light", "dark"] as const)
  for (const part of [1, 2])
    test(`every tab and view opens cleanly in the ${theme} theme, part ${part}`, async ({
      page,
    }) => {
      test.setTimeout(480_000);
      await withPlan(page);
      const problems = collectProblems(page);
      await page.emulateMedia({ colorScheme: theme });
      const half = Math.ceil(VIEWS.length / 2);
      for (const [query, name] of VIEWS.slice((part - 1) * half, part * half)) {
        await page.goto(`ai/${query}`);
        await expect(page.locator("h1").first()).toBeVisible();
        await page.waitForTimeout(1100); // Let entrance animations settle before contrast checks.
        // From the top: a link half under the sticky bar would count as too small to hit.
        await page.evaluate(() => window.scrollTo(0, 0));
        await expectNoSidewaysScroll(page, `${name}, ${theme}`);
        await expectAccessible(page, `${name}, ${theme}`);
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
  // A module is read as one chapter: each section by itself, or all of it at the end.
  await page.getByRole("button", { name: "Mark 1.1 as read" }).click();
  await expect(page.getByRole("button", { name: "Section read" })).toBeVisible();
  const from = page.url();
  await page.getByRole("button", { name: "Finish the chapter" }).click();
  await expect(page).not.toHaveURL(from);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
});

test("a problem opens in the coding workspace, also from an old link", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice&set=all");
  const rows = page.locator("[data-problem-list] > li");
  await expect(rows).toHaveCount(100);
  await page.getByRole("button", { name: "Show 100 more" }).click();
  await expect(rows).toHaveCount(200);
  await page.getByLabel("Search problems").fill("only the likely ones");
  await page.getByRole("link", { name: "Keep Only the Likely Ones" }).click();
  await page.waitForURL(/\/learn\/\?task=pb-/);
  await expect(page.getByRole("heading", { name: "Keep Only the Likely Ones" })).toBeVisible();
  await expectNoSidewaysScroll(page, "workspace");
  await page.goto("ai/?tab=practice&task=ai-gen-1-easy");
  await page.waitForURL(/\/learn\/\?task=ai-gen-1-easy/);
});

test("a problem of the bank opens in its module, and one without a module in its set", async ({
  page,
}) => {
  await withPlan(page);
  await page.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));
  await page.goto("learn/?task=pb-iou");
  await expect(page.getByRole("heading", { name: "How Well Do the Boxes Fit?" })).toBeVisible();
  // A phone has no room for the module's name in the bar, so there it is only hidden.
  await expect(page.getByText("Object Detection").first()).toBeAttached();
  await page.goto("learn/?task=pb-grade");
  await expect(page.getByRole("heading", { name: "Marks to a Grade" })).toBeVisible();
  const bar = page.getByRole("navigation", { name: "Practice problems" });
  await expect(bar).toContainText("Python From the First Line");
  await bar.getByRole("button", { name: /^Next:/ }).click();
  await expect(page).toHaveURL(/task=pb-(?!grade)/);
  await expectNoSidewaysScroll(page, "a bank problem");
});

test("a paper on one subject can be taken and handed in", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice&view=papers&paper=llm-3");
  await expect(page.getByRole("heading", { name: "Language Models Paper 3" })).toBeVisible();
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(page.getByText("0 of 11 answered")).toBeAttached();
  await page.getByRole("button", { name: "Hand in" }).first().click();
  await expect(page.getByRole("heading", { name: "0 of 11 Right" })).toBeVisible();
});

test("a practice set's questions run as short quizzes that remember where you were", async ({
  page,
}) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice&set=sql_ds");
  await page.getByRole("link", { name: /^Questions/ }).click();
  await expect(page).toHaveURL(/view=questions/);
  await page.getByRole("button", { name: /^Start Quiz 1/ }).click();
  await expect(page.getByRole("region", { name: "Quiz 1, question 1 of 10" })).toBeVisible();
  // Whatever the right answer is, trying each option in turn finds it.
  const options = page.getByRole("radio");
  for (let i = 0; i < (await options.count()); i++) {
    if (await options.nth(i).isDisabled()) break;
    await options.nth(i).check();
  }
  await page.getByRole("button", { name: /^Next/ }).click();
  await expect(page.getByRole("region", { name: "Quiz 1, question 2 of 10" })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^1 of \d+ answered$/)).toBeVisible();
  await page.getByRole("button", { name: /^Go on with Quiz 1/ }).click();
  await expect(page.getByRole("region", { name: "Quiz 1, question 2 of 10" })).toBeVisible();
});

test("a practice set opens on its own page, filters, and keeps a note", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice");
  await page.getByRole("link", { name: /^Natural Language Processing/ }).click();
  await expect(page).toHaveURL(/set=nlp/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Natural Language Processing");
  const rows = page.locator("[data-problem-list] > li");
  const all = await rows.count();
  expect(all).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  expect(await rows.count()).toBeLessThan(all);
  await page.getByRole("button", { name: "All levels" }).click();
  await page.getByLabel("Search problems").fill("best tag");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(/The Best Tag for Every Word/i);
  await rows
    .first()
    .getByRole("button", { name: /^Add a note/ })
    .click();
  await page.keyboard.type("Subtract, then add");
  await page.keyboard.press("Enter");
  await expect(rows.first()).toContainText("Subtract, then add");
  await page.reload();
  await page.getByLabel("Search problems").fill("subtract, then");
  await expect(rows).toHaveCount(1);
  await page.getByRole("link", { name: "All practice sets" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Practice");
});

test("a topic's questions run as a timed mock", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=hiring&view=topics");
  await page.getByRole("button", { name: /^Statistics and experiments/ }).click();
  await page.getByRole("button", { name: "Mock interview" }).click();
  await expect(page.getByText("Question 1 of")).toBeVisible();
  await page.getByRole("button", { name: /show the outline/ }).click();
  await expect(page.getByRole("button", { name: "Next question" })).toBeVisible();
});

test("the track switch links the dashboard and the AI page both ways", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/");
  await page.getByRole("button", { name: /^Track/ }).click();
  await page.getByRole("link", { name: /Full stack/i }).click();
  await page.waitForURL(/\/dashboard\//);
  await page.goto("ai/?tab=learn");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    /Learn AI and Machine Learning/i,
  );
});

test("learning by tool: search, open one, and land on its module with everything in it", async ({
  page,
}) => {
  await withPlan(page);
  await page.goto("ai/?tab=learn");
  await page.getByRole("link", { name: "By language and tool" }).click();
  await page.getByRole("searchbox", { name: "Search tools and modules" }).fill("mcp");
  await page.getByRole("link", { name: /^MCP/ }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("MCP");
  await page.getByRole("link", { name: /MCP: Write Your Own Server/ }).click();
  await expect(page).toHaveURL(/course=agents&view=m15/);
  const module = page.getByRole("article", { name: "MCP: Write Your Own Server" });
  await expect(module).toBeInViewport();
  for (const step of [/Easy start/, /Deep dive/, /Lab/, /Quiz/, /Easy|Medium|Hard/])
    await expect(module.getByRole("link", { name: step }).first()).toBeVisible();
  await module.getByRole("link", { name: /Easy start/ }).click();
  await expect(page).toHaveURL(/lesson=ai-agt-15-start/);
});

test("a drill marks a number, and a paper marks itself", async ({ page }) => {
  await withPlan(page);
  await page.goto("ai/?tab=practice&view=drills&drill=hand-recall");
  await page.getByLabel(/^Your answer/).fill("7");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Not quite" })).toBeVisible();
  // Fix the model: a wrong guess, the right line, then the repair.
  await page.goto("ai/?tab=practice&view=drills&drill=bug-zero-grad");
  await page.getByRole("button", { name: /^Line 2(?!\d)/ }).click();
  await expect(page.getByRole("status")).toContainText("Not line 2");
  await page.getByRole("button", { name: /^Line 5(?!\d)/ }).click();
  await page.getByRole("button", { name: /zero_grad/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Right" })).toBeVisible();
  await page.goto("ai/?tab=practice&view=papers&paper=internship-1");
  await page.getByRole("button", { name: "Start the clock" }).click();
  await page.getByRole("button", { name: "Hand in" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("0 of 13 Right");
  await expectNoSidewaysScroll(page, "a paper's review");
  await expectAccessible(page, "a paper's review");
});

test("the company check turns an advert into a plan that's still there tomorrow", async ({
  page,
}) => {
  await withPlan(page);
  await page.goto("ai/?tab=hiring&view=check");
  await page.getByRole("button", { name: "Make my plan" }).click();
  await expect(page.getByRole("alert")).toContainText("Paste the whole advert");
  await page
    .getByLabel("The advert")
    .fill(
      "Data Analyst. You write SQL every day, build dashboards in Power BI and explain to our lending team why a number moved. Python is a plus.",
    );
  await page.getByRole("button", { name: "Make my plan" }).click();
  await expect(page.getByLabel("Role", { exact: true })).toHaveValue("data_analyst");
  await page.getByRole("checkbox").first().click();
  await expect(page.getByText(/1 of \d+ things done/)).toBeVisible();
  await page.waitForTimeout(900);
  await expectAccessible(page, "a company plan");
  await expectNoSidewaysScroll(page, "a company plan");
  await page.reload();
  await expect(page.getByText(/1 of \d+ things done/)).toBeVisible();
});

test("a practice round opens, saves the student's words and marks a written proposal", async ({
  page,
}) => {
  await withPlan(page);
  const problems = collectProblems(page);
  await page.goto("ai/?tab=simulation&round=sim-should-this-be-ai");
  await page.getByRole("button", { name: "Start practice" }).click();
  await page.getByLabel("Your question to the client").fill("What do people ask when they call?");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/When is it coming back/).first()).toBeVisible();
  const screens = page.getByRole("navigation", { name: "Screens" }).first();
  await screens.getByRole("button", { name: "Proposal" }).click();
  await page
    .getByRole("textbox")
    .first()
    .fill("Two of three callers ask when the power is back, and the control room table knows it.");
  await expectNoSidewaysScroll(page, "a round");
  await page.reload();
  await expect(page.getByText(/continue|resume|carry on/i).first()).toBeVisible();
  expect(problems).toEqual([]);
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
  await expect(page.getByText("Step 1 of 7")).toBeVisible();
  // A wrong turn leads back to the choice of a track.
  await page.getByRole("link", { name: "Change track" }).click();
  await page.waitForURL(/\/start\//);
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
  await expect(
    page.getByRole("heading", { level: 1, name: /Good (morning|afternoon|evening)|Up late/ }),
  ).toBeVisible();
});

test("Python runs in the page: a lesson's program with scikit-learn, and a graded task", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const outside: string[] = [];
  page.on("request", (request) => {
    const { hostname, protocol } = new URL(request.url());
    if (protocol.startsWith("http") && hostname !== "localhost" && hostname !== "127.0.0.1")
      outside.push(request.url());
  });
  await withPlan(page);
  await page.addInitScript(() => localStorage.setItem("witness-tour-done", "1"));
  await page.goto("ai/?tab=learn&lesson=ai-ml-8-l3");
  // The address opens the chapter at this section, and stays there while the ones above it load.
  await page.waitForTimeout(2500);
  const top = await page
    .locator("[data-section='ai-ml-8-l3']")
    .evaluate((section) => section.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(0);
  expect(top).toBeLessThan(200);
  // The chapter shows every section of the module: this one's program, not the first on the page.
  await page
    .locator("[data-section='ai-ml-8-l3']")
    .getByRole("button", { name: "Run", exact: true })
    .first()
    .click();
  await expect(page.getByText("3 groups, silhouette 0.78")).toBeVisible({ timeout: 120_000 });
  await page.goto("learn/?task=ai-zero-1-easy");
  await expect(page.locator("#task-title")).toBeVisible();
  // On a phone the editor and its Run button are under the Code tab.
  const codeTab = page.getByRole("button", { name: "Code", exact: true });
  if (await codeTab.isVisible()) await codeTab.click();
  await page
    .locator(".monaco-editor textarea, .monaco-editor .native-edit-context")
    .first()
    .focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText(
    'print("Namaste, world!")\nprint("I can code.")\nprint("Day 1 of many")\n',
  );
  await page.getByRole("button", { name: /^Run/ }).first().click();
  await expect(page.getByText("Ran cleanly").first()).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("2/2").first()).toBeVisible();
  expect(outside, "nothing comes from another site").toEqual([]);
});

test("the plan is a workflow that can start anywhere", async ({ page }) => {
  await withPlan(page);
  await page.goto("/ai/");
  const flow = page.getByRole("group", { name: "Your courses as a workflow" });
  await flow.getByRole("button", { name: /Deep Learning/ }).click();
  await page.getByRole("button", { name: "Start my plan here" }).click();
  await expect(page.getByText(/Your plan now starts at Deep Learning/)).toBeVisible();
  await expect(flow.getByRole("button", { name: /Deep Learning/ })).toContainText("Start here");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(flow.getByRole("button", { name: /Deep Learning/ })).not.toContainText("Start here");
});

test("a college syllabus becomes a roadmap of AI modules", async ({ page }) => {
  await withPlan(page);
  await page.goto("/ai/?tab=roadmaps");
  await page.getByRole("button", { name: /^Create your roadmap/ }).click();
  await page
    .getByLabel(/Your syllabus/)
    .fill("Machine Learning Lab\nUnit 1: Linear regression\nUnit 2: K-means, quantum annealing");
  await page.getByRole("button", { name: /Next: a few questions/ }).click();
  await page.getByLabel("No fixed date").check();
  await page.getByRole("button", { name: /Customize my roadmap/ }).click();
  await expect(page.getByRole("heading", { name: "Machine Learning Lab" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText("Linear Regression From Scratch")).toBeVisible();
  await expect(page.getByText("quantum annealing", { exact: true })).toBeVisible();
});

test("points placed by hand move the best line", async ({ page }) => {
  await withPlan(page);
  await page.goto("/ai/?tab=lab&lab=studio-regression");
  await page.getByRole("button", { name: "Clear" }).click();
  const board = page.locator("svg.touch-none");
  const box = await board.boundingBox();
  if (!box) throw new Error("No board to click.");
  const click = (x: number, y: number) =>
    board.click({ position: { x: box.width * x, y: box.height * y } });
  await click(0.2, 0.8);
  await expect(page.getByText("One more point makes a line")).toBeVisible();
  await click(0.8, 0.2);
  await expect(page.getByText(/^y = \d/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Point \d/ })).toHaveCount(2);
  // The keyboard can do the same: move a point, then take it away.
  const first = page.getByRole("button", { name: /^Point 1 / });
  const before = await first.getAttribute("aria-label");
  await first.focus();
  await page.keyboard.press("ArrowUp");
  await expect(first).not.toHaveAttribute("aria-label", before ?? "");
  await page.keyboard.press("Delete");
  await expect(page.getByRole("button", { name: /^Point \d/ })).toHaveCount(1);
});
