import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The workspace in the preview build (no API: content from the bundle, progress in this browser).
 * A student reads a lesson, answers its checks, finishes it and moves on; finds their way with the
 * course map by keyboard; and the whole thing passes WCAG 2.2 AA in both themes.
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

const skipTour = (page: Page) =>
  page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // The sandboxed frames that run code have no storage.
    }
  });

/** Witty waits behind its button until a student asks for it. */
async function openWitty(page: Page) {
  const button = page.getByRole("button", { name: "Ask Witty", exact: true });
  if (await button.isVisible()) await button.click();
}

test("a new student gets the tour, and it doesn't come back once skipped", async ({ page }) => {
  await page.goto("/learn/");
  const tour = page.getByRole("dialog", { name: "Your course map" });
  await expect(tour).toBeVisible();
  await page.getByRole("button", { name: "Skip the tour" }).click();
  await expect(tour).toBeHidden();
  await page.reload();
  await expect(page.locator("#lesson-title")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`a student reads a lesson, answers its checks and moves on (${colorScheme})`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await skipTour(page);
    const problems = collectProblems(page);
    // The chapter comes first for a new student; this lesson has code and questions.
    await page.goto("/learn/?lesson=html-1-1");
    const title = page.locator("#lesson-title");
    await expect(title).toHaveText("What a web page is made of");
    // The lesson's code runs once as it opens: scan after that, not while Run is dimmed mid-run.
    const status = page.getByText("Ran cleanly");
    // Phones show the lesson first and the editor on its own tab, with no status bar in view.
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      await expect(status).toBeVisible({ timeout: 30_000 });
    }
    await expectAccessible(page, "lesson");

    const finish = page.getByRole("button", { name: "Finish lesson" });
    await expect(finish).toBeDisabled();
    const check = page.getByRole("group", { name: "Check your understanding" }).first();
    await check.scrollIntoViewIfNeeded();
    // A wrong answer explains nothing away; the right one says why.
    await check.getByText("Hi", { exact: true }).click();
    await expect(check.getByText("Not quite.")).toBeVisible();
    await check.getByText("</p>", { exact: true }).click();
    await expect(check.getByText("Right.")).toBeVisible();
    await expect(page.getByText(/^Answer .*quick checks? to finish\.$/)).toBeVisible();
    // The chapter asks more: try each answer until it's right.
    const checks = page.getByRole("group", { name: "Check your understanding" });
    for (let index = 1; index < (await checks.count()); index += 1) {
      const options = checks.nth(index).locator("label");
      for (let option = 0; option < (await options.count()); option += 1) {
        await options.nth(option).click();
        await expect(checks.nth(index).getByText(/^(Not quite|Right)\./)).toBeVisible();
        if (await checks.nth(index).getByText("Right.").isVisible()) break;
      }
    }
    await finish.click();
    await expect(page.getByText("Lesson done.")).toBeVisible();
    await page.getByRole("button", { name: /^Next:/ }).click();
    await expect(title).toHaveText("The boilerplate every page starts with");
    await expect(page).toHaveURL(/\?lesson=html-1-2$/);
    await expectAccessible(page, "second lesson");

    // Progress stays in this browser.
    await page.reload();
    await page.getByRole("button", { name: "Open the course map" }).click();
    await expect(
      page
        .getByRole("dialog", { name: "Your courses" })
        .getByRole("button", { name: /What a web page is made of.*\(done\)/ }),
    ).toBeVisible();
    await expectAccessible(page, "course map");
    expect(problems).toEqual([]);
  });
}

