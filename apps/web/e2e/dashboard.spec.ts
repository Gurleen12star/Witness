import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { settled } from "./support/settled";

/**
 * The dashboard in the preview build: where a student lands after signing in. Its tabs move
 * without reloading, the Learn tab opens a course's roadmap, Practice filters problems and opens
 * them in the workspace (which leads back here), the profile saves, and every tab passes
 * WCAG 2.2 AA in both themes without spilling sideways.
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
  await settled(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
      if (!localStorage.getItem("witness-demo-activity")) {
        const day = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());
        localStorage.setItem("witness-demo-activity", JSON.stringify({ [day]: 3 }));
      }
    } catch {
      // Frames that run code have no storage.
    }
  });
});

test("the tabs move without reloading, and back returns to the last tab", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/dashboard/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good|Up late/);
  await expect(
    page
      .getByText("1 day in a row", { exact: false })
      .or(page.getByText("You learned yesterday or today")),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Dashboard" }).locator("visible=true");
  await nav.getByRole("link", { name: "Practice" }).click();
  await expect(page).toHaveURL(/tab=practice/);
  await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeFocused();
  await nav.getByRole("link", { name: "Learn" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Practice" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("Learn opens a course's roadmap and a course outside the plan can be added", async ({
  page,
}) => {
  await page.goto("/dashboard/?tab=learn");
  await page.getByRole("button", { name: /^HTML/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "HTML" })).toBeVisible();
  await expect(page.getByRole("link", { name: /What a web page is made of/ })).toBeVisible();
  await page.getByRole("button", { name: "All courses" }).click();
  await page.getByRole("button", { name: /^Next\.js/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Next.js" })).toBeVisible();
  await expect(page.getByText("lessons are being written")).toHaveCount(0);
  await expect(page.getByText("Pages and routes").first()).toBeVisible();
});

test("Practice filters problems, opens one in the workspace, and the workspace leads back", async ({
  page,
}) => {
  await page.goto("/dashboard/?tab=practice&topic=all");
  await page
    .getByRole("group", { name: "Course" })
    .getByRole("button", { name: "JavaScript" })
    .click();
  await page.getByRole("searchbox", { name: "Search problems" }).fill("two sum");
  const rows = page.getByRole("row");
  await expect(rows).toHaveCount(2);
  await page.getByRole("link", { name: "Two sum" }).click();
  await expect(page).toHaveURL(/learn\/\?task=p-js-two-sum/);
  await expect(page.getByRole("heading", { name: "Two sum" })).toBeVisible();
  await page.getByRole("link", { name: "Back to your dashboard" }).click();
  await expect(page).toHaveURL(/dashboard/);
});

test("a practice set opens from its card, and the workspace moves between its problems", async ({
  page,
}) => {
  await page.goto("/dashboard/?tab=practice");
  await page.getByRole("button", { name: /Practice JavaScript/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Practice JavaScript" })).toBeVisible();
  const topic = page.getByRole("button", { name: /Strings/ });
  await topic.click();
  await expect(topic).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Start practising" }).click();
  await expect(page).toHaveURL(/task=p-js-celsius/);
  const bar = page.getByRole("navigation", { name: "Practice problems" });
  await expect(bar.getByText(/^1 \/ \d+$/)).toBeVisible();
  await bar.getByRole("button", { name: /^Next:/ }).click();
  await expect(page.getByRole("heading", { name: "Even or odd" })).toBeVisible();
  await expect(bar.getByText(/^2 \/ \d+$/)).toBeVisible();
  await bar.getByRole("button", { name: "Practice JavaScript" }).click();
  await expect(page.getByRole("dialog", { name: "Practice JavaScript" })).toBeVisible();
});

test("Roadmaps open a journey with its road map, and the Learn menu leads to a course", async ({
  page,
}) => {
  await page.goto("/dashboard/?tab=roadmaps");
  await page.getByRole("button", { name: /Full stack for service companies/ }).click();
  await expect(page).toHaveURL(/map=service-full-stack/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Full stack for service companies" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Enterprise back end" })).toBeVisible();
  // The road: a checkpoint per level, the first one marked as where the student is.
  await expect(page.getByRole("button", { name: /^Level 1 · You are here/ })).toBeVisible();
  await page.getByRole("button", { name: /^Level 2 · Ahead Enterprise back end/ }).click();
  await expect(page.getByRole("heading", { name: "Enterprise back end" })).toBeInViewport();
  await page.getByRole("button", { name: "All roadmaps" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Roadmaps" })).toBeVisible();

  const courses = page
    .locator("header")
    .getByRole("button", { name: "Learn menu: learning paths and courses" })
    .locator("visible=true");
  await courses.click();
  await expect(courses).toHaveAttribute("aria-expanded", "true");
  await page
    .locator("#learn-menu")
    .getByRole("button", { name: /^Front end/ })
    .first()
    .click();
  await page
    .locator("#learn-menu")
    .getByRole("button", { name: /^React/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "React" })).toBeVisible();
  await courses.click();
  await page.keyboard.press("Escape");
  await expect(courses).toHaveAttribute("aria-expanded", "false");
});

test("the profile saves its details and shows them", async ({ page }) => {
  await page.goto("/dashboard/?tab=profile");
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("College").fill("COEP Technological University");
  await page.getByLabel("GitHub username").fill("not a name");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Letters, numbers and hyphens only")).toBeVisible();
  await page.getByLabel("GitHub username").fill("asha-rao");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toHaveText("Profile saved");
  await expect(page.getByText("COEP Technological University")).toBeVisible();
  await expect(page.getByRole("link", { name: "@asha-rao" })).toBeVisible();
  // Skills and projects are written in place, and kept.
  await page.getByLabel("Add a skill").fill("Python, SQL, python");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Remove Python" })).toBeVisible();
  const projects = page.getByRole("region", { name: "Projects" });
  await projects.getByRole("button", { name: "Add a project" }).click();
  await projects.getByRole("button", { name: "Save", exact: true }).click();
  await expect(projects.getByRole("alert")).toContainText("is empty");
  await projects.getByLabel("What it's called").fill("Mess planner");
  await projects.getByLabel("Link").fill("github.com/asha-rao/mess");
  await projects.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(projects.getByRole("heading", { name: "Mess planner" })).toBeVisible();
  await expect(projects.getByRole("link", { name: /github.com\/asha-rao\/mess/ })).toBeVisible();
  await projects.getByRole("button", { name: "Change Mess planner" }).click();
  await projects.getByRole("button", { name: "Delete" }).click();
  await expect(projects.getByRole("heading", { name: "Mess planner" })).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`every tab is accessible and fits the screen in the ${theme} theme`, async ({ page }) => {
    // Ten views, each scanned by axe, one of them with every practice problem listed.
    test.slow();
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.addInitScript((value) => localStorage.setItem("witness-theme", value), theme);
    for (const tab of [
      "",
      "?tab=roadmaps",
      "?tab=roadmaps&map=service-full-stack",
      "?tab=learn",
      "?tab=learn&course=react",
      "?tab=practice",
      "?tab=practice&topic=react",
      "?tab=practice&topic=all",
      "?tab=progress",
      "?tab=profile",
    ]) {
      await page.goto(`/dashboard/${tab}`);
      await expect(page.locator("#tab-title")).toBeVisible();
      await expectNoSidewaysScroll(page, `${theme} ${tab || "home"}`);
      await expectAccessible(page, `${theme} ${tab || "home"}`);
    }
  });
}
