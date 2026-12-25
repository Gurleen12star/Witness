import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The labs of the fundamentals track in the preview build: a network that's cabled, addressed and
 * pinged step by step, a Linux machine with pipes, and the algorithms of an operating system.
 */
async function expectSound(page: Page, where: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `${where} scrolls sideways`).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
    where,
  ).toEqual([]);
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("witness-tour-done", "1");
      localStorage.setItem(
        "witness-desk-fundamentals",
        JSON.stringify({
          answers: {
            track: "fundamentals",
            role: "sde_1",
            goals: ["placement"],
            companies: [],
            knows: [],
            start: "witness",
            hours: "h10",
            deadline: "m6",
            style: "logic_first",
            level: "some",
            compute: "colab",
          },
          completedAt: "2026-12-01T00:00:00.000Z",
        }),
      );
    } catch {
      // Frames that run code have no storage.
    }
  });
});

test("two computers are joined, addressed and pinged, one step at a time", async ({ page }) => {
  await page.goto("/fundamentals/?tab=lab");
  await page.getByRole("link", { name: /Network Lab/ }).click();
  const guide = page.getByRole("region", { name: "The lab, step by step" });
  await expect(guide.getByRole("heading", { name: "Two Computers and a Cable" })).toBeVisible();
  // A cable by hand: the button, then both ends.
  await page.getByRole("button", { name: "Cable", exact: true }).click();
  await page.getByRole("button", { name: /^PC 1 .*computer/ }).click();
  await page.getByRole("button", { name: /^PC 2 .*computer/ }).click();
  await expect(guide.getByText("Step 2 of 5")).toBeVisible();
  // An address by the form, the other by the command line.
  await page.getByRole("button", { name: /^PC 1 .*computer/ }).click();
  await page.getByRole("textbox", { name: "Address: IP address" }).fill("192.168.1.10");
  await expect(guide.getByText("Step 3 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Command line" }).click();
  await page.getByRole("textbox", { name: "Command for PC 1" }).fill("ping 192.168.1.20");
  await page.keyboard.press("Enter");
  const journey = page.getByRole("region", { name: "The journey, step by step" });
  await expect(journey.getByText(/^Step 1 of/)).toBeVisible();
  await journey.getByRole("button", { name: "Skip to the end" }).click();
  await expect(journey.getByRole("heading", { name: "Nobody answers" })).toBeVisible();
  await guide.getByRole("button", { name: "Do it for me" }).click();
  await guide.getByRole("button", { name: "Do it for me" }).click();
  await expect(guide.getByText("All steps are done.")).toBeVisible();
  // The walk stops where it asks something, and goes back and on.
  for (let i = 0; i < 12; i += 1) {
    if (await journey.getByRole("button", { name: "Tell me" }).isVisible()) break;
    await journey.getByRole("button", { name: "Next", exact: true }).click();
  }
  await journey.getByRole("button", { name: "Tell me" }).click();
  await journey.getByRole("button", { name: "Back" }).click();
  await journey.getByRole("button", { name: "Skip to the end" }).click();
  await expect(journey.getByRole("heading", { name: "The reply is here" })).toBeVisible();
  await page.getByRole("button", { name: "What it knows" }).click();
  await expect(page.getByRole("cell", { name: "192.168.1.20" })).toBeVisible();
  await page.waitForTimeout(700);
  await expectSound(page, "network lab");
});

test("a line of pipes is explained tool by tool, and a lab remembers it's finished", async ({
  page,
}) => {
  await page.goto("/fundamentals/?tab=lab&lab=studio-linux");
  await page.getByRole("combobox", { name: "Lab" }).selectOption("pipes");
  const command = page.getByRole("textbox", { name: /^Command for/ });
  await command.fill("cut -d' ' -f1 access.log | sort | uniq -c");
  await page.keyboard.press("Enter");
  const pipe = page.getByRole("region", { name: "The pipe, step by step" });
  await expect(pipe.getByText("Step 1 of 3")).toBeVisible();
  await pipe.getByRole("button", { name: "Skip to the end" }).click();
  await expect(pipe.getByText("4 10.0.0.4").last()).toBeVisible();
  const guide = page.getByRole("region", { name: "The lab, step by step" });
  for (let i = 0; i < 7; i += 1) await guide.getByRole("button", { name: "Do it for me" }).click();
  await expect(guide.getByText("All steps are done.")).toBeVisible();
  await expect(page.getByText("1 of 9 labs finished")).toBeVisible();
  await page.waitForTimeout(700);
  await expectSound(page, "Linux lab");
  await page.reload();
  await expect(page.getByText("1 of 9 labs finished")).toBeVisible();
});

test("scheduling, pages, deadlock and disk run with the student's numbers", async ({ page }) => {
  await page.goto("/fundamentals/?tab=lab&lab=studio-os");
  await page.getByRole("combobox", { name: "Rule" }).selectOption("srtf");
  await page.getByRole("button", { name: "Skip to the end" }).click();
  await expect(page.getByRole("row", { name: /^Average 7 3 / })).toBeVisible();
  await page.waitForTimeout(700);
  await expectSound(page, "scheduling");
  await page.getByRole("tab", { name: /Page replacement/ }).click();
  await page.getByRole("button", { name: "Try Belady's anomaly" }).click();
  await page.getByRole("button", { name: "Skip to the end" }).click();
  await expect(page.getByText("9 faults, 3 hits")).toBeVisible();
  await page.waitForTimeout(500);
  await expectSound(page, "pages");
  await page.getByRole("tab", { name: /Deadlock/ }).click();
  await page.getByRole("button", { name: "Skip to the end" }).click();
  await expect(page.getByRole("heading", { name: "Safe", exact: true })).toBeVisible();
  await expectSound(page, "deadlock");
  await page.getByRole("tab", { name: /Disk/ }).click();
  await page.getByRole("button", { name: "Skip to the end" }).click();
  await expect(page.getByText("642 tracks so far")).toBeVisible();
  await expectSound(page, "disk");
});