test("the course map works by keyboard and closes with Escape", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "Keyboard use on desktops and tablets");
  await skipTour(page);
  await page.goto("/learn/?lesson=html-1-1");
  await expect(page.locator("#lesson-title")).toBeVisible();
  const menu = page.getByRole("button", { name: "Open the course map" });
  await menu.focus();
  await page.keyboard.press("Enter");
  const map = page.getByRole("dialog", { name: "Your courses" });
  await expect(map).toBeVisible();
  await expect(map.getByRole("button", { name: "What a web page is made of" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(map).toBeHidden();
  await menu.click();
  await map.getByRole("button", { name: /Headings make an outline/ }).click();
  await expect(map).toBeHidden();
  await expect(page.locator("#lesson-title")).toHaveText("Headings make an outline");
  await expect(page.locator("#lesson-title")).toBeFocused();
});

test("a task can be tried before its lessons, and the lessons are suggested first", async ({
  page,
}) => {
  await skipTour(page);
  await page.goto("/learn/?task=html-1-easy");
  await expect(page.locator("#task-title")).toBeVisible();
  await expect(page.getByText("We suggest the lessons first.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Open the lesson" })).toBeVisible();
  // Nothing is locked: the editor is there, ready to type in (on a phone, under the Code tab).
  const codeTab = page.getByRole("button", { name: "Code", exact: true });
  if (await codeTab.isVisible()) await codeTab.click();
  await expect(page.getByRole("button", { name: /^Run/ })).toBeEnabled();
});

test("an unknown lesson says so and offers to try again", async ({ page }) => {
  await skipTour(page);
  await page.goto("/learn/?lesson=html-9-9");
  // The editor has empty alerts of its own once it has loaded.
  await expect(page.getByRole("alert").filter({ hasText: "doesn't exist" })).toBeVisible();
});

/** Types into the code editor at a person's pace (Monaco drops keys typed faster than anyone can). */
async function typeCode(page: Page, text: string) {
  const editor = page.locator("[data-editor=monaco]");
  await expect(editor.locator(".view-lines")).toBeVisible({ timeout: 30_000 });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  // A very fast person, not a machine: at 20 ms a key the editor's own line reader falls behind
  // and leaves out closing brackets now and then. From 45 ms on it never does.
  await page.keyboard.type(text, { delay: 45 });
}

const pageFrame = (page: Page) =>
  page.frameLocator('iframe[title="Your page"]').frameLocator('iframe[title="Your page"]');

const doneLessons = (page: Page, lessons: string[]) =>
  page.addInitScript((ids) => {
    try {
      localStorage.setItem("witness-tour-done", "1");
      // Only on the first visit: a reload keeps what the test saved.
      if (!localStorage.getItem("witness-demo-progress")) {
        localStorage.setItem(
          "witness-demo-progress",
          JSON.stringify({ lessons: ids, tasks: {}, drafts: {} }),
        );
      }
    } catch {
      // The sandboxed frames have no storage.
    }
  }, lessons);

