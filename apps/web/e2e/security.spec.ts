import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/**
 * Serves the built pages with the Content-Security-Policy the build wrote for hosts, and fails on
 * any violation. upgrade-insecure-requests is left out only because the preview server is plain
 * http; everything else is exactly what production sends.
 */
const csp = /Content-Security-Policy: (.+)/
  .exec(readFileSync(new URL("../dist/_headers", import.meta.url), "utf8"))?.[1]
  ?.replace(/;\s*upgrade-insecure-requests/, "");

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
    await page.route("**/*", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: { ...response.headers(), "content-security-policy": csp ?? "" },
      });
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
