import { GitHub } from "arctic";

/**
 * What Witness does on GitHub for a student: connect their account (with permission for public
 * repositories only), make or find their Witness repository, and commit their test answers to it.
 * Real calls go through `githubClient`; tests use a fake with the same shape.
 */
export interface GitHubApi {
  authorizationUrl(state: string): URL;
  /** Swaps the code GitHub sent back for an access token. */
  token(code: string): Promise<string>;
  login(token: string): Promise<string>;
  /** Makes a public repository with a README, or finds one of theirs they can push to. */
  repository(token: string, owner: string, name: string): Promise<GitHubRepo>;
  /** One commit adding these files on the default branch. */
  commit(
    token: string,
    repo: GitHubRepo,
    files: Record<string, string>,
    message: string,
  ): Promise<{ sha: string; url: string }>;
  /** Removes Witness's access from their account. */
  revoke(token: string): Promise<void>;
}

export type GitHubRepo = { fullName: string; url: string; branch: string };

export class GitHubError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

const API = "https://api.github.com";

export function githubClient(clientId: string, clientSecret: string, callback: string): GitHubApi {
  const oauth = new GitHub(clientId, clientSecret, callback);

  async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "witness-api",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new GitHubError(response.status, `GitHub ${path}: ${response.status}`);
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  type Repo = {
    full_name: string;
    html_url: string;
    default_branch: string;
    permissions?: { push?: boolean };
  };
  const repoOf = (repo: Repo): GitHubRepo => ({
    fullName: repo.full_name,
    url: repo.html_url,
    branch: repo.default_branch,
  });

  return {
    authorizationUrl: (state) => oauth.createAuthorizationURL(state, ["public_repo"]),
    async token(code) {
      return (await oauth.validateAuthorizationCode(code)).accessToken();
    },
    async login(token) {
      return (await call<{ login: string }>(token, "/user")).login;
    },
    async repository(token, owner, name) {
      try {
        const existing = await call<Repo>(token, `/repos/${owner}/${name}`);
        if (!existing.permissions?.push)
          throw new GitHubError(403, "You can't push to that repository.");
        return repoOf(existing);
      } catch (error) {
        if (!(error instanceof GitHubError) || error.status !== 404) throw error;
      }
      const made = await call<Repo>(token, "/user/repos", {
        method: "POST",
        body: JSON.stringify({
          name,
          description: "My work on Witness: every test, written by me.",
          private: false,
          auto_init: true,
        }),
      });
      return repoOf(made);
    },
    async commit(token, repo, files, message) {
      const base = `/repos/${repo.fullName}`;
      const ref = await call<{ object: { sha: string } }>(
        token,
        `${base}/git/ref/heads/${encodeURIComponent(repo.branch)}`,
      );
      const parent = await call<{ tree: { sha: string } }>(
        token,
        `${base}/git/commits/${ref.object.sha}`,
      );
      const tree = await call<{ sha: string }>(token, `${base}/git/trees`, {
        method: "POST",
        body: JSON.stringify({
          base_tree: parent.tree.sha,
          tree: Object.entries(files).map(([path, content]) => ({
            path,
            mode: "100644",
            type: "blob",
            content,
          })),
        }),
      });
      const commit = await call<{ sha: string; html_url: string }>(token, `${base}/git/commits`, {
        method: "POST",
        body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }),
      });
      await call(token, `${base}/git/refs/heads/${encodeURIComponent(repo.branch)}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: commit.sha }),
      });
      return { sha: commit.sha, url: commit.html_url };
    },
    async revoke(token) {
      const response = await fetch(`${API}/applications/${clientId}/grant`, {
        method: "DELETE",
        headers: {
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "witness-api",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ access_token: token }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok && response.status !== 404)
        throw new GitHubError(response.status, "GitHub didn't remove the access.");
    },
  };
}
