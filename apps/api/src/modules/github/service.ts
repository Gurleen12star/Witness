import { findAnyTest, findTask } from "@witness/content/find/private";
import { z } from "zod";
import type { Db } from "../../db/db.js";
import { AppError, conflict, notFound } from "../../lib/errors.js";
import { isUuid } from "../../lib/ids.js";
import type { SecretBox } from "../../lib/secretbox.js";
import { GitHubError, type GitHubApi, type GitHubRepo } from "./client.js";

/** GitHub, where it's configured: the API and the box that seals tokens. */
export type GitHubConnector = { api: GitHubApi; box: SecretBox };

export type GitHubStatus = {
  available: boolean;
  connected: boolean;
  login: string | null;
  repo: { fullName: string; url: string } | null;
};

export type GitHubPush = { sha: string; url: string; repo: string };

const unavailable = () =>
  new AppError(503, "github_unavailable", "Saving to GitHub isn't set up on this server.");

/** GitHub said no: a token that no longer works, or a call that failed. */
function fromGitHub(error: unknown): AppError {
  if (error instanceof GitHubError && (error.status === 401 || error.status === 403))
    return new AppError(
      409,
      "github_reconnect",
      "GitHub didn't accept Witness's access. Connect GitHub again.",
    );
  return new AppError(502, "github_failed", "GitHub didn't answer. Try again in a minute.");
}

export async function githubStatus(
  db: Db,
  github: GitHubConnector | null,
  userId: string,
): Promise<GitHubStatus> {
  if (!github) return { available: false, connected: false, login: null, repo: null };
  const link = await db
    .selectFrom("github_links")
    .select(["login", "repo_full_name", "repo_url"])
    .where("user_id", "=", userId)
    .executeTakeFirst();
  return {
    available: true,
    connected: Boolean(link),
    login: link?.login ?? null,
    repo:
      link?.repo_full_name && link.repo_url
        ? { fullName: link.repo_full_name, url: link.repo_url }
        : null,
  };
}

/** The student came back from GitHub: keep their token, sealed. A new account starts with no repo. */
export async function finishConnect(
  db: Db,
  github: GitHubConnector,
  userId: string,
  code: string,
  now: Date,
) {
  let token: string;
  let login: string;
  try {
    token = await github.api.token(code);
    login = await github.api.login(token);
  } catch (error) {
    throw fromGitHub(error);
  }
  const sealed = github.box.seal(token);
  await db
    .insertInto("github_links")
    .values({ user_id: userId, login, token: sealed, connected_at: now })
    .onConflict((conflictClause) =>
      conflictClause.column("user_id").doUpdateSet((eb) => ({
        token: sealed,
        connected_at: now,
        login,
        // Another GitHub account: its repository isn't the one we had.
        repo_full_name: eb
          .case()
          .when("github_links.login", "=", login)
          .then(eb.ref("github_links.repo_full_name"))
          .else(null)
          .end(),
        repo_url: eb
          .case()
          .when("github_links.login", "=", login)
          .then(eb.ref("github_links.repo_url"))
          .else(null)
          .end(),
        repo_branch: eb
          .case()
          .when("github_links.login", "=", login)
          .then(eb.ref("github_links.repo_branch"))
          .else(null)
          .end(),
      })),
    )
    .execute();
}

async function linkOf(db: Db, github: GitHubConnector, userId: string) {
  const link = await db
    .selectFrom("github_links")
    .selectAll()
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!link) throw conflict("github_not_connected", "Connect GitHub first.");
  return { ...link, token: github.box.open(link.token) };
}

const repoName = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9._-]{1,100}$/, "Use letters, numbers, dots, dashes and underscores.")
  .refine((name) => name !== "." && name !== "..", "Choose another name.");

/** Makes the student's Witness repository on GitHub, or links one of theirs with that name. */
export async function chooseRepo(
  db: Db,
  github: GitHubConnector | null,
  userId: string,
  input: unknown,
) {
  if (!github) throw unavailable();
  const name = repoName.parse((input as { name?: unknown } | null)?.name);
  const link = await linkOf(db, github, userId);
  let repo: GitHubRepo;
  try {
    repo = await github.api.repository(link.token, link.login, name);
  } catch (error) {
    throw fromGitHub(error);
  }
  await db
    .updateTable("github_links")
    .set({ repo_full_name: repo.fullName, repo_url: repo.url, repo_branch: repo.branch })
    .where("user_id", "=", userId)
    .execute();
  return { fullName: repo.fullName, url: repo.url };
}

