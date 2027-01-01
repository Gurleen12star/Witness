import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { withEveryPlan } from "./support/plans";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await withEveryPlan(page);
});

test("every chapter has its idea in Hindi, and it stays open", async ({ page }) => {
  await page.goto("ai/?tab=learn&lesson=ai-ml-5-deep");
  const button = page.getByRole("button", { name: /Explain in Hindi/ });
  await button.click();
  const note = page.getByRole("region", { name: "The main idea in Hindi" });
  await expect(note.locator("p[lang=hi]")).toContainText("Overfitting");
  const axe = await new AxeBuilder({ page }).include("main").analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  await page.goto("fundamentals/?tab=learn&lesson=ai-os-5-deep");
  await expect(note.locator("p[lang=hi]")).toContainText("Deadlock");
  await page.getByRole("button", { name: /Close Hindi/ }).click();
  await expect(note).toHaveCount(0);
});

test("a browser that translates gives the whole chapter in Hindi, and back", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>)["Translator"] = {
      availability: () => Promise.resolve("available"),
      create: () => Promise.resolve({ translate: (text: string) => Promise.resolve(`हि ${text}`) }),
    };
  });
  await page.goto("dsa/?tab=learn&lesson=ai-arr-3-deep");
  await page.getByRole("button", { name: /Explain in Hindi/ }).click();
  await page.getByRole("button", { name: "Whole chapter in Hindi" }).click();
  await expect(page.getByText("Translated by your browser")).toBeVisible();
  await expect(page.locator(".book [lang=hi] p").first()).toContainText("हि ");
  await page.getByRole("button", { name: "Back to English" }).click();
  await expect(page.locator(".book [lang=hi]")).toHaveCount(0);
});

test("data saver leaves the big editor and the moving background out", async ({ page }) => {
  await page.goto("dashboard/?tab=profile");
  await page.getByRole("group", { name: "Data saver" }).getByText("On", { exact: true }).click();
  const big: string[] = [];
  page.on("request", (request) => {
    if (/monaco|renderer-|toggleHighContrast/.test(request.url())) big.push(request.url());
  });
  await page.goto("learn/?task=html-1-easy");
  const code = page.getByRole("button", { name: "Code", exact: true });
  const full = page.getByRole("button", { name: /Load the full editor/ });
  await code.or(full).first().waitFor();
  if (await code.isVisible()) await code.click();
  await full.waitFor();
  expect(big).toEqual([]);
  await full.click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible();
});

test.describe("without internet", () => {
  test.use({ serviceWorkers: "allow" });
  test("a saved course opens and its lessons count; other pages say what works", async ({
    page,
    context,
  }) => {
    await page.goto("dsa/?tab=learn&course=dsa_bits");
    await page.getByRole("button", { name: "Save for offline" }).click();
    await expect(page.getByText("It opens without internet")).toBeVisible({ timeout: 60_000 });
    await context.setOffline(true);
    await expect(page.getByText(/^No internet\. What you opened/)).toBeVisible();
    await page.goto("dsa/?tab=learn&lesson=ai-bits-2-deep");
    await expect(page.getByRole("heading", { level: 1, name: "XOR and Pairs" })).toBeVisible();
    await page.getByRole("button", { name: /^Mark 2\.1 as read/ }).click();
    await expect(page.getByRole("button", { name: "Section read" }).first()).toBeVisible();
    await page.goto("auth/");
    await expect(page.getByRole("heading", { name: "No internet" })).toBeVisible();
    await page.getByRole("link", { name: "DSA" }).click();
    await expect(page.locator("h1").first()).toBeVisible();
    await context.setOffline(false);
    await page.goto("dsa/?tab=profile");
    await page.getByRole("button", { name: "Remove them" }).click();
    await expect(page.getByText(/Nothing yet\. Open a course/)).toBeVisible();
  });
});
