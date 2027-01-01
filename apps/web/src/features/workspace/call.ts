import { endpoint, readError, type AuthConfig } from "@/features/auth/auth";

/** Why loading stopped, in a form the page can act on. */
export class LearnError extends Error {
  constructor(
    readonly kind: "signed-out" | "needs-plan" | "not-found" | "offline" | "refused" | "failed",
    message: string,
  ) {
    super(message);
    this.name = "LearnError";
  }
}

const TIMEOUT_MS = 15_000;

/** The API's base: the accounts endpoint is …/auth, so its parent. */
export const apiBase = (config: AuthConfig) =>
  (config.authEndpoint ?? "").replace(/\/auth\/?$/, "");

/** Asks the API, and gives back what it answered. */
export async function call<T>(
  config: AuthConfig,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await send(config, path, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function send(config: AuthConfig, path: string, init: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(endpoint(apiBase(config), path), {
      credentials: "include",
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new LearnError("offline", "Witness can't be reached. Check your connection.");
  }
  if (response.ok) return response;
  const error = await readError(response);
  if (response.status === 401) throw new LearnError("signed-out", "Log in to continue.");
  if (error?.code === "onboarding_required") throw new LearnError("needs-plan", error.message);
  if (response.status === 403 || response.status === 409 || response.status === 429) {
    throw new LearnError("refused", error?.message ?? "That can't be done now.");
  }
  if (response.status === 404) throw new LearnError("not-found", error?.message ?? "Not found.");
  throw new LearnError("failed", error?.message ?? `Something went wrong (${response.status}).`);
}

export const post = (body: unknown = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
});
