import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { avoidFirefoxAriaReflectionCrash } from "./support/firefox";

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

test("loads without console errors or hydration warnings", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(page.locator("canvas.line-art")).toHaveAttribute("data-ready", "true");
  expect(problems).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`meets WCAG 2.2 AA in the ${theme} theme`, async ({ page, browserName }) => {
    await avoidFirefoxAriaReflectionCrash(page, browserName);
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark)/);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
}

test("the demo coaches a student through writing, running and scoring a line", async ({ page }) => {
  await page.goto("/");
  const line = page.getByLabel("Line 5: type the missing code");
  await line.fill("total = price");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("Not yet. Line 5 needs a fix.")).toBeVisible();

  await page.getByRole("button", { name: "Show a nudge (−20)" }).click();
  await expect(page.getByText(/grow by one price/)).toBeVisible();

  await line.fill("total += price;");
  await expect(page.getByText("3 of 3 ideas in your line")).toBeVisible();
  await line.press("Enter");
  await expect(page.getByText("Correct. Your code works.")).toBeVisible();
  await expect(page.getByRole("meter", { name: "Score" })).toHaveAttribute("aria-valuenow", "80");
});

test("ghost writing predicts the next characters when the student pauses", async ({ page }) => {
  await page.goto("/");
  const line = page.getByLabel("Line 5: type the missing code");
  await line.click();
  await line.pressSequentially("tot");
  await expect(page.getByRole("button", { name: /Use the faded text “al”/ })).toBeVisible();
  await line.press("Tab");
  await expect(line).toHaveValue("total");
});

test("each track has its own exercise, kept in the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Data" }).click();
  await expect(page).toHaveURL(/track=data/);
  await page.getByLabel("Line 4: type the missing code").fill("GROUP BY city");
  await page.getByRole("button", { name: "Run code" }).click();
  await expect(page.getByText("Correct. Your code works.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
});

test("track tabs work from the keyboard", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "No hardware keyboard on phones");
  await page.goto("/");
  await page.getByRole("tab", { name: "Web dev" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "AI/ML" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Data" })).toHaveAttribute("aria-selected", "true");
});

test("a shared link opens the same track", async ({ page }) => {
  await page.goto("/?track=hft");
  await expect(page.getByText(/without copying the whole book/)).toBeVisible();
});

test("a first-time coder can finish the four beginner levels", async ({ page }) => {
  await page.goto("/#first-code");
  const name = page.getByLabel("Your name");
  // The lesson loads lazily. Typing into its prerendered HTML before React takes over is lost,
  // so retry the first answer until the lesson responds.
  await expect(async () => {
    await name.fill("Gurleen");
    await name.press("Enter");
    await expect(page.getByText("Hello, Gurleen")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "Next level: Fill in the blank" }).click();
  const city = page.getByLabel("Value for city");
  await city.fill('"Delhi"');
  await city.press("Enter");
  await page.getByRole("button", { name: "Next level: Predict, then run" }).click();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Next level: Finish the TODO" }).click();
  const line = page.getByLabel("Your line of code");
  await line.fill('print("Hi " + friend)');
  await line.press("Enter");
  await expect(page.getByText("You just wrote your first four programs.")).toBeVisible();
});

test("the tracks map shows which tracks use a language", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "The map is drawn on wide screens");
  await page.goto("/#paths");
  await page.getByRole("button", { name: "C++", exact: true }).click();
  await expect(page.getByRole("button", { name: "C++", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the theme toggle switches and remembers the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all content is readable", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("AI can write code.");
    await expect(page.getByText("Try it yourself. No sign-up.")).toBeVisible();
    await expect(page.getByText("Questions students ask")).toBeVisible();
  });
});

test("section headings turn orange under the pointer without moving", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Needs a mouse");
  await page.goto("/#paths");
  const heading = page.getByRole("heading", {
    level: 2,
    name: "Six tracks. One place to learn them.",
  });
  await heading.scrollIntoViewIfNeeded();
  const before = await heading.boundingBox();
  await heading.hover();
  await expect(heading.locator("xpath=..")).toHaveAttribute("data-spot", "on");
  expect(await heading.boundingBox()).toEqual(before);
});

test("a student writes a whole practical from the lab manual", async ({ page }) => {
  await page.goto("/#lab-manual");
  const section = page.locator("#lab-manual");
  const tap = (name: string) => section.getByRole("button", { name, exact: true }).click();

  // The section loads lazily; retry the first choice until React has taken it over.
  await expect(async () => {
    await tap("C");
    await expect(section.getByRole("button", { name: "C", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 1000 },
    );
  }).toPass();
  await tap("largest");
  await tap("Next: Algorithm");
  for (const step of [
    "Start.",
    "Read three numbers a, b and c.",
    "If a is greater than both b and c, a is the largest.",
    "Otherwise, if b is greater than c, b is the largest.",
    "Otherwise, c is the largest.",
    "Print the largest number.",
    "Stop.",
  ]) {
    await tap(step);
  }
  await tap("Next: Flowchart");
  await section.getByRole("button", { name: /^Parallelogram/ }).click();
  await section.getByRole("button", { name: /^Diamond/ }).click();
  await section.getByRole("button", { name: /^Oval/ }).click();
  await tap("Next: Program");
  await tap("b > c");
  await tap("Next: Output and result");
  await tap("Run");
  await section.getByRole("button", { name: /written, run and its output verified/ }).click();
  await expect(section.getByRole("article", { name: "Your practical file" })).toContainText(
    "else if (b > c)",
  );
});

test("a section whose code can't load is replaced, and the rest of the page keeps working", async ({
  page,
}) => {
  // Every request for the tracks map's chunk fails, as on a dropped connection or after a
  // release removed it. The page may reload once to look for a newer release.
  await page.route(/\/TracksMap-[^/]+\.js$/, (route) => route.abort());
  await page.goto("/");

  const fallback = page.locator("#paths");
  await expect(fallback.getByRole("button", { name: "Load the page again" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // The other lazy sections still load and respond.
  await expect(page.locator("#lab-manual")).toBeVisible();
  await expect(page.locator("#first-code")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await page.getByRole("button", { name: /theme/i }).first().click();
});

test("follows the system's dark mode even when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage is blocked", "SecurityError");
      },
    });
  });
  await page.emulateMedia({ colorScheme: "dark" });
  const problems = collectProblems(page);
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(problems).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every section is already in the page and visible", async ({ page }) => {
    await page.goto("/");
    for (const id of ["first-code", "paths", "lab-manual", "advantages", "faq"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.locator('[hidden][id^="S:"]')).toHaveCount(0);
  });

  test("the account page shows its form and story", async ({ page }) => {
    await page.goto("/auth/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("figure").first()).toBeVisible();
  });
});
