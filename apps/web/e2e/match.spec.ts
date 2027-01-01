import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { withEveryPlan } from "./support/plans";

/** Resume against job advert, in the browser: on full stack and on a desk. */
const ADVERT = `Backend Developer Intern
What you'll need
- Python with Django or FastAPI, and SQL
- Experience with Docker
- Operating systems and computer networks
Nice to have
- React is a plus`;
const RESUME = `Ravi Kumar
ravi@example.com  98765 43210
Projects
- Built a library app with Django for 200 students
- Worked on the reports
Skills
Python, SQL, Git
Date of Birth: 1 May 2005`;

async function sound(page: Page, where: string) {
  await page.waitForTimeout(800);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
  const spill = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(spill, where).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => withEveryPlan(page));

test("full stack: a resume from a file is compared, and nothing leaves the browser", async ({
  page,
}) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") sent.push(request.url());
  });
  await page.goto("/dashboard/?tab=hiring");
  await page.getByRole("link", { name: /Resume and job match/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Resume and Job Match" })).toBeVisible();
  await sound(page, "the form");
  await page.getByRole("button", { name: "Compare them" }).click();
  await expect(page.getByRole("alert")).toContainText("Your resume is missing");
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "resume.txt", mimeType: "text/plain", buffer: Buffer.from(RESUME) });
  await expect(page.getByLabel("Your resume")).toHaveValue(/library app/);
  await page.getByLabel("The job advert").fill(ADVERT);
  await page.getByRole("button", { name: "Compare them" }).click();
  await expect(page.getByText("Backend Developer Intern")).toBeVisible();
  const musts = page.getByRole("region", { name: "What they must have" });
  await expect(musts.getByRole("listitem").filter({ hasText: "Django" }).first()).toContainText(
    "Shown",
  );
  await expect(musts.getByRole("listitem").filter({ hasText: "Docker" })).toContainText("Missing");
  await expect(page.getByRole("region", { name: "What would be nice" })).toContainText("React");
  await expect(page.getByText(/Take out date of birth/)).toBeVisible();
  await sound(page, "the result");
  await page.getByLabel("What did you do?").fill("built a library app");
  await page.getByLabel("With what?").fill("Django");
  await page.getByLabel("What came out of it, in a number?").fill("used by 200 students");
  await expect(
    page.getByText("Built a library app with Django, used by 200 students."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Change the texts" }).click();
  await page.getByRole("button", { name: "Clear both" }).click();
  expect(await page.evaluate(() => localStorage.getItem("witness-match"))).toBeNull();
  expect(sent).toEqual([]);
});

test("a desk: the course of a missing skill opens on its own track", async ({ page }) => {
  await page.goto("/data/?tab=hiring&view=match");
  await page.getByLabel("Your resume").fill(RESUME);
  await page.getByLabel("The job advert").fill(ADVERT);
  await page.getByRole("button", { name: "Compare them" }).click();
  if (process.env.SHOTS) await page.waitForTimeout(900);
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/match-${String(page.viewportSize()?.width)}.png`,
      fullPage: true,
    });
  await page.getByRole("link", { name: /Learn it.*Operating systems/ }).click();
  await expect(page).toHaveURL(/fundamentals.*course=os/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Operating Systems/i);
});
