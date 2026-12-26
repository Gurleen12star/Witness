import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getLesson, getTask } from "@witness/content";
import { getSimPrivate } from "@witness/content/sims/private";
import { TASKS_PRIVATE } from "@witness/content/private";
import { expect, test, type Page } from "@playwright/test";

/*
 * The website against the real API and database. Runs only when both are up and the build points
 * at the API:
 *
 *   API (apps/api):  APP_ORIGIN=http://localhost:4173 API_ORIGIN=http://localhost:8787
 *                    MAIL_DIR=/tmp/witness-mail BREACH_CHECK=false pnpm dev
 *   Website:         VITE_AUTH_ENDPOINT=http://localhost:8787/auth pnpm build
 *   Test:            FULL_STACK_MAIL_DIR=/tmp/witness-mail FULL_STACK_API=http://localhost:8787 \
 *                    pnpm exec playwright test e2e/full-stack.spec.ts
 */
const MAIL_DIR = process.env.FULL_STACK_MAIL_DIR;
const API = process.env.FULL_STACK_API;
test.skip(!MAIL_DIR || !API, "Needs a running API: see the comment at the top of this file");
test.describe.configure({ mode: "serial" });

const email = `priya.${Date.now()}@college.edu`;
const PASSWORD = "loops-and-2026";
const NEW_PASSWORD = "fresh-start-2027";

/** The link in the newest email to an address with this subject, waiting for it to arrive. */
async function linkFrom(to: string, subject: string): Promise<string> {
  let found: string | undefined;
  await expect(async () => {
    const files = (await readdir(MAIL_DIR as string)).sort().reverse();
    for (const file of files) {
      const mail = JSON.parse(await readFile(join(MAIL_DIR as string, file), "utf8")) as {
        to: string;
        subject: string;
        text: string;
      };
      if (mail.to === to && mail.subject === subject) {
        found = /https?:\/\/\S+#token=[\w-]{43}/.exec(mail.text)?.[0];
        if (found) return;
      }
    }
    throw new Error(`No "${subject}" email to ${to} yet`);
  }).toPass({ timeout: 10_000 });
  return found as string;
}

/** Who the API says is signed in in this browser, or null. */
async function whoAmI(
  page: Page,
): Promise<{ email: string; profile: { description: string } } | null> {
  return page.evaluate(async (api) => {
    const response = await fetch(`${api}/auth/session`, { credentials: "include" });
    return response.ok ? ((await response.json()) as { user: never }).user : null;
  }, API as string);
}

test("a student signs up, confirms the email and is signed in", async ({ page }) => {
  await page.goto("/auth/");
  await page.getByLabel("Full name").fill("Priya Sharma");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Date of birth").fill("2004-05-17");
  await page.getByLabel("I am a").selectOption("college_student");
  await page.getByLabel("What are you studying?").selectOption("be_btech");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  expect(await whoAmI(page)).toBeNull();

  await page.goto(await linkFrom(email, "Confirm your email for Witness"));
  await expect(page.getByRole("heading", { name: "Welcome to Witness, Priya" })).toBeVisible();
  // The token left the address bar as soon as the page ran.
  expect(page.url()).not.toContain("token");
  const me = await whoAmI(page);
  expect(me?.email).toBe(email);
  expect(me?.profile.description).toBe("College student, B.E. or B.Tech");
});

test("the new student is sent to set up their learning, which is kept across visits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/start/");
  const question = page.getByRole("heading", { level: 1 });
  await expect(question).toHaveText("What are you here for?");
  await expect(page.getByText("Hi Priya.", { exact: false })).toBeVisible();

  const answer = async (name: RegExp, next: string) => {
    await page.getByRole("radio", { name }).click({ force: true });
    await expect(question).toHaveText(next);
  };
  await answer(/Start learning/, "Which track do you want to learn?");
  await answer(/Full stack web development/, "How much code have you written?");
  await answer(/None yet/, "How well do you know web development?");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  // Leaving and coming back picks up at the next question.
  await page.reload();
  await expect(question).toHaveText("How well do you know web development?");
  await answer(/New to it/, "What do you want from full stack?");
  await page.getByRole("checkbox", { name: /Get placed/ }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await answer(/Service companies/, "How do you like to learn?");
  await answer(/Code first/, "How much time can you give each day?");
  await answer(/1 hour/, "When do you want to finish?");
  await answer(/In 6 months/, "Your language and stack");
  await page.getByRole("radio", { name: /Decide for me/ }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("heading", { name: "How should we make your roadmap?" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /Plan it from my answers/ }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Priya, your workspace is ready" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Your stack" }).getByText("Java and Spring Boot"),
  ).toBeVisible();

  // The plan is the account's: it's there on the next visit.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Priya, your workspace is ready" })).toBeVisible();
  await expect(page.getByText("HTML, lecture 1: your first web page")).toBeVisible();
});

