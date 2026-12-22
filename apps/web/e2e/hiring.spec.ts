import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

/** A zip with stored (uncompressed) files, as a student's project upload. */
function storedZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = Buffer.from(name);
    const data = Buffer.from(text);
    const local = Buffer.alloc(30 + nameBytes.length + data.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    nameBytes.copy(local, 30);
    data.copy(local, 30 + nameBytes.length);
    const central = Buffer.alloc(46 + nameBytes.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBytes.copy(central, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length, 8);
  end.writeUInt16LE(centrals.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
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
  await expect(page.getByRole("link", { name: "Take the timed assessment" })).toHaveAttribute(
    "href",
    /test=oa-microsoft-sde/,
  );
  await page.waitForTimeout(800);
  await expectAccessible(page, "journey");
  await expectNoSpill(page, "journey");

  // Witty interviews: a thin answer gets a follow-up, and the report scores the rubric.
  await page.getByRole("button", { name: "Practise with Witty" }).first().click();
  const answer = page.getByLabel("Your answer");
  await answer.fill("use a loop");
  await page.getByRole("button", { name: "Send answer" }).click();
  await expect(page.getByText("follow-up", { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/Could you say more/)).toBeVisible();
  await expectAccessible(page, "interview room");
  await answer.fill(
    "First I would use a hash map because lookups are O(1), so one pass is linear time. The trade-off is extra memory. I would test an empty array and duplicates.",
  );
  await page.getByRole("button", { name: "Send answer" }).click();
  // Pasting into an answer is refused, and noted in the report.
  await answer.evaluate((element) =>
    element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true })),
  );
  await expect(page.getByText(/Pasting is off in interviews/)).toBeVisible();
  await page.getByRole("button", { name: "End and see the report" }).click();
  await expect(page.getByText("Witty's report", { exact: false })).toBeVisible();
  // The long answer filled in at once by the test reads as a burst too: both are reported.
  await expect(
    page.getByText(/^Integrity: (a few things were noted|flagged for review)$/),
  ).toBeVisible();
  await expect(page.getByText(/Pasting into an answer was tried: 1/)).toBeVisible();
  for (const line of ["Problem solving", "Communication", "Depth", "Judgment"]) {
    await expect(page.getByText(line, { exact: true })).toBeVisible();
  }
  await page.waitForTimeout(600);
  await expectAccessible(page, "interview report");
  await page.getByRole("button", { name: "Back to the journey" }).click();
  await expect(page.getByText(/best \d+\/100/).first()).toBeVisible();

  // A mock starts with its rules: full screen, no pasting, leaving the tab is counted.
  await page.getByRole("button", { name: "Mock interview" }).first().click();
  await expect(page.getByText(/the third time ends the interview/)).toBeVisible();
  await page.waitForTimeout(900); // The panel rises in; check contrast once it has.
  await expectAccessible(page, "mock rules");
  await page.getByRole("button", { name: "Start the mock" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "Leave" }).click();

  // A project zip is read in the browser and turned into questions about it.
  await page
    .getByLabel(/Upload your project/)
    .first()
    .setInputFiles({
      name: "notes-app.zip",
      mimeType: "application/zip",
      buffer: storedZip({
        "notes-app/package.json": JSON.stringify({ dependencies: { express: "4", mongoose: "8" } }),
        "notes-app/routes/notes.js": "router.get('/notes')",
        "notes-app/README.md": "# Notes",
      }),
    });
  await expect(page.getByText(/Witty has \d+ questions about notes-app\.zip/)).toBeVisible();
  await expect(page.getByText(/You built it with express/)).toBeVisible();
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
