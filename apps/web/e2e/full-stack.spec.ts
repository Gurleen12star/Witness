import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/*
 * The website against the real API and database. Runs only when both are up and the build points
 * at the API:
 *
 *   API (apps/api):  APP_ORIGIN=http://localhost:4173 API_ORIGIN=http://localhost:8787
 *                    MAIL_DIR=/tmp/witness-mail BREACH_CHECK=false pnpm dev
 *   Website:         VITE_AUTH_ENDPOINT=http://localhost:8787/auth pnpm build
 *   Test:            FULL_STACK_MAIL_DIR=/tmp/witness-mail FULL_STACK_API=http://localhost:8787 \
 *                    pnpm exec playwright test e2e/full-stack.spec.ts
 */
const MAIL_DIR = process.env.FULL_STACK_MAIL_DIR;
const API = process.env.FULL_STACK_API;
test.skip(!MAIL_DIR || !API, "Needs a running API: see the comment at the top of this file");
test.describe.configure({ mode: "serial" });

const email = `priya.${Date.now()}@college.edu`;
const PASSWORD = "loops-and-2026";
const NEW_PASSWORD = "fresh-start-2027";

/** The link in the newest email to an address with this subject, waiting for it to arrive. */
async function linkFrom(to: string, subject: string): Promise<string> {
  let found: string | undefined;
  await expect(async () => {
    const files = (await readdir(MAIL_DIR as string)).sort().reverse();
    for (const file of files) {
      const mail = JSON.parse(await readFile(join(MAIL_DIR as string, file), "utf8")) as {
        to: string;
        subject: string;
        text: string;
      };
      if (mail.to === to && mail.subject === subject) {
        found = /https?:\/\/\S+#token=[\w-]{43}/.exec(mail.text)?.[0];
        if (found) return;
      }
    }
    throw new Error(`No "${subject}" email to ${to} yet`);
  }).toPass({ timeout: 10_000 });
  return found as string;
}

/** Who the API says is signed in in this browser, or null. */
async function whoAmI(
  page: Page,
): Promise<{ email: string; profile: { description: string } } | null> {
  return page.evaluate(async (api) => {
    const response = await fetch(`${api}/auth/session`, { credentials: "include" });
    return response.ok ? ((await response.json()) as { user: never }).user : null;
  }, API as string);
}

test("a student signs up, confirms the email and is signed in", async ({ page }) => {
  await page.goto("/auth/");
  await page.getByLabel("Full name").fill("Priya Sharma");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Date of birth").fill("2004-05-17");
  await page.getByLabel("I am a").selectOption("college_student");
  await page.getByLabel("What are you studying?").selectOption("be_btech");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  expect(await whoAmI(page)).toBeNull();

  await page.goto(await linkFrom(email, "Confirm your email for Witness"));
  await expect(page.getByRole("heading", { name: "Welcome to Witness, Priya" })).toBeVisible();
  // The token left the address bar as soon as the page ran.
  expect(page.url()).not.toContain("token");
  const me = await whoAmI(page);
  expect(me?.email).toBe(email);
  expect(me?.profile.description).toBe("College student, B.E. or B.Tech");
});

test("the new student is sent to set up their learning, which is kept across visits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/start/");
  const question = page.getByRole("heading", { level: 1 });
  await expect(question).toHaveText("What are you here for?");
  await expect(page.getByText("Hi Priya.", { exact: false })).toBeVisible();

  const answer = async (name: RegExp, next: string) => {
    await page.getByRole("radio", { name }).click({ force: true });
    await expect(question).toHaveText(next);
  };
  await answer(/Start learning/, "Which track do you want to learn?");
  await answer(/Full stack web development/, "How much code have you written?");
  await answer(/None yet/, "How well do you know web development?");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  // Leaving and coming back picks up at the next question.
  await page.reload();
  await expect(question).toHaveText("How well do you know web development?");
  await answer(/New to it/, "What do you want from full stack?");
  await page.getByRole("checkbox", { name: /Get placed/ }).check({ force: true });
  await page.getByRole("button", { name: "Continue" }).click();
  await answer(/Service companies/, "How do you like to learn?");
  await answer(/Code first/, "How much time can you give each day?");
  await answer(/1 hour/, "When do you want to finish?");
  await answer(/In 6 months/, "Your language and stack");
  await page.getByRole("radio", { name: /Decide for me/ }).check({ force: true });
  await page.getByRole("button", { name: "Set up my workspace" }).click();
  await expect(page.getByRole("heading", { name: "Priya, your workspace is ready" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Your stack" }).getByText("Java and Spring Boot"),
  ).toBeVisible();

  // The plan is the account's: it's there on the next visit.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Priya, your workspace is ready" })).toBeVisible();
  await expect(page.getByText("HTML, lecture 1: your first web page")).toBeVisible();
});

test("signing up again with the same email reveals nothing, and tells the owner", async ({
  page,
}) => {
  await page.goto("/auth/");
  await page.getByLabel("Full name").fill("Someone Else");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Date of birth").fill("2001-01-01");
  await page.getByLabel("I am a").selectOption("professional");
  await page.getByLabel("Do you work in tech?").selectOption("non_tech");
  await page.getByLabel("Your role").selectOption("marketing");
  await page.getByLabel("Password", { exact: true }).fill("another-2026");
  await page.getByLabel("Confirm password").fill("another-2026");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(async () => {
    const files = await readdir(MAIL_DIR as string);
    const subjects = await Promise.all(
      files.map(
        async (f) =>
          JSON.parse(await readFile(join(MAIL_DIR as string, f), "utf8")) as {
            to: string;
            subject: string;
          },
      ),
    );
    expect(
      subjects.some((m) => m.to === email && m.subject === "You already have a Witness account"),
    ).toBe(true);
  }).toPass({ timeout: 10_000 });
});

test("the student logs in, and a wrong password is explained on the field", async ({ page }) => {
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-my-password-1");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription(
    /don't match/,
  );

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
  expect((await whoAmI(page))?.email).toBe(email);
});

test("a forgotten password is reset by email, and only the new one works", async ({ page }) => {
  await page.goto("/auth/?mode=login");
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  await page.goto(await linkFrom(email, "Reset your Witness password"));
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Confirm new password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Your password is changed" })).toBeVisible();
  expect((await whoAmI(page))?.email).toBe(email);

  await page.context().clearCookies();
  await page.goto("/auth/?mode=login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAccessibleDescription(
    /don't match/,
  );
  await page.getByLabel("Password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === "/");
});