test("signing up again with the same email reveals nothing, and tells the owner", async ({
  page,
}) => {
  await page.goto("/auth/");
  await page.getByLabel("Full name").fill("Someone Else");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Date of birth").fill("2001-01-01");
  await page.getByLabel("I am a").selectOption("professional");
  await page.getByLabel("Do you work in tech?").selectOption("non_tech");
  await page.getByLabel("Your role").selectOption("marketing");
  await page.getByLabel("Password", { exact: true }).fill("another-2026");
  await page.getByLabel("Confirm password").fill("another-2026");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(async () => {
    const files = await readdir(MAIL_DIR as string);
    const subjects = await Promise.all(
      files.map(
        async (f) =>
          JSON.parse(await readFile(join(MAIL_DIR as string, f), "utf8")) as {
            to: string;
            subject: string;
          },
      ),
    );
    expect(
      subjects.some((m) => m.to === email && m.subject === "You already have a Witness account"),
    ).toBe(true);
  }).toPass({ timeout: 10_000 });
});

test("the student logs in, and a wrong password is explained on the field", async ({ page }) => {
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-my-password-1");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription(
    /don't match/,
  );

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard/");
  expect((await whoAmI(page))?.email).toBe(email);
});

test("a forgotten password is reset by email, and only the new one works", async ({ page }) => {
  await page.goto("/auth/?mode=login");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  await page.goto(await linkFrom(email, "Reset your Witness password"));
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Confirm new password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Your password is changed" })).toBeVisible();
  expect((await whoAmI(page))?.email).toBe(email);

  await page.context().clearCookies();
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription(
    /don't match/,
  );
  await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard/");
});

/* ------------------------------------------------------------------ Learning, against the API */

