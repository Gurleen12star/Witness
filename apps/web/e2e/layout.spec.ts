import { expect, test, type Page } from "@playwright/test";
import { findLayoutProblems, WIDTHS, type LayoutProblem } from "./support/layout";

/**
 * Every page, in every state a visitor can reach, at every common width: no text outside its
 * box, over other text, or cut off, and nothing scrolling sideways. Then the same while the
 * cards' hover effects (the card growing and the magnifying lens) are at their largest.
 */
test.describe.configure({ mode: "parallel" });

type State = { name: string; open: (page: Page) => Promise<void> };

const question = (page: Page) => page.getByRole("heading", { level: 1 });

async function answer(page: Page, label: string, next?: string) {
  await page.locator("form label", { hasText: label }).first().click();
  if (next) await expect(question(page)).toContainText(next);
}

/** Answers the questionnaire up to `upTo` questions in. */
async function answerUpTo(page: Page, upTo: number) {
  await page.goto("/start/");
  // The questions are asked once: answers from the width before would skip them.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(question(page)).toHaveText("What are you here for?");
  const steps: [string, string][] = [
    ["Start learning", "Which track"],
    ["Full stack web development", "How much code"],
    ["I know the basics", "How well do you know"],
    ["HTML and CSS", "What do you want"],
  ];
  for (const [label, next] of steps.slice(0, upTo)) await answer(page, label, next);
  if (upTo <= 4) return;
  await page.locator("form label", { hasText: "Interview prep" }).count();
  await page.locator("form label", { hasText: "Get placed" }).click();
  await page.locator("form label", { hasText: "Build my own app" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(question(page)).toContainText("Which companies");
  const rest: [string, string][] = [
    ["Product companies", "How do you like"],
    ["Project based", "How much time"],
    ["30 minutes", "When do you want"],
    ["In 3 months", "Your language and stack"],
  ];
  for (const [label, next] of rest.slice(0, upTo - 5)) await answer(page, label, next);
}

const STATES: State[] = [
  {
    name: "landing",
    open: async (page) => {
      await page.goto("/");
      // Bring every lazily loaded section in.
      const height = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < height; y += 600) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollTo(0, 0));
    },
  },
  { name: "sign-up", open: (page) => page.goto("/auth/").then(() => undefined) },
  {
    name: "sign-up errors",
    open: async (page) => {
      await page.goto("/auth/");
      await page.getByRole("button", { name: "Create account" }).click();
    },
  },
  {
    name: "sign-up college student",
    open: async (page) => {
      await page.goto("/auth/");
      await page.getByLabel("I am a").selectOption("college_student");
    },
  },
  {
    name: "sign-up professional",
    open: async (page) => {
      await page.goto("/auth/");
      await page.getByLabel("I am a").selectOption("professional");
      await page.getByLabel("Do you work in tech?").selectOption("non_tech");
    },
  },
  { name: "log in", open: (page) => page.goto("/auth/?mode=login").then(() => undefined) },
  {
    name: "log in errors",
    open: async (page) => {
      await page.goto("/auth/?mode=login");
      await page.getByRole("button", { name: "Log in", exact: true }).click();
    },
  },
  {
    name: "college log in",
    open: (page) => page.goto("/auth/?mode=institution").then(() => undefined),
  },
  {
    name: "forgot",
    open: (page) => page.goto("/auth/continue/?step=forgot").then(() => undefined),
  },
  {
    name: "reset",
    open: (page) =>
      page.goto(`/auth/continue/?step=reset#token=${"A".repeat(43)}`).then(() => undefined),
  },
  {
    name: "verify",
    open: (page) => page.goto("/auth/continue/?step=verify").then(() => undefined),
  },
  { name: "legal", open: (page) => page.goto("/legal/").then(() => undefined) },
  ...Array.from({ length: 10 }, (_, index) => ({
    name: `question ${index + 1}`,
    open: (page: Page) => answerUpTo(page, index),
  })),
  {
    name: "stack chosen",
    open: async (page) => {
      await answerUpTo(page, 9);
      await page.locator("form label", { hasText: "I'll choose" }).click();
      await page.locator("form label", { hasText: "Java and Spring Boot" }).click();
    },
  },
  {
    name: "plan",
    open: async (page) => {
      await answerUpTo(page, 9);
      await page.locator("form label", { hasText: "Decide for me" }).click();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(
        page.getByRole("heading", { name: "How should we make your roadmap?" }),
      ).toBeVisible();
      await page.getByRole("radio", { name: /Plan it from my answers/ }).focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: /workspace is ready/ })).toBeVisible();
    },
  },
  ...(
    [
      ["workspace lesson", "/learn/?lesson=html-1-1"],
      ["workspace lesson with a flowchart", "/learn/?lesson=js-2-1"],
      ["workspace task", "/learn/?task=js-2-medium"],
      ["repo round", "/dashboard/?tab=repo&round=fs-shortlist-songs"],
      ["workspace generated repo round", "/learn/?task=r-sorting-songs"],
      ["workspace arrays lesson", "/learn/?lesson=js-5-2"],
      ["workspace objects lesson", "/learn/?lesson=js-6-2"],
      ["workspace arrays task", "/learn/?task=js-5-hard"],
      ["workspace objects task", "/learn/?task=js-6-hard"],
      ["workspace dom lesson", "/learn/?lesson=js-7-1"],
      ["workspace dom building lesson", "/learn/?lesson=js-7-2"],
      ["workspace events lesson", "/learn/?lesson=js-8-1"],
      ["workspace forms lesson", "/learn/?lesson=js-8-2"],
      ["workspace dom task", "/learn/?task=js-7-hard"],
      ["workspace events task", "/learn/?task=js-8-hard"],
      ["workspace promises lesson", "/learn/?lesson=js-9-2"],
      ["workspace fetch lesson", "/learn/?lesson=js-10-2"],
      ["workspace modules lesson", "/learn/?lesson=js-11-1"],
      ["workspace testing lesson", "/learn/?lesson=js-12-2"],
      ["workspace fetch task", "/learn/?task=js-10-hard"],
      ["workspace modules task", "/learn/?task=js-11-hard"],
      ["workspace testing task", "/learn/?task=js-12-hard"],
      ["workspace css lesson with a figure", "/learn/?lesson=css-3-1"],
      ["workspace css task", "/learn/?task=css-2-hard"],
      ["workspace project task", "/learn/?task=html-3-project"],
      ["workspace css flex lesson", "/learn/?lesson=css-5-2"],
      ["workspace css grid lesson", "/learn/?lesson=css-6-1"],
      ["workspace css responsive lesson", "/learn/?lesson=css-7-2"],
      ["workspace css motion lesson", "/learn/?lesson=css-8-2"],
      ["workspace css variables lesson", "/learn/?lesson=css-9-2"],
      ["workspace css layers lesson", "/learn/?lesson=css-10-2"],
      ["workspace css modern lesson", "/learn/?lesson=css-11-2"],
      ["workspace css grid task", "/learn/?task=css-6-hard"],
      ["workspace css theme task", "/learn/?task=css-9-hard"],
      ["workspace css container task", "/learn/?task=css-11-hard"],
      ["workspace html semantic lesson", "/learn/?lesson=html-6-1"],
      ["workspace html forms lesson", "/learn/?lesson=html-7-2"],
      ["workspace html media lesson", "/learn/?lesson=html-8-1"],
      ["workspace html accessible lesson", "/learn/?lesson=html-9-2"],
      ["workspace html meta lesson", "/learn/?lesson=html-10-2"],
      ["workspace html images lesson", "/learn/?lesson=html-11-2"],
      ["workspace html aria lesson", "/learn/?lesson=html-12-2"],
      ["workspace html site lesson", "/learn/?lesson=html-13-1"],
      ["workspace html forms task", "/learn/?task=html-7-hard"],
      ["workspace html media task", "/learn/?task=html-8-hard"],
      ["workspace html accessible task", "/learn/?task=html-9-hard"],
      ["workspace html site task", "/learn/?task=html-13-hard"],
      ["workspace git lesson", "/learn/?lesson=git-1-1"],
      ["workspace git merging lesson", "/learn/?lesson=git-5-1"],
      ["workspace git conflict lesson", "/learn/?lesson=git-5-2"],
      ["workspace git team lesson", "/learn/?lesson=git-6-1"],
      ["workspace git actions lesson", "/learn/?lesson=git-7-1"],
      ["workspace react lesson", "/learn/?lesson=react-2-2"],
      ["workspace express lesson", "/learn/?lesson=node-3-2"],
      ["workspace sql lesson", "/learn/?lesson=pg-2-2"],
      ["workspace react task", "/learn/?task=react-3-hard"],
      ["workspace express task", "/learn/?task=node-3-hard"],
      ["workspace sql task", "/learn/?task=pg-3-hard"],
      ["workspace react forms lesson", "/learn/?lesson=react-4-2"],
      ["workspace react fetching lesson", "/learn/?lesson=react-5-2"],
      ["workspace react routing lesson", "/learn/?lesson=react-6-2"],
      ["workspace react order task", "/learn/?task=react-4-hard"],
      ["workspace react notes task", "/learn/?task=react-5-hard"],
      ["workspace react login task", "/learn/?task=react-6-hard"],
      ["workspace react performance lesson", "/learn/?lesson=react-7-2"],
      ["workspace react testing lesson", "/learn/?lesson=react-8-2"],
      ["workspace react project lesson", "/learn/?lesson=react-9-1"],
      ["workspace react cart task", "/learn/?task=react-8-hard"],
      ["workspace react planner task", "/learn/?task=react-9-hard"],
      ["workspace express security lesson", "/learn/?lesson=node-7-1"],
      ["workspace express caching lesson", "/learn/?lesson=node-8-2"],
      ["workspace express deploying lesson", "/learn/?lesson=node-9-2"],
      ["workspace express lock task", "/learn/?task=node-7-hard"],
      ["workspace express cache task", "/learn/?task=node-8-hard"],
      ["workspace express deploy task", "/learn/?task=node-9-hard"],
      ["workspace sql schema lesson", "/learn/?lesson=pg-7-1"],
      ["workspace sql safety lesson", "/learn/?lesson=pg-8-2"],
      ["workspace sql scaling lesson", "/learn/?lesson=pg-9-2"],
      ["workspace sql library task", "/learn/?task=pg-7-hard"],
      ["workspace sql audit task", "/learn/?task=pg-8-hard"],
      ["workspace sql partition task", "/learn/?task=pg-9-hard"],
      ["workspace express database lesson", "/learn/?lesson=node-4-2"],
      ["workspace express auth lesson", "/learn/?lesson=node-5-2"],
      ["workspace express testing lesson", "/learn/?lesson=node-6-2"],
      ["workspace express database task", "/learn/?task=node-4-hard"],
      ["workspace express notes task", "/learn/?task=node-5-hard"],
      ["workspace express register task", "/learn/?task=node-6-hard"],
      ["workspace vue lesson", "/learn/?lesson=vue-3-1"],
      ["workspace vue task", "/learn/?task=vue-9-hard"],
      ["workspace next.js lesson", "/learn/?lesson=next-4-1"],
      ["workspace next.js task", "/learn/?task=next-9-hard"],
      ["workspace angular lesson", "/learn/?lesson=ng-3-1"],
      ["workspace angular task", "/learn/?task=ng-9-hard"],
    ] as const
  ).map(([name, path]) => ({
    name,
    open: async (page: Page) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("witness-tour-done", "1");
        } catch {
          // The sandboxed frames that run code have no storage.
        }
      });
      await page.goto(path);
      await expect(page.locator("#lesson-title, #task-title, main h1").first()).toBeVisible();
    },
  })),
  {
    name: "workspace course map",
    open: async (page) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("witness-tour-done", "1");
        } catch {
          // The sandboxed frames that run code have no storage.
        }
      });
      await page.goto("/learn/?lesson=html-1-1");
      await page.getByRole("button", { name: "Open the course map" }).click();
      await expect(page.getByRole("dialog", { name: "Your courses" })).toBeVisible();
    },
  },
  {
    name: "workspace placement offer",
    open: async (page) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("witness-tour-done", "1");
          sessionStorage.setItem("witness-demo-web-level", "javascript");
          sessionStorage.removeItem("witness-placement-later");
        } catch {
          // The sandboxed frames that run code have no storage.
        }
      });
      await page.goto("/learn/?lesson=html-1-1");
      await expect(page.getByRole("dialog", { name: "Skip what you already know" })).toBeVisible();
    },
  },
  {
    name: "workspace placement test",
    open: async (page) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("witness-tour-done", "1");
          sessionStorage.setItem("witness-demo-web-level", "javascript");
          sessionStorage.setItem("witness-placement-later", "1");
        } catch {
          // The sandboxed frames that run code have no storage.
        }
      });
      await page.goto("/learn/?test=js-placement");
      await expect(page.getByRole("heading", { name: "JavaScript placement test" })).toBeVisible();
    },
  },
  {
    name: "workspace tour",
    open: async (page) => {
      await page.addInitScript(() => {
        try {
          localStorage.removeItem("witness-tour-done");
        } catch {
          // The sandboxed frames that run code have no storage.
        }
      });
      await page.goto("/learn/?lesson=html-1-1");
      await expect(page.getByRole("dialog", { name: "Your course map" })).toBeVisible();
    },
  },
];

