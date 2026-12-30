import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { storedZip } from "./support/zip";

/**
 * Hiring journeys in the preview build: a company's process round by round, a timed online
 * assessment in the test room, Witty as the interviewer with follow-ups and a rubric report, and a
 * project zip read in the browser and questioned.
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
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // Frames that run code have no storage.
    }
  });
});

test("a company journey: skills, rounds, a practice interview with a follow-up, and its report", async ({
  page,
}) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/?tab=hiring");
  await expect(page.getByRole("heading", { level: 1, name: "Hiring journeys" })).toBeVisible();
  await expect(page.getByText(/none is a company's real question/)).toBeVisible();
  await page.waitForTimeout(800);
  await expectAccessible(page, "hiring index");
  await expectNoSpill(page, "hiring index");

  // Choose a company: it becomes the target at the top, with what it practises.
  await page
    .getByRole("list", { name: "Companies" })
    .getByRole("button", { name: "Microsoft" })
    .click();
  const target = page.getByRole("region", { name: "Microsoft" });
  await expect(target.getByText("Your target")).toBeVisible();
  await expect(target.getByText("Data structures and algorithms").first()).toBeVisible();
  // Finding a company narrows the cards.
  await page.getByLabel("Find a company or role").fill("UI engineer");
  await expect(page.getByRole("button", { name: /^Flipkart UI engineer/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Amazon SDE 1/ })).toHaveCount(0);
  await page.getByLabel("Find a company or role").fill("");
  await target.getByRole("button", { name: "Start the journey" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Microsoft/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The skills it looks for" })).toBeVisible();
  // Practice opens every round; the assessment is the same one, without a clock or a mark.
  await expect(page.getByRole("link", { name: "Practise the assessment" })).toHaveAttribute(
    "href",
    /test=try-oa-microsoft-sde/,
  );
  await page.waitForTimeout(800);
  await expectAccessible(page, "journey");
  await expectNoSpill(page, "journey");

  // Witty interviews: a thin answer is marked, hints are there, and the report scores the rubric.
  await page.getByRole("button", { name: "Practise with Witty" }).first().click();
  const studio = page.getByRole("dialog", { name: /Practice interview/ });
  await expect(studio.getByText(/Your camera is only shown to you/)).toBeVisible();
  await page.waitForTimeout(500);
  await expectAccessible(page, "interview lobby");
  await studio.getByRole("button", { name: "Start practising" }).click();
  const answer = studio.getByLabel("Your answer");
  await studio.getByRole("button", { name: "Give me a hint" }).click();
  await expect(studio.getByText("Hint 1")).toBeVisible();
  // On a phone the hint is on the question's side; the answer is written on the other.
  const talk = studio.getByRole("button", { name: "Conversation" });
  if (await talk.isVisible()) await talk.click();
  await answer.fill("I would use a loop over all of the numbers");
  await studio.getByRole("button", { name: "Send my answer" }).click();
  const feedback = studio.getByRole("region", { name: "Feedback" });
  await expect(feedback.getByText(/of 10/)).toBeVisible();
  await expect(feedback.getByText(/Witty would ask next/)).toBeVisible();
  await feedback.getByRole("button", { name: "Show a good answer" }).click();
  await expect(feedback.getByText("A good answer", { exact: true })).toBeVisible();
  await expectAccessible(page, "interview feedback");
  await feedback.getByRole("button", { name: "Try this one again" }).click();
  await answer.fill(
    "First I would try every pair with two loops, which is quadratic. Then a hash map of the numbers seen makes it linear, O(n), because one lookup replaces the inner loop.",
  );
  // Pasting into an answer is refused, and noted in the report.
  await answer.evaluate((element) =>
    element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true })),
  );
  await expect(studio.getByText(/Pasting is off in interviews/)).toBeVisible();
  await studio.getByRole("button", { name: "Send my answer" }).click();
  await expect(feedback.getByText("Right", { exact: true })).toBeVisible();
  // The second question is solved in the editor, with tests.
  await feedback.getByRole("button", { name: "Next question" }).click();
  // Witty hands over and goes quiet; the problem and the editor take the whole screen.
  await studio
    .getByRole("button", { name: /^(?:Open the editor|Start now)$/ })
    .filter({ visible: true })
    .click();
  const work = studio.getByRole("region", { name: "Coding round" });
  await expect(work.getByRole("heading", { name: "Constraints" })).toBeVisible();
  await expect(work.getByRole("timer")).toBeVisible();
  await expect(studio.getByLabel("Your answer")).toHaveCount(0);
  await expectAccessible(page, "coding round");
  await work.getByRole("button", { name: "Submit", exact: true }).click();
  const verdict = work.getByRole("alertdialog");
  await expect(verdict.getByText(/\d+ of \d+ tests pass/)).toBeVisible({ timeout: 60_000 });
  await verdict.getByRole("button", { name: "Keep working" }).click();
  await work.getByRole("button", { name: "Submit", exact: true }).click();
  await verdict.getByRole("button", { name: /go back to Witty/ }).click();
  await expect(studio.getByText(/^Welcome back\./)).toBeAttached();
  await studio.getByRole("button", { name: "End", exact: true }).click();
  await studio.getByRole("button", { name: "End it" }).click();
  await expect(studio.getByText("The same four lines for everybody")).toBeVisible();
  await expect(studio.getByText(/Pasting into an answer was tried: 1/)).toBeVisible();
  for (const line of ["Problem solving", "Communication", "Depth", "Judgment"]) {
    await expect(studio.getByText(line, { exact: true })).toBeVisible();
  }
  await page.waitForTimeout(600);
  await expectAccessible(page, "interview report");
  await studio.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText(/Best in practice \d+/).first()).toBeVisible();

  // The real process: nothing but the timed assessment is open until it's passed.
  await page.getByRole("tab", { name: /Real process/ }).click();
  await expect(page.getByRole("link", { name: "Take the timed assessment" })).toHaveAttribute(
    "href",
    /test=oa-microsoft-sde/,
  );
  await expect(page.getByText("Opens when you've passed round 1").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Start the interview" })).toHaveCount(0);
  await expectAccessible(page, "the real process");
  await page.getByRole("tab", { name: /Practice/ }).click();

  // A project zip is read in the browser and turned into questions about it.
  await page
    .getByLabel(/Choose your project/)
    .first()
    .setInputFiles({
      name: "notes-app.zip",
      mimeType: "application/zip",
      buffer: storedZip({
        "notes-app/package.json": JSON.stringify({ dependencies: { express: "4", mongoose: "8" } }),
        "notes-app/routes/notes.js":
          "const notes = await Note.find();\nrouter.get('/notes', list);\n",
        "notes-app/README.md": "# Notes",
      }),
    });
  await expect(page.getByText(/notes-app: \d+ files/)).toBeVisible();
  await page.getByRole("button", { name: "Practise with Witty" }).last().click();
  await expect(studio.getByRole("heading", { name: /your project, notes-app/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test("a company's online assessment runs in the timed test room", async ({ page }, testInfo) => {
  await page.goto("/learn/?test=oa-microsoft-sde");
  await expect(page.getByRole("heading", { name: /Microsoft online assessment/ })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/3 questions/)).toBeVisible();
  await expectAccessible(page, "assessment rules");
  if (testInfo.project.name !== "desktop-chromium") {
    // Like every test, it needs a laptop or a tablet held sideways.
    await expect(page.getByText(/Tests need a laptop/)).toBeVisible();
    return;
  }
  // The questions come from the practice bank, with no hints and Witty off; it submits and scores.
  await page.getByRole("button", { name: "Start the test" }).click();
  await expect(
    page
      .getByRole("heading", { name: "Two sum" })
      .or(page.getByText(/Question 1 of 3/))
      .first(),
  ).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "Submit the test" }).click();
  await page
    .getByRole("dialog", { name: "Submit the test?" })
    .getByRole("button", { name: "Submit" })
    .click();
  await expect(page.getByText(/0 of \d+ points|Not passed|0%/).first()).toBeVisible({
    timeout: 30_000,
  });
});

test("the AI agent round is offered on the AI interview page and opens as a 45-minute test", async ({
  page,
}) => {
  await page.goto("/ai/?tab=interview");
  const round = page.getByRole("link", { name: "Take the 45-minute round" });
  // The AI page asks its questions first for a new student; the link is on the interview tab.
  if (await round.isVisible().catch(() => false)) {
    await expect(round).toHaveAttribute("href", /test=oa-ai-agent-round/);
  }
  await page.goto("/learn/?test=oa-ai-agent-round");
  await expect(page.getByRole("heading", { name: "AI agent round" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText(/45 minutes/)).toBeVisible();
  await expectAccessible(page, "agent round rules");
});

test("each role has an interview of its own", async ({ page }) => {
  await page.goto("/dashboard/?tab=hiring&view=interview");
  const plan = page.getByRole("list").filter({ hasText: "Introduction" });
  await expect(plan.getByText("Repository round")).toBeVisible();
  await expect(plan.getByText("SQL round", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Back-end developer" }).click();
  await expect(plan.getByText("SQL round", { exact: false }).first()).toBeVisible();
  await page.waitForTimeout(500);
  await expectAccessible(page, "interview set-up");
  await expectNoSpill(page, "interview set-up");
  // An advert's title changes the role.
  await page
    .getByLabel("The job, if you have one in mind")
    .fill("Front-end Developer\nWe need React, accessibility and good taste.");
  await expect(page.getByRole("heading", { name: "Front-end Developer" })).toBeVisible();
  await expect(plan.getByText("Component design")).toBeVisible();
});
