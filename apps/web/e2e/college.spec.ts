import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { storedZip } from "./support/zip";

/**
 * College work in the preview build: a Word lab sheet that becomes labs, a program checked with its
 * samples, exam answers by marks, a project explained line by line, and a viva on it.
 */
async function expectSound(page: Page, where: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .exclude(".monaco-editor")
    .analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
  const spill = await page.evaluate(
    () =>
      document.documentElement.scrollWidth - (window.visualViewport?.width ?? window.innerWidth),
  );
  expect(spill, where).toBeLessThanOrEqual(0);
}
const word = (lines: string[]) =>
  storedZip({
    "word/document.xml": `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${lines.map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join("")}</w:body></w:document>`,
  });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
    } catch {
      // Frames that run code have no storage.
    }
  });
});

test("a lab sheet becomes labs: write, run, check, and take the file", async ({ page }) => {
  await page.goto("/dashboard/?tab=college");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("College");
  await page.waitForTimeout(700);
  await expectSound(page, "college");
  await page
    .getByRole("link", { name: /^Lab work/i })
    .first()
    .click();
  await page.getByLabel("Choose a file").setInputFiles({
    name: "OS lab.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: word([
      "Student Name: A. Student",
      "Experiment No. 1",
      "Aim: To simulate the round robin scheduling algorithm.",
      "Software Required: GCC",
      "Experiment No. 2",
      "Aim: To check whether a number is even or odd.",
    ]),
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("OS lab");
  await page.getByRole("button", { name: /even or odd/ }).click();
  const room = page.getByRole("dialog", { name: /^Lab:/ });
  await expect(room.getByRole("heading", { name: "Aim" })).toBeVisible();
  await expect(room.getByText("From your sheet")).toBeVisible();
  await room
    .getByLabel("Write it in your own words")
    .fill("To read a whole number and print whether it is even or odd.");
  await room.getByRole("button", { name: "Check it" }).click();
  await expect(room.getByText(/That's how it stands in a practical file/)).toBeVisible();
  await page.waitForTimeout(500);
  await expectSound(page, "lab room");

  // The empty program gets no sample right, and says what's expected.
  const mine = room.getByRole("button", { name: "My program", exact: true });
  if (await mine.isVisible()) await mine.click();
  await room.getByRole("button", { name: "Check my program" }).click();
  await expect(room.getByText(/^0 of \d samples are right/)).toBeVisible();
  // A right program, kept from an earlier visit, passes them all.
  await room.getByRole("button", { name: "Leave" }).click();
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((name) => name.startsWith("witness-college-lab-"));
    localStorage.setItem(
      key ?? "",
      JSON.stringify({
        language: "python",
        code: "n = int(input())\nprint(n, 'is', 'Even' if n % 2 == 0 else 'Odd')\n",
      }),
    );
  });
  await page.reload();
  await page.getByRole("button", { name: /even or odd/ }).click();
  if (await mine.isVisible()) await mine.click();
  await room.getByRole("button", { name: "Check my program" }).click();
  await expect(room.getByText(/All samples are right/)).toBeVisible({ timeout: 60_000 });
});

test("questions by marks: longer answers for more marks, and nothing made up", async ({ page }) => {
  await page.goto("/dashboard/?tab=college&view=marks");
  await page.getByRole("button", { name: "Deadlock", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Deadlock" })).toBeVisible();
  await expect(page.getByText("[2]").first()).toBeVisible();
  await expect(page.getByText("[10]").first()).toBeVisible();
  await page.getByRole("button", { name: "Show the answer" }).first().click();
  await page.getByRole("button", { name: "Write it myself first" }).first().click();
  await page
    .getByLabel("Your answer")
    .fill(
      "A deadlock is a state in which every process of a set is waiting for an event that only another process of the set can cause.",
    );
  await page.getByRole("button", { name: "Mark it" }).click();
  await expect(page.getByText(/About [\d.]+ of 2 marks/)).toBeVisible();
  await page.waitForTimeout(500);
  // From the top: under the bar that stays, half a tick box can't be measured.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectSound(page, "questions by marks");
  await page.getByLabel("A topic, or your syllabus").fill("Photosynthesis in green plants");
  await page.getByRole("button", { name: "Get the questions" }).first().click();
  await expect(page.getByText(/Witness doesn't make answers up/)).toBeVisible();
});

test("a project is explained line by line and questioned", async ({ page }) => {
  await page.goto("/dashboard/?tab=college&view=project");
  await page.getByLabel("Choose a file").setInputFiles({
    name: "marks.zip",
    mimeType: "application/zip",
    buffer: storedZip({
      "marks/main.py": "total = 0\nfor n in [4, 5, 6]:\n    total += n\nprint('Total', total)\n",
      "marks/README.md": "# Marks",
    }),
  });
  const room = page.getByRole("dialog", { name: "Project: marks" });
  await expect(room).toBeVisible();
  const explained = room.getByRole("button", { name: "Explained", exact: true });
  const small = await explained.isVisible();
  if (small) await explained.click();
  await room.getByRole("button", { name: "The next line" }).click();
  await expect(room.getByText(/one by one, calling each/)).toBeVisible();
  await page.waitForTimeout(500);
  await expectSound(page, "project room");
  if (small) await room.getByRole("button", { name: "Code", exact: true }).click();
  await room.getByRole("button", { name: "Run this file" }).click();
  await expect(room.getByText("Total 15")).toBeVisible({ timeout: 60_000 });
  await room.getByRole("button", { name: "Viva on this" }).click();
  await page.waitForTimeout(1200);
  await expectSound(page, "viva");
  await page.getByRole("button", { name: "Practise with Witty" }).click();
  const studio = page.getByRole("dialog", { name: /Practice interview: Viva: marks/ });
  await studio.getByRole("button", { name: "Start practising" }).click();
  await expect(
    studio
      .getByText(/what does your project do/)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
});