const report = (problems: LayoutProblem[]) =>
  problems.map((p) => `${p.kind}: "${p.text}" at ${p.where}: ${p.detail}`);

for (const state of STATES) {
  test(`${state.name}: text stays in its box at every width`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The widths are set here; runs once");
    test.setTimeout(900_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const found: string[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await state.open(page);
      await page.waitForTimeout(150);
      for (const line of report(await findLayoutProblems(page))) found.push(`${width}px ${line}`);
    }
    expect(found).toEqual([]);
  });
}

/** Lights each card in turn and sweeps the lens across its title, checking at each stop. */
async function hoverEveryCard(page: Page, width: number, found: string[]) {
  const titles = page.locator(".glow-card .glow-title:visible");
  const count = await titles.count();
  for (let index = 0; index < count; index += 1) {
    const title = titles.nth(index);
    await title.scrollIntoViewIfNeeded();
    const box = await title.boundingBox();
    if (!box) continue;
    for (const along of [0.05, 0.5, 0.95]) {
      await page.mouse.move(box.x + box.width * along, box.y + box.height / 2);
      await page.waitForTimeout(450);
      const card = await title.evaluate((node) => {
        const host = node.closest(".glow-card");
        if (host && !host.id) host.id = `layout-card-${Math.random().toString(36).slice(2)}`;
        return host ? `#${host.id}` : "body";
      });
      for (const line of report(await findLayoutProblems(page, card))) {
        found.push(`${width}px card ${index + 1} at ${Math.round(along * 100)}% ${line}`);
      }
    }
  }
  await page.mouse.move(0, 0);
}

test("every FAQ answer stays in its box at every width", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "The widths are set here; runs once");
  test.setTimeout(300_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const found: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const questions = page.locator("#faq summary");
    const count = await questions.count();
    for (let index = 0; index < count; index += 1) {
      await questions.nth(index).click();
      for (const line of report(await findLayoutProblems(page, "#faq"))) {
        found.push(`${width}px answer ${index + 1} ${line}`);
      }
    }
  }
  expect(found).toEqual([]);
});

const HOVER_WIDTHS = [320, 390, 600, 768, 1024, 1440] as const;
const HOVER_STATES = STATES.filter((state) =>
  ["landing", "question 1", "question 2", "question 4", "question 5", "question 7"].includes(
    state.name,
  ),
);

for (const state of HOVER_STATES) {
  test(`${state.name}: hover effects keep text in its box`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "The widths are set here; runs once");
    test.setTimeout(1_800_000);
    const found: string[] = [];
    for (const width of HOVER_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await state.open(page);
      await hoverEveryCard(page, width, found);
    }
    expect(found).toEqual([]);
  });
}