/** Disconnects GitHub: Witness's access is removed there, and the token here. */
export async function disconnect(db: Db, github: GitHubConnector | null, userId: string) {
  if (!github) throw unavailable();
  const link = await db
    .selectFrom("github_links")
    .select("token")
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!link) return;
  try {
    await github.api.revoke(github.box.open(link.token));
  } catch {
    // Removing it here matters most; the student can also remove it in GitHub's settings.
  }
  await db.deleteFrom("github_links").where("user_id", "=", userId).execute();
}

const stamp = (date: Date) =>
  date.toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

/**
 * Commits a submitted test to the student's repository: each answer's files in a folder of their
 * own, and a RESULT.md with the score. Once per test; asking again gives the same commit.
 */
export async function pushTest(
  db: Db,
  github: GitHubConnector | null,
  userId: string,
  sessionId: string,
): Promise<GitHubPush> {
  if (!github) throw unavailable();
  if (!isUuid(sessionId)) throw notFound("That test doesn't exist.");
  const done = await db
    .selectFrom("github_pushes")
    .select(["commit_sha", "commit_url", "repo_full_name"])
    .where("test_session_id", "=", sessionId)
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (done) return { sha: done.commit_sha, url: done.commit_url, repo: done.repo_full_name };
  const session = await db
    .selectFrom("test_sessions")
    .selectAll()
    .where("id", "=", sessionId)
    .where("user_id", "=", userId)
    .executeTakeFirst();
  if (!session) throw notFound("That test doesn't exist.");
  if (!session.submitted_at || !session.results)
    throw conflict("test_running", "Submit the test first.");
  const link = await linkOf(db, github, userId);
  if (!link.repo_full_name || !link.repo_url || !link.repo_branch)
    throw conflict("github_no_repo", "Choose your GitHub repository first.");

  const found = findAnyTest(session.test_id);
  const title = found?.test.title ?? session.test_id;
  const course = found?.course ?? "";
  const folder = `tests/${session.test_id}/${stamp(session.submitted_at)}`;
  const percent = session.max_points
    ? Math.round(((session.points ?? 0) / session.max_points) * 100)
    : 0;
  const files: Record<string, string> = {};
  const lines = [
    `# ${course} ${title}`,
    "",
    `Submitted ${session.submitted_at.toISOString()} on Witness, with no AI help: Witty is off during tests.`,
    "",
    `**${session.points ?? 0} of ${session.max_points ?? 0} points (${percent}%)**${session.passed ? ", passed" : ""}.`,
    "",
    "| Question | Points |",
    "| --- | --- |",
  ];
  for (const taskId of session.task_ids) {
    const answer = session.answers[taskId];
    const result = session.results[taskId];
    lines.push(
      `| [${findTask(taskId)?.title ?? taskId}](${taskId}/) | ${result?.points ?? 0} / ${result?.max ?? 0} |`,
    );
    for (const [path, text] of Object.entries(answer?.files ?? {}))
      if (text !== undefined) files[`${folder}/${taskId}/${path}`] = text;
  }
  files[`${folder}/RESULT.md`] = `${lines.join("\n")}\n`;

  let commit: { sha: string; url: string };
  try {
    commit = await github.api.commit(
      link.token,
      { fullName: link.repo_full_name, url: link.repo_url, branch: link.repo_branch },
      files,
      `${course} ${title}: ${percent}%`,
    );
  } catch (error) {
    throw fromGitHub(error);
  }
  await db
    .insertInto("github_pushes")
    .values({
      test_session_id: sessionId,
      user_id: userId,
      repo_full_name: link.repo_full_name,
      commit_sha: commit.sha,
      commit_url: commit.url,
    })
    .onConflict((conflictClause) => conflictClause.column("test_session_id").doNothing())
    .execute();
  return { ...commit, repo: link.repo_full_name };
}

/** The commit a test was saved in, if it was. */
export async function pushOf(db: Db, sessionId: string): Promise<GitHubPush | null> {
  const row = await db
    .selectFrom("github_pushes")
    .select(["commit_sha", "commit_url", "repo_full_name"])
    .where("test_session_id", "=", sessionId)
    .executeTakeFirst();
  return row ? { sha: row.commit_sha, url: row.commit_url, repo: row.repo_full_name } : null;
}
