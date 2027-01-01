import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { withEveryPlan } from "./support/plans";

const noSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await withEveryPlan(page);
});

test("the sample batch shows who learns, what's hard and every student", async ({ page }) => {
  await page.goto("campus/");
  await expect(page.getByRole("heading", { level: 1, name: "Placement Batches" })).toBeVisible();
  await page.getByRole("link", { name: /Sample batch/ }).click();
  await expect(page.getByText("these students are made up")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Topics to teach again" })).toBeVisible();
  const table = page.getByRole("region", { name: "Students of the batch" });
  await expect(table.getByRole("row")).toHaveCount(43);
  await page.getByRole("combobox", { name: "Show students who" }).selectOption("new");
  await expect(table.getByRole("row")).toHaveCount(4);
  await page.getByRole("combobox", { name: "Show students who" }).selectOption("all");
  await table.getByRole("button", { name: "Student", exact: true }).click();
  await expect(table.getByRole("row").nth(1)).toContainText("Student 01");
  await page.getByRole("searchbox").fill("sample-07");
  await expect(table.getByRole("row")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download as CSV" }).click();
  const file = await readFile(await (await download).path(), "utf8");
  expect(file.trim().split("\r\n")).toHaveLength(43);
  expect(await noSideways(page)).toBeLessThanOrEqual(0);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  if (process.env["SHOTS"])
    await page.screenshot({
      path: `${process.env["SHOTS"]}/campus-${test.info().project.name}.png`,
      fullPage: true,
    });
});

test("a batch is made, joined with its link after agreeing, left, and deleted", async ({
  page,
}) => {
  await page.goto("dashboard/?tab=college");
  await page.getByRole("link", { name: "For placement cells" }).click();
  await page.getByRole("button", { name: "Make batch" }).click();
  await expect(page.getByRole("alert")).toContainText("Write the batch's name");
  await page.getByLabel("Batch name").fill("CSE 2027");
  await page.getByLabel("College").fill("Chandigarh University");
  await page.getByRole("button", { name: "Make batch" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "CSE 2027" })).toBeVisible();
  await expect(page.getByText("Nobody has joined yet")).toBeVisible();
  const report = page.url();
  const code = (await page.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).textContent()) ?? "";

  await page.goto(`campus/?join=${code.toLowerCase()}`);
  await expect(page.getByText("They never see")).toBeVisible();
  await expect(page.getByText("Mock interviews and your resume")).toBeVisible();
  await page.getByRole("button", { name: "Join batch" }).click();
  await expect(page.getByRole("alert")).toContainText("roll number");
  await page.getByLabel("Your roll number").fill("21BCS1001");
  await page.getByRole("button", { name: "Join batch" }).click();
  await expect(page.getByRole("alert")).toContainText("Tick the box");
  await page.getByRole("checkbox").check();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  if (process.env["SHOTS"])
    await page.screenshot({
      path: `${process.env["SHOTS"]}/campus-join-${test.info().project.name}.png`,
      fullPage: true,
    });
  await page.getByRole("button", { name: "Join batch" }).click();
  await expect(page.getByRole("status")).toContainText("You joined CSE 2027");

  await page.goto(report);
  await expect(page.getByRole("region", { name: "Students of the batch" })).toContainText(
    "21BCS1001",
  );
  await page.goto("campus/?join=");
  await page.getByRole("button", { name: "Leave CSE 2027" }).click();
  await expect(page.getByText("Batches you're in")).toHaveCount(0);
  await page.goto(report);
  await expect(page.getByText("Nobody has joined yet")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete batch" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Placement Batches" })).toBeVisible();
  await expect(page.getByRole("link", { name: /CSE 2027/ })).toHaveCount(0);
  await page.goto("campus/?join=zzzz");
  await expect(page.getByRole("alert")).toContainText("eight letters");
  expect(await noSideways(page)).toBeLessThanOrEqual(0);
});