test.describe("writing and running code", () => {
  test.skip(({ isMobile }) => isMobile, "Tasks need a laptop or tablet; phones get lessons");

  test("a student writes a page, sees it as they type, and sees what its script prints", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await doneLessons(page, []);
    await page.goto("/learn/?lesson=html-1-1");
    await page.getByRole("button", { name: "Start in the editor" }).click();
    await typeCode(page, "<h1>Hello, Witness</h1>");
    await expect(pageFrame(page).getByRole("heading", { name: "Hello, Witness" })).toBeVisible();
    await page.keyboard.type("\n<script>\nconsole.log('made by me');\n</script>", { delay: 45 });
    await page.getByRole("button", { name: /^Run/ }).click();
    await expect(page.getByRole("tab", { name: /Console/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(
      page.getByRole("tabpanel", { name: "Console" }).getByText("made by me", { exact: true }),
    ).toBeVisible();
    // The message says where it came from, and clicking that goes to the line.
    await expect(page.getByRole("button", { name: "index.html:3" })).toBeVisible();
  });

  test("a student solves a task's visible tests, and the work is saved", async ({ page }) => {
    test.setTimeout(90_000);
    await doneLessons(page, ["js-1-1", "js-1-2"]);
    await page.goto("/learn/?task=js-1-medium");
    await typeCode(page, "function area(width, height) {\nreturn width + height;");
    await page.getByRole("button", { name: /^Run/ }).click();
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("0/2");
    await expect(page.getByText("Expected").first()).toBeVisible();
    await typeCode(page, "function area(width, height) {\nreturn width * height;");
    await page.keyboard.press("ControlOrMeta+Enter");
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("2/2");
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.locator("[data-editor=monaco] .view-lines")).toContainText("width * height", {
      timeout: 30_000,
    });
  });

  test("a student builds a project from an empty editor: folders, files, linked pages", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const problems = collectProblems(page);
    await doneLessons(page, ["html-3-1", "html-3-2"]);
    await page.goto("/learn/?task=html-3-project");
    await expect(page.getByText("Your project is empty")).toBeVisible();
    const make = async (path: string) => {
      await page.getByRole("button", { name: "New file" }).click();
      await page.getByLabel("File path").fill(path);
      await page.getByRole("button", { name: "Make it" }).click();
      await expect(page.getByRole("tab", { name: path })).toHaveAttribute("aria-selected", "true");
    };
    // A path that isn't a file name is refused, with how to write one.
    await page.getByRole("button", { name: "New file" }).click();
    await page.getByLabel("File path").fill("../secret.txt");
    await page.getByRole("button", { name: "Make it" }).click();
    await expect(page.getByRole("alert")).toContainText("like pages/about.html");
    await page.getByRole("button", { name: "New file" }).click();

    await make("index.html");
    await typeCode(page, '<h1>My portfolio</h1>\n<a href="pages/projects.html">My projects</a>');
    await make("pages/projects.html");
    await typeCode(page, '<h1>Projects</h1>\n<a href="../index.html">Home</a>');
    await page.getByRole("button", { name: /^Run/ }).click();
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("4/4");
    // Links between the student's own pages open them in the preview.
    await page.getByRole("tab", { name: "Preview" }).click();
    await pageFrame(page).getByRole("link", { name: "My projects" }).click();
    await expect(pageFrame(page).getByRole("heading", { name: "Projects" })).toBeVisible();
    await pageFrame(page).getByRole("link", { name: "Home" }).click();
    await expect(pageFrame(page).getByRole("heading", { name: "My portfolio" })).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("a loop that never ends is stopped, and the page stays usable", async ({ page }) => {
    test.setTimeout(90_000);
    await doneLessons(page, ["js-1-1", "js-1-2"]);
    await page.goto("/learn/?task=js-1-easy");
    await typeCode(page, "let i = 0;\nwhile (true) {\ni = i + 1;");
    await page.getByRole("button", { name: /^Run/ }).click();
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("0/1", {
      timeout: 15_000,
    });
    await page.getByRole("tab", { name: /Console/ }).click();
    // Witty may say it too; the console's own line is the one that counts here.
    await expect(
      page.getByRole("tabpanel", { name: /Console/ }).getByText(/ran for too long/),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Run/ })).toBeEnabled();
  });

  test("pasting into a task is refused, with a reason", async ({ page }) => {
    test.setTimeout(60_000);
    await doneLessons(page, ["js-1-1", "js-1-2"]);
    await page.goto("/learn/?task=js-1-easy");
    const editor = page.locator("[data-editor=monaco]");
    await expect(editor.locator(".view-lines")).toBeVisible({ timeout: 30_000 });
    await editor.click();
    await editor.evaluate((element) => {
      const data = new DataTransfer();
      data.setData("text/plain", "console.log('copied');");
      const target = element.querySelector("textarea, .native-edit-context") ?? element;
      target.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    });
    await expect(page.getByText("Pasting is off in tasks.")).toBeVisible();
    await expect(editor.locator(".view-lines")).not.toContainText("copied");
  });

  test("a student takes a hint, submits, replays to the difference, then solves it", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await doneLessons(page, ["js-1-1", "js-1-2"]);
    await page.goto("/learn/?task=js-1-easy");
    await typeCode(page, 'console.log("Namaste, Witness");\nconsole.log("Let\'s code.");');

    await page.getByRole("button", { name: /^Hint/ }).click();
    const ask = page.getByRole("dialog", { name: "Take a hint?" });
    await expect(ask).toContainText("10%");
    await ask.getByRole("button", { name: "Take the hint" }).click();
    await expect(page.getByRole("heading", { name: "Hints you took" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hint (2 left)" })).toBeVisible();

    await page.getByRole("button", { name: "Submit", exact: true }).click();
    const confirm = page.getByRole("dialog", { name: "Submit for grading?" });
    await expect(confirm).toContainText("no flowchart yet");
    await confirm.getByRole("button", { name: "Submit" }).click();
    // The submissions page opens with the verdict, the chart and the past submissions.
    const judged = page.getByRole("dialog", { name: "Two lines" });
    await expect(judged.getByText("Wrong answer").first()).toBeVisible({ timeout: 20_000 });
    await expect(judged.getByRole("heading", { name: "Past submissions" })).toBeVisible();
    await expect(
      judged.getByRole("button", { name: /^Submission 1: #1 Wrong answer/ }),
    ).toBeVisible();
    await expect(judged.getByRole("heading", { name: "Submitted code" })).toBeVisible();
    await expect(judged.locator("pre")).toContainText("Namaste, Witness");
    // Witty's review says what to fix first, and each failed test says what it likely means.
    await expect(judged.getByRole("heading", { name: "Witty's review" })).toBeVisible();
    await expect(judged.getByRole("heading", { name: "Your progress over time" })).toBeVisible();
    await expect(judged.getByRole("button", { name: /^Skip to next/ })).toBeVisible();
    await page.waitForTimeout(1000);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/submit-fail.png` });
    await expectAccessible(page, "submission page, wrong answer");
    await judged.getByRole("button", { name: "Back to code" }).click();
    await expect(page.getByRole("heading", { name: "Not yet: some tests failed" })).toBeVisible();

    await page.getByRole("tab", { name: "Simulation" }).click();
    await page.getByRole("button", { name: "Jump to the mistake" }).click();
    // The replay studio: code, what happened, and the output beside what was expected.
    const studio = page.getByRole("dialog", { name: "Simulation: Two lines" });
    await expect(studio.getByRole("region", { name: "Code" })).toBeVisible();
    await expect(
      studio.getByText("Line 1 printed “Namaste, Witness” where “Namaste, Witness!” was expected."),
    ).toBeVisible();
    await expect(studio.getByText("Your run", { exact: true })).toBeVisible();
    await expect(studio.getByText("What should happen", { exact: true })).toBeVisible();
    await studio.getByRole("tab", { name: "Output", exact: true }).click();
    await expect(studio.getByText("Console so far")).toBeVisible();
    await studio.getByRole("button", { name: "Next step" }).click();
    await expect(studio.getByText(/^Step 2 of/)).toBeVisible();
    await studio.getByRole("button", { name: "First step" }).click();
    await expect(studio.getByText(/^Step 1 of/)).toBeVisible();
    await page.waitForTimeout(600);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/replay.png` });
    await expectAccessible(page, "replay studio");
    await page.keyboard.press("Escape");
    await expect(studio).toBeHidden();

    await typeCode(page, 'console.log("Namaste, Witness!");\nconsole.log("Let\'s code.");');
    await page.getByRole("button", { name: "Submit", exact: true }).click();
    await page
      .getByRole("dialog", { name: "Submit for grading?" })
      .getByRole("button", { name: "Submit" })
      .click();
    // 100 points, less the flowchart's 20 (none drawn) and 10% for the hint.
    await expect(
      page.getByRole("dialog", { name: "Two lines" }).getByText("Accepted").first(),
    ).toBeVisible({
      timeout: 20_000,
    });
    await expect(judged.getByRole("button", { name: /^Next question/ }).first()).toBeVisible();
    await expect(judged.getByLabel("Time on this question")).toBeVisible();
    await page.waitForTimeout(1200);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/submit-pass.png` });
    await expectAccessible(page, "submission page, accepted");
    // Both attempts are listed, newest first, and the older one opens with its own code.
    await expect(judged.getByText("Attempts")).toBeVisible();
    await judged.getByRole("button", { name: /^Submission 1:/ }).click();
    await expect(judged.getByText("Attempt 1")).toBeVisible();
    await expect(judged.locator("pre")).toContainText('"Namaste, Witness"');
    await judged.getByRole("button", { name: "Back to code" }).click();
    await expect(page.getByRole("heading", { name: "Solved: 70 of 100 points" })).toBeVisible();
  });

  test("resting the pointer on a word for two seconds explains it in a card", async ({ page }) => {
    test.setTimeout(90_000);
    await doneLessons(page, []);
    await page.goto("/learn/?lesson=js-1-1");
    await page.getByRole("button", { name: "Start in the editor" }).click();
    await typeCode(page, "const total = 199;\nconsole.log(total);");
    const line = page.locator("[data-editor=monaco] .view-line").nth(1);
    const log = line.locator("span span").filter({ hasText: "log" }).first();
    const box = await log.boundingBox();
    if (!box) throw new Error("No word to rest on");
    await page.mouse.move(box.x + 4, box.y + box.height / 2);
    // Nothing at once: the card waits for the pointer to rest.
    await page.waitForTimeout(800);
    await expect(page.getByRole("status").filter({ hasText: "Prints values" })).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Prints values" })).toBeVisible({
      timeout: 4000,
    });
    // A name the student made says where it was made.
    const total = line.locator("span span").filter({ hasText: "total" }).first();
    const at = await total.boundingBox();
    if (!at) throw new Error("No name to rest on");
    await page.mouse.move(at.x + 4, at.y + at.height / 2);
    await expect(
      page.getByRole("status").filter({ hasText: "A variable you made on line 1" }),
    ).toBeVisible({ timeout: 4000 });
    await page.mouse.move(5, 5);
    await expect(page.getByRole("status").filter({ hasText: "A variable you made" })).toHaveCount(
      0,
    );
  });

  test("Witty writes CSS into style.css, and that file opens", async ({ page }) => {
    test.setTimeout(90_000);
    await doneLessons(page, []);
    await page.goto("/learn/?lesson=css-3-1");
    await page.getByRole("button", { name: "Start in the editor" }).click();
    await expect(page.locator("[data-editor=monaco] .view-lines")).toBeVisible({ timeout: 30_000 });
    await openWitty(page);
    await page.getByRole("button", { name: "Make a centred column" }).click();
    await expect(page.getByRole("tab", { name: "style.css" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator("[data-editor=monaco] .view-lines")).toContainText("margin: 0 auto");
    await expect(page.locator(".editor-line-witty")).toHaveCount(4);
  });

  test("Witty writes with the student in a lesson, and only hints in a task before submitting", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await doneLessons(page, ["js-1-1", "js-1-2"]);
    await page.goto("/learn/?lesson=html-1-1");
    await page.getByRole("button", { name: "Start in the editor" }).click();
    await expect(page.locator("[data-editor=monaco] .view-lines")).toBeVisible({ timeout: 30_000 });
    await openWitty(page);
    const ask = page.getByLabel("Ask Witty");
    await ask.fill("please add a numbered list");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(
      page
        .getByRole("list", { name: "Conversation with Witty" })
        .getByText("Added a numbered list"),
    ).toBeVisible();
    await expect(page.locator(".editor-line-witty")).toHaveCount(4);
    await expect(pageFrame(page).getByText("First step")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.locator("[data-editor=monaco] .view-lines")).not.toContainText("First step");

    await page.goto("/learn/?task=js-1-medium");
    await typeCode(page, "function area(width, height) {\nreturn widht * height;");
    await page.getByRole("button", { name: /^Run/ }).click();
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("0/2");
    await openWitty(page);
    await page.getByLabel("Ask Witty").fill("write the code for me");
    await page.keyboard.press("Enter");
    await expect(
      page.getByText("I can't write code for a task before you submit it"),
    ).toBeVisible();
    await page.getByLabel("Ask Witty").fill("why is there an error?");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("listitem").filter({ hasText: "You declared width" }),
    ).toBeVisible();
    await expect(page.locator(".editor-line-witty")).toHaveCount(0);
  });

  test("ghost text finishes lines in a lesson, never in a task, and a click explains syntax", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await skipTour(page);
    await page.goto("/learn/?lesson=html-1-1");
    await page.getByRole("button", { name: "Start in the editor" }).click();
    await typeCode(page, "<h1>He");
    // The ghost finishes the line from the lesson's own example; Tab takes it.
    await expect(
      page.locator("[data-editor=monaco] [class*=ghost-text-decoration]").first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    await page.keyboard.press("Tab");
    await expect(page.locator("[data-editor=monaco] .view-lines")).toContainText(
      "<h1>Hello, world</h1>",
    );
    // Clicking a tag name says what it is.
    await page.locator("[data-editor=monaco] .view-line span", { hasText: /^h1$/ }).first().click();
    const card = page.getByRole("status").filter({ hasText: "main heading" });
    await expect(card).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();

    // In a task there is no ghost text: the student writes every line.
    await page.goto("/learn/?task=js-1-medium");
    await typeCode(page, "console.log(width");
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-editor=monaco] [class*=ghost-text-decoration]")).toHaveCount(
      0,
    );
    // Syntax explanations still work there: they explain, they don't solve.
    await page
      .locator("[data-editor=monaco] .view-line span", { hasText: /^console$/ })
      .first()
      .click();
    await expect(page.getByRole("status").filter({ hasText: "developer console" })).toBeVisible();
  });

  test("Witty watches the code: one line written, it says whether that line is right", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await skipTour(page);
    await page.goto("/learn/?task=js-2-medium");
    // The editor closes the brace itself.
    await typeCode(page, "function largest(a, b, c) {\nlet best = a;");
    await openWitty(page);
    await page.getByRole("button", { name: "Is my code right so far?" }).click();
    const talk = page.getByRole("list", { name: "Conversation with Witty" });
    await expect(talk.getByText(/looks fine as far as it goes/)).toBeVisible();
    // A renamed function is caught before any run.
    await typeCode(page, "function biggest(a, b, c) {\nreturn a;");
    await page.getByRole("button", { name: "Is my code right so far?" }).click();
    await expect(talk.getByText(/The tests call `largest`|The tests call largest/)).toBeVisible();
  });

  test("the shortcuts open with ? and close with Escape", async ({ page }) => {
    await doneLessons(page, []);
    await page.goto("/learn/?lesson=html-1-1");
    await expect(page.locator("#lesson-title")).toBeVisible();
    await page.locator("body").press("?");
    const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

test.describe("placement: skipping what a student knows", () => {
  test.skip(({ isMobile }) => isMobile, "Tests need a laptop or a tablet");

  const knows = (page: Page, level: string) =>
    page.addInitScript((webLevel) => {
      try {
        localStorage.setItem("witness-tour-done", "1");
        sessionStorage.setItem("witness-demo-web-level", webLevel);
      } catch {
        // The sandboxed frames that run code have no storage.
      }
    }, level);

  test("a student new to the web isn't offered any", async ({ page }) => {
    await knows(page, "new");
    await page.goto("/learn/");
    await expect(page.locator("#lesson-title")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("the offer can wait, or be put away for good", async ({ page }) => {
    const problems = collectProblems(page);
    await knows(page, "html_css");
    await page.goto("/learn/");
    const offer = page.getByRole("dialog", { name: "Skip what you already know" });
    await expect(offer).toBeVisible();
    await expect(offer.getByRole("button", { name: "Take the test" })).toHaveCount(2);
    await expectAccessible(page, "placement offer");
    await offer.getByRole("button", { name: "Decide later" }).click();
    await expect(offer).toBeHidden();
    await page.reload();
    await expect(page.locator("#lesson-title, #task-title")).toBeVisible();
    await expect(offer).toBeHidden();
    // A new visit asks again, until they decide.
    await page.evaluate(() => sessionStorage.removeItem("witness-placement-later"));
    await page.reload();
    await offer.getByRole("button", { name: "Start me from the beginning" }).click();
    await expect(offer).toBeHidden();
    await page.evaluate(() => sessionStorage.removeItem("witness-placement-later"));
    await page.reload();
    await expect(page.locator("#lesson-title, #task-title")).toBeVisible();
    await expect(offer).toBeHidden();
    // The tests are still in the course map.
    await page.getByRole("button", { name: "Open the course map" }).click();
    await expect(page.getByRole("button", { name: /Placement test/ }).first()).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("a placement test shows where the student starts, and the course map shows what's skipped", async ({
    page,
  }) => {
    await knows(page, "html_css");
    // An earlier placement skipped HTML's first two modules.
    await page.addInitScript(() => {
      try {
        if (!localStorage.getItem("witness-demo-placements"))
          localStorage.setItem(
            "witness-demo-placements",
            JSON.stringify({
              html: {
                declined: false,
                testedOut: false,
                skippedModules: ["html-1", "html-2"],
                score: { points: 400, max: 1000 },
              },
            }),
          );
      } catch {
        // No storage in the code frames.
      }
    });
    await page.goto("/learn/");
    const offer = page.getByRole("dialog", { name: "Skip what you already know" });
    await expect(offer.getByRole("button", { name: "Take the test" })).toHaveCount(1);
    await offer.getByRole("button", { name: "Take the test" }).click();
    await expect(page.getByRole("heading", { name: "CSS placement test" })).toBeVisible();
    await expect(page.getByText("One question for each CSS Foundation module.")).toBeVisible();
    await page.getByRole("button", { name: "Start the test" }).click();
    await page.getByRole("button", { name: "Submit the test" }).click();
    await page
      .getByRole("dialog", { name: "Submit the test?" })
      .getByRole("button", { name: "Submit" })
      .click();
    await expect(page.getByRole("heading", { name: "Placed: 0%" })).toBeVisible();
    await expect(page.getByText("You'll start CSS from the beginning.")).toBeVisible();
    await page.getByRole("button", { name: "Continue learning" }).click();
    // HTML's first two modules are skipped: the path starts at module 3. This student knows some
    // HTML, so they start with its task, and the lessons are a click away.
    await expect(page.getByRole("navigation", { name: "You are here" })).toContainText(
      "Links and images",
    );
    await page.getByRole("button", { name: "Open the course map" }).click();
    await expect(page.getByText("Skipped", { exact: true })).toHaveCount(2);
  });
});

test("a student learns Git by typing real commands in the lesson's terminal", async ({ page }) => {
  const problems = collectProblems(page);
  await skipTour(page);
  await page.goto("/learn/?lesson=git-1-1");
  await expect(page.locator("#lesson-title")).toHaveText("Git: snapshots of your project");
  const command = page.getByLabel("Command");
  for (const line of ["git init", "git status", "git add .", 'git commit -m "Add the home page"'])
    await command.fill(line).then(() => command.press("Enter"));
  await expect(page.getByRole("log", { name: "Terminal output" })).toContainText("(root-commit)");
  await expect(page.getByRole("status").filter({ hasText: "Done." })).toBeVisible();
  await expectAccessible(page, "git lesson");
  expect(problems).toEqual([]);
});

test("a student settles a merge conflict in the terminal, then pulls a teammate's work", async ({
  page,
}) => {
  const problems = collectProblems(page);
  await skipTour(page);
  await page.goto("/learn/?lesson=git-5-2");
  const command = page.getByLabel("Command");
  const log = page.getByRole("log", { name: "Terminal output" });
  const run = async (line: string) => {
    await command.fill(line);
    await command.press("Enter");
  };
  await run("git merge teal");
  await expect(log).toContainText("CONFLICT (content): Merge conflict in style.css");
  await run("git add style.css");
  await expect(log).toContainText("still has the");
  await run("git checkout --theirs style.css");
  await run("git add style.css");
  await run("git commit");
  await expect(page.getByRole("status").filter({ hasText: "Done." })).toBeVisible();

  // The second terminal of the team lesson: the push is refused until you pull.
  await page.goto("/learn/?lesson=git-6-1");
  const second = page.getByLabel("Command").nth(1);
  for (const line of ["git push", "git pull", "git push"]) {
    await second.fill(line);
    await second.press("Enter");
  }
  await expect(page.getByRole("log", { name: "Terminal output" }).nth(1)).toContainText(
    "fetch first",
  );
  await expect(page.getByRole("status").filter({ hasText: "Done." })).toBeVisible();
  await expectAccessible(page, "git team lesson");
  expect(problems).toEqual([]);
});

test("a function's simulation plays the test that failed, step by step", async ({ page }) => {
  await doneLessons(page, ["js-1-1"]);
  await page.goto("/learn/?task=js-3-medium");
  const codeTab = page.getByRole("button", { name: "Code", exact: true });
  if (await codeTab.isVisible()) await codeTab.click();
  await typeCode(
    page,
    "function sumTo(n) {\nlet total = 0;\nfor (let i = 1; i < n; i++) total += i;\nreturn total;",
  );
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("0/2");
  await page.getByRole("button", { name: "Simulate" }).click();
  const studio = page.getByRole("dialog", { name: "Simulation: Add them up" });
  await expect(studio.getByText(/^Step \d+ of|^1 of \d+|\/ ?\d+/).first()).toBeVisible();
  await expect(studio.getByText("There is nothing to play here")).toHaveCount(0);
});
