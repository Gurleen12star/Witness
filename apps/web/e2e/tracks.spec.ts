import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { settled } from "./support/settled";

/**
 * The tracks beside AI and full stack: every tab of the data, fundamentals, DSA and HFT desks opens
 * without errors, is accessible and fits the screen; labs, the design room and the public pages work.
 */

const DESKS = [
  { path: "/data/", track: "data_science", role: "data_analyst", tabs: ["lab"] },
  { path: "/fundamentals/", track: "fundamentals", role: "sde_1", tabs: [] },
  { path: "/dsa/", track: "dsa", role: "sde_1", tabs: [] },
  { path: "/hft/", track: "hft", role: "quant_trader", tabs: [] },
] as const;

async function withPlans(page: Page) {
  await page.addInitScript(
    (desks) => {
      localStorage.setItem("witness-tour-done", "1");
      for (const { track, role } of desks)
        localStorage.setItem(
          `witness-desk-${track}`,
          JSON.stringify({
            answers: {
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
            },
            completedAt: "2026-12-01T00:00:00.000Z",
          }),
        );
    },
    DESKS.map(({ track, role }) => ({ track, role })),
  );
}

function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !/Failed to load resource|ERR_/i.test(message.text()))
      problems.push(message.text());
  });
  // The runner's sandboxed frame has no storage, by design.
  page.on("pageerror", (error) => {
    if (!/sandboxed/.test(error.message)) problems.push(error.message);
  });
  return problems;
}

async function expectSound(page: Page, where: string) {
  await settled(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
  const spill = await page.evaluate(
    () =>
      document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth),
  );
  expect(spill, where).toBeLessThanOrEqual(0);
}

for (const desk of DESKS)
  test(`every tab of ${desk.path} opens, reads well and fits`, async ({ page }) => {
    test.slow();
    await withPlans(page);
    const problems = collectProblems(page);
    for (const tab of [
      "",
      "learn",
      "practice",
      "roadmaps",
      "hiring",
      "college",
      "college&view=labs",
      "college&view=marks",
      "college&view=project",
      "college&view=viva",
      "progress",
      "profile",
      ...desk.tabs,
    ]) {
      await page.goto(`${desk.path}${tab && `?tab=${tab}`}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectSound(page, `${desk.path} ${tab || "home"}`);
    }
    expect(problems).toEqual([]);
  });

test("a system is drawn, run, written down, defended and marked", async ({ page }, info) => {
  await withPlans(page);
  await page.goto("/fundamentals/?tab=practice&set=sys_design");
  await page.getByRole("link", { name: "Practice A Rate Limiter" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "A Rate Limiter" })).toBeVisible();
  // A small screen shows one of the three columns at a time.
  const show = async (name: string) => {
    if (info.project.name.startsWith("mobile"))
      await page.getByRole("button", { name, exact: true }).click();
  };
  await show("Whiteboard");
  await page.getByRole("button", { name: "Start me off with four boxes" }).click();
  // Run follows the arrows one step at a time, forwards and back, and with a part switched off.
  await page.getByRole("button", { name: "Run the flow" }).click();
  const flow = page.getByRole("region", { name: "The flow, step by step" });
  await expect(flow.getByText("Step 1 of 3")).toBeVisible();
  await flow.getByRole("button", { name: "Next", exact: true }).click();
  await expect(flow.getByText("Step 2 of 3")).toBeVisible();
  await flow.getByRole("button", { name: "Back", exact: true }).click();
  await expect(flow.getByText("Step 1 of 3")).toBeVisible();
  await expectSound(page, "the running flow");
  await flow.getByRole("button", { name: "Skip to the end" }).click();
  await expect(flow.getByText(/The request has been everywhere/)).toBeVisible();
  await flow.getByLabel("What if this fails?").selectOption({ index: 1 });
  await expect(flow.getByText(/nothing answers/)).toBeVisible();
  await flow.getByRole("button", { name: "Back to drawing" }).click();
  await show("Problem");
  await page.getByRole("button", { name: "Check my drawing" }).click();
  await expect(page.getByText(/^\d of 5 parts$/)).toBeVisible();
  await show("Steps");
  await page
    .getByRole("textbox", { name: "What It Must Do" })
    .fill("Refuse calls above the plan with status 429 and tell the customer when to retry.");
  await page.getByRole("button", { name: "Check this part" }).click();
  await expect(page.getByText("There: Refuse calls above the plan")).toBeVisible();
  await expectSound(page, "the steps");
  await page.getByRole("button", { name: "Next: Witty asks" }).click();
  await page.getByRole("button", { name: "Give me a hint" }).click();
  await expect(page.getByText("Hint 1.")).toBeVisible();
  await page
    .getByRole("textbox")
    .first()
    .fill("I would count every call for a customer in memory.");
  await page.getByRole("button", { name: "Answer Witty" }).click();
  await expect(page.getByRole("region", { name: "Witty's reply" })).toBeVisible();
  await expectSound(page, "Witty's questions");
  await page.getByRole("button", { name: "Hand in and see the report" }).click();
  await expect(page.getByRole("img", { name: /^Score/ })).toBeVisible();
  await expectSound(page, "the report");
  // What was written survives a reload.
  await page.reload();
  await show("Steps");
  await expect(page.getByRole("textbox", { name: "What It Must Do" })).toHaveValue(/429/);
});

test("a network is repaired in a lesson, and a ping gets through", async ({ page }) => {
  await withPlans(page);
  await page.goto("/fundamentals/?tab=learn&lesson=ai-cn-2-start");
  await page.getByRole("button", { name: /^Office, computer/i }).press("Enter");
  await page.getByRole("textbox", { name: /IP address/ }).fill("192.168.1.11");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("The network works")).toBeVisible();
});

test("a sheet lab shows its result as a table", async ({ page }) => {
  await withPlans(page);
  await page.goto("/learn/?lesson=ai-pbi-3-lab");
  // On a phone the editor and its Run button are under the Code tab.
  const code = page.getByRole("button", { name: "Code", exact: true });
  await expect(page.getByRole("heading", { name: "Share of Its Region" })).toBeVisible();
  if (await code.isVisible()) await code.click();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Result" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("cell", { name: "Pune" })).toBeVisible();
});

test("the public pages need no script and lead to each other", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/tracks/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Data structures and algorithms" })
    .click();
  await expect(page).toHaveURL(/\/tracks\/dsa\/$/);
  await page.getByRole("link", { name: "Graphs", exact: true }).click();
  await expect(page).toHaveURL(/\/courses\/dsa-graphs\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Graphs");
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await expect(page.locator("details").first()).toBeVisible();
  expect(await page.locator('script[type="module"]').count()).toBe(0);
  await context.close();
});

test("the public pages are accessible", async ({ page }) => {
  for (const path of ["/tracks/", "/tracks/hft/", "/courses/os/"]) {
    await page.goto(path);
    await expectSound(page, path);
  }
});
