import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * Serves the built pages with the Content-Security-Policy the build wrote for hosts, and fails on
 * any violation. upgrade-insecure-requests is left out only because the preview server is plain
 * http; everything else is exactly what production sends.
 */
const headersFile = readFileSync(new URL("../dist/_headers", import.meta.url), "utf8");
const csp = /Content-Security-Policy: (.+)/
  .exec(headersFile)?.[1]
  ?.replace(/;\s*upgrade-insecure-requests/, "");
/** The runner page's own policy, which replaces the site's on /runner/. */
const runnerCsp = /\/runner\/\*\n(?:.*\n)*?\s+Content-Security-Policy: (.+)/.exec(headersFile)?.[1];

for (const path of [
  "/",
  "/auth/",
  "/auth/continue/?step=forgot",
  "/legal/",
  "/start/",
  "/learn/",
]) {
  test(`${path} works under the production Content-Security-Policy`, async ({ page }) => {
    expect(csp, "dist/_headers has a Content-Security-Policy; run pnpm build").toBeTruthy();
    expect(runnerCsp, "dist/_headers has the runner's policy").toBeTruthy();
    await page.route("**/*", async (route) => {
      const response = await route.fetch();
      const policy = new URL(route.request().url()).pathname.startsWith("/runner/")
        ? runnerCsp
        : csp;
      await route.fulfill({
        response,
        headers: { ...response.headers(), "content-security-policy": policy ?? "" },
      });
    });
    await page.addInitScript(() => {
      try {
        localStorage.setItem("witness-tour-done", "1");
      } catch {
        // Sandboxed frames have no storage.
      }
    });
    const violations: string[] = [];
    page.on("console", (message) => {
      if (/Content.Security.Policy|Refused to/i.test(message.text()))
        violations.push(message.text());
    });
    page.on("pageerror", (error) => violations.push(error.message));

    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(path);
    // The theme script ran (it's the one inline script), and the page hydrated.
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /theme/i }).first().click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    expect(violations).toEqual([]);
  });
}

/** Witty waits behind its button until a student asks for it. */
async function openWitty(page: Page) {
  const button = page.getByRole("button", { name: "Ask Witty", exact: true });
  if (await button.isVisible()) await button.click();
}

test("students' code runs under the production policies, apart from Witness", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.startsWith("mobile"), "Running code is for laptops and tablets");
  test.setTimeout(60_000);
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    const policy = new URL(route.request().url()).pathname.startsWith("/runner/") ? runnerCsp : csp;
    await route.fulfill({
      response,
      headers: { ...response.headers(), "content-security-policy": policy ?? "" },
    });
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // Sandboxed frames have no storage.
    }
  });
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content.Security.Policy|Refused to/i.test(message.text())) violations.push(message.text());
  });
  await page.goto("/learn/?lesson=html-1-1");
  await page.getByRole("button", { name: "Start in the editor" }).click();
  const frame = page
    .frameLocator('iframe[title="Your page"]')
    .frameLocator('iframe[title="Your page"]');
  // The practice file has only a comment; Witty's list gives the page something to show.
  // On a tablet, the lesson, the code and Witty are three tabs at the bottom.
  const tabs = testInfo.project.name.startsWith("tablet");
  if (tabs) await page.getByRole("button", { name: "Witty", exact: true }).click();
  await openWitty(page);
  await page.getByLabel("Ask Witty").fill("add a numbered list");
  await page.keyboard.press("Enter");
  if (tabs) {
    await expect(
      page.getByRole("list", { name: "Conversation with Witty" }).getByRole("listitem"),
    ).not.toHaveCount(1);
    await page.getByRole("button", { name: "Code", exact: true }).click();
  }
  await expect(frame.getByText("First step")).toBeVisible({ timeout: 20_000 });
  // The page can't reach Witness: it has an origin of its own.
  const reach = await page
    .frameLocator('iframe[title="Your page"]')
    .locator("body")
    .evaluate(() => {
      try {
        return String(window.parent.document.cookie);
      } catch {
        return "blocked";
      }
    });
  expect(reach).toBe("blocked");
  expect(violations).toEqual([]);
});
