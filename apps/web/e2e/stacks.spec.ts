import { getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import { expect, test, type Page } from "@playwright/test";

/**
 * The stack courses in a real browser, in the preview build (no API): a student opens a React, an
 * Express and a SQL task, runs the starter and sees it fail, then runs a correct answer and sees
 * every visible test pass. The Request panel and the result table work, nothing is logged as an
 * error, and nothing runs off the page.
 */
// Phones get lessons; tasks need a laptop or a tablet.
test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "Tasks need a laptop or tablet; phones get lessons");
});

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

const openTask = (page: Page, lessons: string[]) =>
  page.addInitScript((ids) => {
    try {
      localStorage.setItem("witness-tour-done", "1");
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

/** Replaces the code in the editor in one go, the way a paste would. */
async function pasteCode(page: Page, text: string, file?: string) {
  // On a phone the editor is on its own tab, and the Task tab is open first.
  const codeTab = page.getByRole("tab", { name: "Code", exact: true });
  if (await codeTab.isVisible()) await codeTab.click();
  const editor = page.locator("[data-editor=monaco]");
  await expect(editor.locator(".view-lines")).toBeVisible({ timeout: 45_000 });
  // A task with several files opens on the first: go to the one the answer is for.
  if (file) {
    const tab = page.getByRole("tab", { name: file, exact: true });
    if (await tab.count()) await tab.click();
  }
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  if (file?.endsWith(".py")) {
    // Python's meaning is in its spaces, and the editor adds some after each line: a line is
    // typed over them. (Pasting into a task is refused.)
    for (const [index, line] of text.split("\n").entries()) {
      if (index > 0) await page.keyboard.press("Enter");
      await page.keyboard.press("Shift+Home");
      if (line) await page.keyboard.insertText(line);
      else await page.keyboard.press("Delete");
    }
  } else await page.keyboard.insertText(text);
  // The editor takes this as typing: a bracket it closed on an earlier line is left after the text.
  await page.keyboard.press("ControlOrMeta+Shift+End");
  await page.keyboard.press("Delete");
  // Let the app take the new text before Run reads it; a person is never this quick.
  await page.waitForTimeout(800);
}

const run = (page: Page) => page.getByRole("button", { name: /^Run/ }).click();

const CASES = [
  {
    stack: "SQL",
    task: "pg-2-easy",
    file: "answer.sql",
    lessons: ["pg-1-1", "pg-1-2", "pg-2-1", "pg-2-2"],
  },
  {
    stack: "SQL schema design",
    task: "pg-7-hard",
    file: "answer.sql",
    lessons: ["pg-6-1", "pg-6-2", "pg-7-1", "pg-7-2"],
  },
  {
    stack: "SQL roles and triggers",
    task: "pg-8-medium",
    file: "answer.sql",
    lessons: ["pg-7-1", "pg-7-2", "pg-8-1", "pg-8-2"],
  },
  {
    stack: "SQL audit trigger",
    task: "pg-8-hard",
    file: "answer.sql",
    lessons: ["pg-7-1", "pg-7-2", "pg-8-1", "pg-8-2"],
  },
  {
    stack: "SQL partitions",
    task: "pg-9-hard",
    file: "answer.sql",
    lessons: ["pg-8-1", "pg-8-2", "pg-9-1", "pg-9-2"],
  },
  {
    stack: "JavaScript arrays",
    task: "js-5-hard",
    file: "script.js",
    lessons: ["js-4-1", "js-4-2", "js-5-1", "js-5-2"],
  },
  {
    stack: "JavaScript objects",
    task: "js-6-hard",
    file: "script.js",
    lessons: ["js-5-1", "js-5-2", "js-6-1", "js-6-2"],
  },
  {
    stack: "JavaScript the DOM",
    task: "js-7-hard",
    file: "script.js",
    lessons: ["js-6-1", "js-6-2", "js-7-1", "js-7-2"],
  },
  {
    stack: "JavaScript the DOM list",
    task: "js-7-medium",
    file: "script.js",
    lessons: ["js-6-1", "js-6-2", "js-7-1", "js-7-2"],
  },
  {
    stack: "JavaScript clicks",
    task: "js-8-easy",
    file: "script.js",
    lessons: ["js-7-1", "js-7-2", "js-8-1", "js-8-2"],
  },
  {
    stack: "JavaScript typing",
    task: "js-8-medium",
    file: "script.js",
    lessons: ["js-7-1", "js-7-2", "js-8-1", "js-8-2"],
  },
  {
    stack: "JavaScript a to-do list",
    task: "js-8-hard",
    file: "script.js",
    lessons: ["js-7-1", "js-7-2", "js-8-1", "js-8-2"],
  },
  {
    stack: "JavaScript promises",
    task: "js-9-hard",
    file: "script.js",
    lessons: ["js-8-1", "js-8-2", "js-9-1", "js-9-2"],
  },
  {
    stack: "JavaScript fetching",
    task: "js-10-easy",
    file: "script.js",
    lessons: ["js-9-1", "js-9-2", "js-10-1", "js-10-2"],
  },
  {
    stack: "JavaScript failed fetching",
    task: "js-10-medium",
    file: "script.js",
    lessons: ["js-9-1", "js-9-2", "js-10-1", "js-10-2"],
  },
  {
    stack: "JavaScript posting",
    task: "js-10-hard",
    file: "script.js",
    lessons: ["js-9-1", "js-9-2", "js-10-1", "js-10-2"],
  },
  {
    stack: "JavaScript sharing a function",
    task: "js-11-easy",
    file: "stats.js",
    lessons: ["js-10-1", "js-10-2", "js-11-1", "js-11-2"],
  },
  {
    stack: "JavaScript default exports",
    task: "js-11-medium",
    file: "script.js",
    lessons: ["js-10-1", "js-10-2", "js-11-1", "js-11-2"],
  },
  {
    stack: "JavaScript private counters",
    task: "js-11-hard",
    file: "counter.js",
    lessons: ["js-10-1", "js-10-2", "js-11-1", "js-11-2"],
  },
  {
    stack: "JavaScript tests passing",
    task: "js-12-easy",
    file: "script.js",
    lessons: ["js-11-1", "js-11-2", "js-12-1", "js-12-2"],
  },
  {
    stack: "JavaScript tests catching bugs",
    task: "js-12-hard",
    file: "script.js",
    lessons: ["js-11-1", "js-11-2", "js-12-1", "js-12-2"],
  },
  {
    stack: "HTML semantic layout",
    task: "html-6-medium",
    file: "index.html",
    lessons: ["html-5-1", "html-5-2", "html-6-1", "html-6-2"],
  },
  {
    stack: "HTML validating forms",
    task: "html-7-hard",
    file: "index.html",
    lessons: ["html-6-1", "html-6-2", "html-7-1", "html-7-2"],
  },
  {
    stack: "HTML accessible tables",
    task: "html-9-hard",
    file: "index.html",
    lessons: ["html-8-1", "html-8-2", "html-9-1", "html-9-2"],
  },
  {
    stack: "HTML structured data",
    task: "html-10-hard",
    file: "index.html",
    lessons: ["html-9-1", "html-9-2", "html-10-1", "html-10-2"],
  },
  {
    stack: "HTML ARIA",
    task: "html-12-hard",
    file: "index.html",
    lessons: ["html-11-1", "html-11-2", "html-12-1", "html-12-2"],
  },
  {
    stack: "CSS flexbox",
    task: "css-5-medium",
    file: "style.css",
    lessons: ["css-4-1", "css-4-2", "css-5-1", "css-5-2"],
  },
  {
    stack: "CSS grid",
    task: "css-6-medium",
    file: "style.css",
    lessons: ["css-5-1", "css-5-2", "css-6-1", "css-6-2"],
  },
  {
    stack: "CSS media queries",
    task: "css-7-hard",
    file: "style.css",
    lessons: ["css-6-1", "css-6-2", "css-7-1", "css-7-2"],
  },
  {
    stack: "CSS keyframes",
    task: "css-8-medium",
    file: "style.css",
    lessons: ["css-7-1", "css-7-2", "css-8-1", "css-8-2"],
  },
  {
    stack: "CSS dark theme",
    task: "css-9-hard",
    file: "style.css",
    lessons: ["css-8-1", "css-8-2", "css-9-1", "css-9-2"],
  },
  {
    stack: "CSS layers",
    task: "css-10-hard",
    file: "style.css",
    lessons: ["css-9-1", "css-9-2", "css-10-1", "css-10-2"],
  },
  {
    stack: "CSS container queries",
    task: "css-11-hard",
    file: "style.css",
    lessons: ["css-10-1", "css-10-2", "css-11-1", "css-11-2"],
  },
  {
    stack: "React",
    task: "react-2-medium",
    file: "App.jsx",
    lessons: ["react-1-1", "react-1-2", "react-2-1", "react-2-2"],
  },
  {
    stack: "React forms",
    task: "react-4-medium",
    file: "App.jsx",
    lessons: [
      "react-1-1",
      "react-1-2",
      "react-2-1",
      "react-2-2",
      "react-3-1",
      "react-3-2",
      "react-4-1",
      "react-4-2",
    ],
  },
  {
    stack: "React order form",
    task: "react-4-hard",
    file: "App.jsx",
    lessons: ["react-3-1", "react-3-2", "react-4-1", "react-4-2"],
  },
  {
    stack: "React fetching",
    task: "react-5-medium",
    file: "App.jsx",
    lessons: ["react-4-1", "react-4-2", "react-5-1", "react-5-2"],
  },
  {
    stack: "React routing",
    task: "react-6-medium",
    file: "App.jsx",
    lessons: ["react-5-1", "react-5-2", "react-6-1", "react-6-2"],
  },
  {
    stack: "React performance",
    task: "react-7-hard",
    file: "App.jsx",
    lessons: ["react-6-1", "react-6-2", "react-7-1", "react-7-2"],
  },
  {
    stack: "React accessible forms",
    task: "react-8-medium",
    file: "App.jsx",
    lessons: ["react-7-1", "react-7-2", "react-8-1", "react-8-2"],
  },
  {
    stack: "React planner project",
    task: "react-9-hard",
    file: "App.jsx",
    lessons: ["react-8-1", "react-8-2", "react-9-1", "react-9-2"],
  },
  {
    stack: "Express with a database",
    task: "node-4-hard",
    file: "server.js",
    lessons: ["node-3-1", "node-3-2", "node-4-1", "node-4-2"],
  },
  {
    stack: "Express with logins",
    task: "node-5-hard",
    file: "server.js",
    lessons: ["node-4-1", "node-4-2", "node-5-1", "node-5-2"],
  },
  {
    stack: "Express pagination fix",
    task: "node-6-medium",
    file: "server.js",
    lessons: ["node-5-1", "node-5-2", "node-6-1", "node-6-2"],
  },
  {
    stack: "Express security",
    task: "node-7-hard",
    file: "server.js",
    lessons: ["node-6-1", "node-6-2", "node-7-1", "node-7-2"],
  },
  {
    stack: "Express caching",
    task: "node-8-hard",
    file: "server.js",
    lessons: ["node-7-1", "node-7-2", "node-8-1", "node-8-2"],
  },
  {
    stack: "Express deploying",
    task: "node-9-hard",
    file: "server.js",
    lessons: ["node-8-1", "node-8-2", "node-9-1", "node-9-2"],
  },
  {
    stack: "Express errors in production",
    task: "node-9-medium",
    file: "server.js",
    lessons: ["node-8-1", "node-8-2", "node-9-1", "node-9-2"],
  },
  {
    stack: "Express",
    task: "node-2-medium",
    file: "server.js",
    lessons: ["node-1-1", "node-1-2", "node-2-1", "node-2-2"],
  },
  {
    stack: "MongoDB unique index",
    task: "mongo-1-medium",
    file: "script.js",
    lessons: ["mongo-1-1", "mongo-1-2"],
  },
  {
    stack: "MongoDB leaderboard",
    task: "mongo-2-hard",
    file: "script.js",
    lessons: ["mongo-1-1", "mongo-1-2", "mongo-2-1", "mongo-2-2"],
  },
  {
    stack: "MongoDB moving a student",
    task: "mongo-3-hard",
    file: "script.js",
    lessons: ["mongo-2-1", "mongo-2-2", "mongo-3-1", "mongo-3-2"],
  },
  {
    stack: "Vue props and events",
    task: "vue-2-medium",
    file: "AddButton.vue",
    lessons: ["vue-1-1", "vue-1-2", "vue-2-1", "vue-2-2"],
  },
  {
    stack: "Vue routing",
    task: "vue-6-medium",
    file: "router.js",
    lessons: ["vue-5-1", "vue-5-2", "vue-6-1", "vue-6-2"],
  },
  {
    stack: "Vue cart project",
    task: "vue-9-hard",
    file: "cart.js",
    lessons: ["vue-8-1", "vue-8-2", "vue-9-1", "vue-9-2"],
  },
  {
    stack: "Next.js layouts",
    task: "next-2-medium",
    file: "app/courses/layout.jsx",
    lessons: ["next-1-1", "next-1-2", "next-2-1", "next-2-2"],
  },
  {
    stack: "Next.js error pages",
    task: "next-5-medium",
    file: "app/students/error.jsx",
    lessons: ["next-4-1", "next-4-2", "next-5-1", "next-5-2"],
  },
  {
    stack: "Next.js cart project",
    task: "next-9-hard",
    file: "components/CartProvider.jsx",
    lessons: ["next-8-1", "next-8-2", "next-9-1", "next-9-2"],
  },
  {
    stack: "Angular components",
    task: "ng-2-medium",
    file: "profile-card.component.ts",
    lessons: ["ng-1-1", "ng-1-2", "ng-2-1", "ng-2-2"],
  },
  {
    stack: "Angular routing",
    task: "ng-6-medium",
    file: "app.routes.ts",
    lessons: ["ng-5-1", "ng-5-2", "ng-6-1", "ng-6-2"],
  },
  {
    stack: "Angular task project",
    task: "ng-9-hard",
    file: "app.component.ts",
    lessons: ["ng-8-1", "ng-8-2", "ng-9-1", "ng-9-2"],
  },
  {
    stack: "Go hello",
    task: "go-1-easy",
    file: "main.go",
    lessons: ["go-1-1", "go-1-2", "go-2-1", "go-2-2", "go-3-1", "go-3-2"],
  },
  {
    stack: "Go server",
    task: "go-3-medium",
    file: "main.go",
    lessons: ["go-1-1", "go-1-2", "go-2-1", "go-2-2", "go-3-1", "go-3-2"],
  },
  {
    stack: "FastAPI",
    task: "fastapi-2-medium",
    file: "main.py",
    lessons: [
      "fastapi-1-1",
      "fastapi-1-2",
      "fastapi-2-1",
      "fastapi-2-2",
      "fastapi-3-1",
      "fastapi-3-2",
    ],
  },
  {
    stack: "Django",
    task: "django-2-easy",
    file: "shop/views.py",
    lessons: ["django-1-1", "django-1-2", "django-2-1", "django-2-2", "django-3-1", "django-3-2"],
  },
] as const;

for (const { stack, task, file, lessons } of CASES) {
  test(`${stack}: the starter fails, and the reference answer passes every visible test`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const total = getTask(task)?.visibleChecks.length ?? 0;
    const solution = TASKS_PRIVATE[task]?.solution[file];
    expect(solution, "the reference answer").toBeTruthy();
    // The files the answer changes: a task may give some files and ask for others.
    const starter = getTask(task)?.starter ?? {};
    const changed = Object.entries(TASKS_PRIVATE[task]?.solution ?? {}).filter(
      ([path, code]) => code !== starter[path],
    );
    const problems = collectProblems(page);

    await openTask(page, [...lessons]);
    await page.goto(`/learn/?task=${task}`);
    await expect(page.locator("#task-title")).toBeVisible();

    // The starter as given: a task that starts from a working page still must not pass yet.
    for (const [path] of changed) await pasteCode(page, starter[path] ?? "", path);
    await run(page);
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText(
      new RegExp(`\\d+/${total}`),
      { timeout: 120_000 },
    );
    await expect(page.getByRole("tab", { name: /^Test Result/ })).not.toContainText(
      `${total}/${total}`,
    );

    for (const [path, code] of changed) await pasteCode(page, code as string, path);
    // A starter may be broken on purpose, so only what the answer logs counts.
    problems.length = 0;
    await run(page);
    await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText(
      `${total}/${total}`,
      {
        timeout: 120_000,
      },
    );

    // Nothing the page does should be logged as an error (a refused request, a CSP violation, ...).
    // The stand-in database fails on purpose, and the answer logs it, as the lesson advises.
    expect(
      problems.filter(
        (line) =>
          !/favicon|connection lost|disk full|Student not found|database password|connection string|Could not load students/.test(
            line,
          ),
      ),
    ).toEqual([]);
  });
}

test("Express: the Request panel sends a request to the student's server and shows the answer", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const solution = TASKS_PRIVATE["node-2-medium"]?.solution["server.js"] as string;
  await openTask(page, ["node-1-1", "node-1-2", "node-2-1", "node-2-2"]);
  await page.goto("/learn/?task=node-2-medium");
  await pasteCode(page, solution);
  await run(page);
  await page.getByRole("tab", { name: /Request/ }).click();
  const panel = page.getByRole("tabpanel", { name: "Request" });
  await expect(panel).toBeVisible();
  await panel.getByRole("textbox").first().fill("/add?a=2&b=3");
  await panel.getByRole("button", { name: /^Send/ }).click();
  await expect(panel).toContainText("200");
  await expect(panel).toContainText('"sum": 5');
});

test("SQL: the result tab shows the rows of the student's query", async ({ page }) => {
  test.setTimeout(120_000);
  await openTask(page, ["pg-1-1", "pg-1-2", "pg-2-1", "pg-2-2"]);
  await page.goto("/learn/?task=pg-2-easy");
  // The task's own students table is already there for the student's query to read.
  await pasteCode(
    page,
    "select name, marks from students where name in ('Asha', 'Ravi') order by marks desc;",
  );
  await run(page);
  // A finished run shows its tests first; the student then opens the Result tab for the rows.
  await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("0/1", {
    timeout: 120_000,
  });
  await page.getByRole("tab", { name: "Result", exact: true }).click();
  const panel = page.getByRole("tabpanel", { name: "Result", exact: true });
  await expect(panel.getByRole("table")).toBeVisible({ timeout: 120_000 });
  await expect(panel.getByRole("cell", { name: "Asha" })).toBeVisible();
  await expect(panel.getByRole("cell", { name: "78" })).toBeVisible();
});

test("A page task: after the checks, the preview shows the page as the student built it", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const solution = TASKS_PRIVATE["js-8-hard"]?.solution["script.js"] as string;
  await openTask(page, ["js-7-1", "js-7-2", "js-8-1", "js-8-2"]);
  await page.goto("/learn/?task=js-8-hard");
  await expect(page.locator("#task-title")).toBeVisible();
  await pasteCode(page, solution, "script.js");
  await run(page);
  await expect(page.getByRole("tab", { name: /^Test Result/ })).toContainText("4/4", {
    timeout: 60_000,
  });
  await page.getByRole("tab", { name: /Preview/ }).click();
  // The checks added and removed tasks; the preview must be back to the empty page.
  await expect
    .poll(
      async () => {
        for (const frame of page.frames()) {
          const left = frame.locator("#left");
          if (await left.count()) return (await left.textContent())?.trim();
        }
        return "no page";
      },
      { timeout: 15_000 },
    )
    .toBe("0 tasks left");
  await expect
    .poll(async () => {
      for (const frame of page.frames()) {
        const items = frame.locator("#tasks li");
        if (await frame.locator("#tasks").count()) return await items.count();
      }
      return -1;
    })
    .toBe(0);
});