/** Logs in with the reset password and watches for anything that goes wrong on the way. */
async function signIn(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
  page.on("response", (response) => {
    if (response.url().startsWith(API as string) && response.status() >= 400) {
      problems.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
      // After the HFT track, problems would open in C++: these answers are in Python.
      localStorage.setItem("witness-solve-in", "python");
    } catch {
      // The sandboxed frames that run a student's page have no storage.
    }
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  // Logging in opens the track the student used last, whichever it was.
  await page.waitForURL((url) =>
    /^\/(?:dashboard|ai|data|dsa|fundamentals|hft)\/$/.test(url.pathname),
  );
  return problems;
}

/** Types an answer into the editor the way the browser checks do: one insert, no autoclosing. */
async function enter(page: Page, text: string, file?: string) {
  const editor = page.locator("[data-editor=monaco]");
  await expect(editor.locator(".view-lines")).toBeVisible({ timeout: 45_000 });
  if (file) {
    const slash = file.lastIndexOf("/");
    const named = slash < 0 ? file : `${file.slice(slash + 1)} in ${file.slice(0, slash)}`;
    const tab = page
      .getByRole("tab", { name: file, exact: true })
      .or(page.getByRole("tab", { name: named, exact: true }));
    if (await tab.count()) await tab.click();
    // A repo round's editor has tabs only for open files: the explorer opens the rest.
    else if (await page.getByRole("tree", { name: "Files" }).isVisible())
      await page.getByRole("tree", { name: "Files" }).getByTitle(file, { exact: true }).click();
    else if (await page.locator("#repo-file").isVisible())
      await page.locator("#repo-file").selectOption(file);
  }
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  // Line by line, taking back the indent the editor adds after Enter, so Python keeps its shape.
  for (const [n, line] of text.split("\n").entries()) {
    if (n > 0) {
      await page.keyboard.press("Escape");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Shift+Home");
      await page.keyboard.press("Delete");
    }
    if (line) await page.keyboard.insertText(line);
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+Shift+End");
  await page.keyboard.press("Delete");
  await page.waitForTimeout(800);
}

async function submit(page: Page) {
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Submit for grading?" })
    .getByRole("button", { name: "Submit" })
    .click();
}

/** Waits for the submissions page's verdict, checks it lists the attempt, and goes back. */
async function verdict(
  page: Page,
  title: string,
  word: "Accepted" | "Wrong answer",
  attempts: number,
) {
  const judged = page.getByRole("dialog", { name: title });
  await expect(judged.getByText(word, { exact: true }).first()).toBeVisible({ timeout: 120_000 });
  await expect(judged.getByRole("button", { name: /^Submission \d+:/ })).toHaveCount(attempts);
  await expect(judged.getByRole("heading", { name: "Submitted code" })).toBeVisible();
  await expect(judged.locator("pre")).not.toBeEmpty();
  await judged.getByRole("button", { name: "Back to code" }).click();
}

test("every dashboard tab loads the student's own data", async ({ page }) => {
  test.slow();
  const problems = await signIn(page);
  for (const tab of [
    "",
    "?tab=roadmaps",
    "?tab=learn",
    "?tab=learn&course=go",
    "?tab=learn&course=vue",
    "?tab=practice",
    "?tab=practice&topic=angular",
    "?tab=progress",
    "?tab=profile",
  ]) {
    await page.goto(`/dashboard/${tab}`);
    await expect(page.getByRole("heading", { level: 1 }).first(), tab).toBeVisible();
    await expect(
      page.getByText(/Something went wrong|Couldn't load|Could not load/i),
      tab,
    ).toHaveCount(0);
    const spill = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(spill, tab).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});

/** Answers each track's questions on the server, as its questionnaire does. */
async function planEveryTrack(page: Page) {
  const failed = await page.evaluate(
    async ({ api, roles }) => {
      const out: string[] = [];
      for (const [track, role] of Object.entries(roles)) {
        const response = await fetch(`${api}/learn/desk/${track}/complete`, {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            track,
            role,
            goals: ["placement"],
            companies: [],
            knows: [],
            start: "witness",
            hours: "h10",
            deadline: "m6",
            style: "logic_first",
            level: "some",
          }),
        });
        if (!response.ok) out.push(`${track}: ${response.status} ${await response.text()}`);
      }
      return out;
    },
    {
      api: API as string,
      roles: {
        ai_ml: "ml_engineer",
        data_science: "data_analyst",
        fundamentals: "sde_1",
        dsa: "sde_1",
        hft: "quant_trader",
      },
    },
  );
  expect(failed).toEqual([]);
}

test("questions come once for each new track, and never at a log-in", async ({ page }) => {
  test.slow();
  await signIn(page);
  // Full stack was set up at sign-up: the log-in opened its dashboard.
  await page.waitForURL((url) => url.pathname === "/dashboard/");
  await expect(page.getByRole("button", { name: "Track: Full Stack. Change track" })).toBeVisible();

  // The log-in page sends a signed-in student straight on.
  await page.goto("/auth/?mode=login");
  await page.waitForURL((url) => url.pathname === "/dashboard/");

  // A new track asks its questions first.
  await page.getByRole("button", { name: "Track: Full Stack. Change track" }).click();
  await page.getByRole("link", { name: /^HFT/ }).click();
  await page.waitForURL((url) => url.pathname === "/hft/");
  await expect(page.getByText(/^Step 1 of/)).toBeVisible();

  // Left unanswered, it isn't where the next log-in goes.
  await page.context().clearCookies();
  await signIn(page);
  await page.waitForURL((url) => url.pathname === "/dashboard/");
});

test("every tab of every other track loads the student's own data", async ({ page }) => {
  test.setTimeout(240_000);
  const problems = await signIn(page);
  await planEveryTrack(page);
  for (const track of ["ai", "data", "fundamentals", "dsa", "hft"])
    for (const tab of ["", "roadmaps", "learn", "practice", "hiring", "progress", "profile"]) {
      const path = `/${track}/${tab && `?tab=${tab}`}`;
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
      await expect(page.getByText(/^Step 1 of/), path).toHaveCount(0);
      await expect(
        page.getByText(/Something went wrong|Couldn't load|Could not load/i),
        path,
      ).toHaveCount(0);
    }
  expect(problems).toEqual([]);
});

test("a DSA problem is graded on the server and counts in the DSA track", async ({ page }) => {
  test.setTimeout(240_000);
  const problems = await signIn(page);
  await page.goto("/learn/?task=pf-dsa-basics-bas-count-even");
  const title = (await page.locator("#task-title").textContent()) ?? "";
  await submit(page);
  await verdict(page, title, "Wrong answer", 1);
  await enter(page, "def solve(n: int):\n    return n // 2\n");
  await submit(page);
  await verdict(page, title, "Accepted", 2);
  await page.goto("/dsa/?tab=progress");
  await expect(page.getByText(/^1\/\d,?\d{3}$/).first()).toBeVisible({ timeout: 30_000 });
  expect(problems).toEqual([]);
});

test("answers to questions follow the account to another computer, and leave this one", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const problems = await signIn(page);
  const questions = "/fundamentals/?tab=practice&set=os&view=questions";
  await page.goto(questions);
  await page.getByRole("button", { name: /^Start Quiz 1/ }).click();
  const saved = page.waitForResponse(
    (r) => /learn\/notebook\/questions$/.test(r.url()) && r.request().method() === "PUT",
  );
  const options = page.getByRole("radio");
  for (let i = 0; i < (await options.count()); i++) {
    if (await options.nth(i).isDisabled()) break;
    await options.nth(i).check();
  }
  await page.getByRole("button", { name: /^Next/ }).click();
  expect((await (await saved).json()).saved).toBe(true);

  const other = await browser.newContext({ baseURL: new URL(page.url()).origin });
  const laptop = await other.newPage();
  await signIn(laptop);
  await laptop.goto(questions);
  await expect(laptop.getByText(/^1 of \d+ answered$/)).toBeVisible();
  await laptop.goto("/dashboard/?tab=profile");
  await laptop.getByRole("button", { name: "Log out" }).click();
  await laptop.waitForURL(/\/auth\//);
  expect(await laptop.evaluate(() => localStorage.getItem("witness-questions"))).toBeNull();
  await other.close();
  expect(problems).toEqual([]);
});

test("a lesson's quick checks are answered and it is saved as done", async ({ page }) => {
  const problems = await signIn(page);
  const lesson = getLesson("html-1-1") as NonNullable<ReturnType<typeof getLesson>>;
  await page.goto("/learn/?lesson=html-1-1");
  await expect(page.locator("#lesson-title")).toHaveText(lesson.title);
  const checks = lesson.blocks.flatMap((block) => (block.type === "check" ? [block] : []));
  const sets = page.locator("fieldset");
  for (const [n, check] of checks.entries()) {
    await sets
      .nth(n)
      .getByRole("radio", { name: check.options[check.answer] as string, exact: true })
      .check({ force: true });
  }
  await page.getByRole("button", { name: "Finish lesson" }).click();
  await expect(page.getByText("Lesson done.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Lesson done.")).toBeVisible();
  expect(problems).toEqual([]);
});

for (const id of ["html-1-easy", "go-1-easy", "fastapi-1-easy"]) {
  test(`${id}: the starter fails on the server and the answer is solved`, async ({ page }) => {
    test.setTimeout(240_000);
    const problems = await signIn(page);
    const task = getTask(id) as NonNullable<ReturnType<typeof getTask>>;
    const solution = TASKS_PRIVATE[id]?.solution ?? {};
    await page.goto(`/learn/?task=${id}`);
    await expect(page.locator("#task-title")).toHaveText(task.title);
    await submit(page);
    await verdict(page, task.title, "Wrong answer", 1);
    await expect(page.getByRole("heading", { name: /^Not yet/ })).toBeVisible();
    for (const [path, code] of Object.entries(solution)) {
      if (code !== task.starter[path]) await enter(page, code ?? "", path);
    }
    await submit(page);
    await verdict(page, task.title, "Accepted", 2);
    await expect(page.getByRole("heading", { name: /^Solved/ })).toBeVisible();
    // The submissions button opens the history again at any time.
    await page.getByRole("button", { name: "Submissions" }).click();
    await verdict(page, task.title, "Accepted", 2);
    // The grade is the account's: it's there after a reload.
    await page.reload();
    await expect(page.getByText(/^Solved, \d+ points$/)).toBeVisible({ timeout: 30_000 });
    expect(problems).toEqual([]);
  });
}

test("an own roadmap from a syllabus is customised on the server and kept on the account", async ({
  page,
}) => {
  const problems = await signIn(page);
  await page.goto("/dashboard/?tab=roadmaps&map=build-syllabus");
  await page.getByLabel(/Roadmap name/).fill("Semester 5 lab");
  await page
    .getByLabel(/Your syllabus/)
    .fill(
      "Unit 1: HTML forms and tables, CSS flexbox\nUnit 2: JavaScript loops, DOM events\nUnit 3: Docker basics, Kubernetes",
    );
  await page.getByRole("button", { name: /Next: a few questions/ }).click();
  await page.getByLabel("No fixed date").check();
  await page.getByRole("button", { name: /Customize my roadmap/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Semester 5 lab" })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("heading", { name: "Witty's plan for you" })).toBeVisible();
  // It's the account's: a new page load reads it from the server.
  await page.goto("/dashboard/?tab=roadmaps");
  await expect(page.getByRole("button", { name: /Semester 5 lab/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test("a full-stack round is graded on the server, on both sides of the stack", async ({ page }) => {
  test.setTimeout(240_000);
  const problems = await signIn(page);
  const id = "fs-shortlist-songs";
  const solution = getSimPrivate(id)?.solution ?? {};
  const room = `/dashboard/?tab=repo&round=${id}`;
  const finish = async () => {
    await page.getByRole("button", { name: "Finish", exact: true }).click();
    await page.getByRole("button", { name: "Hand it in" }).click();
    await expect(page.getByRole("heading", { name: "Part by part" })).toBeVisible({
      timeout: 90_000,
    });
  };
  await page.goto(room);
  await page.getByRole("button", { name: "Start practice" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Question" })).toBeVisible();
  // The work is kept in the browser as it's typed, and once more on leaving. So leave first, then
  // put the whole answer there at once.
  await page.goto("/dashboard/?tab=progress");
  await expect
    .poll(() =>
      page.evaluate(
        ([round, files]) => {
          const key = Object.keys(localStorage).find(
            (name) => name.includes(round) && name.includes("practice"),
          );
          if (!key) return false;
          const kept = JSON.parse(localStorage.getItem(key) ?? "{}") as { files?: object };
          localStorage.setItem(key, JSON.stringify({ ...kept, files: JSON.parse(files) }));
          return true;
        },
        [id, JSON.stringify(solution)] as const,
      ),
    )
    .toBe(true);
  await page.goto(room);
  await page.getByRole("button", { name: "Carry on" }).click();
  await finish();
  await expect(page.getByText("Everything passes, awkward inputs included.")).toBeVisible();

  // The list knows that it's solved.
  await page.getByRole("button", { name: "Leave the room" }).click();
  await page.getByLabel("Status").selectOption("solved");
  await expect(page.getByRole("link", { name: /Save a Song for Later/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test("the profile is edited and kept", async ({ page }) => {
  const problems = await signIn(page);
  await page.goto("/dashboard/?tab=profile");
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Priya S. Sharma");
  await page.getByLabel("College", { exact: true }).fill("Anna University");
  await page.getByLabel("City", { exact: true }).fill("Chennai");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Priya S. Sharma" })).toBeVisible();
  await expect(page.getByText("Anna University").first()).toBeVisible();
  expect(problems).toEqual([]);
});

test("logging out ends the session", async ({ page }) => {
  await signIn(page);
  await page.goto("/dashboard/?tab=profile");
  await page.getByRole("button", { name: "Log out" }).click();
  // Back on the log-in form, with the session gone from the server.
  await page.waitForURL((url) => url.pathname === "/auth/" && url.search === "?mode=login");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("tab", { name: "Log in", selected: true })).toBeVisible();
  await expect.poll(() => whoAmI(page)).toBeNull();
  // The dashboard no longer shows the account: it asks the student to log in again.
  await page.goto("/dashboard/");
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(page.getByText("Priya S. Sharma")).toHaveCount(0);
});
