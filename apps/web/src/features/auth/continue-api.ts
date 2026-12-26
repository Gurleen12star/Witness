import type { Provider } from "./auth";
import {
  endpoint,
  legalBody,
  profileBody,
  readError,
  redirectIn,
  type ApiError,
  type AuthConfig,
  type SignUpInput,
} from "./auth";
import { postJson } from "@/lib/http";

/**
 * The account steps that arrive by link: confirming an email, resetting a password, and finishing
 * a first sign-in with Google, Microsoft or GitHub. Each resolves to what the page should show,
 * and throws only when the request couldn't be completed, so the page can offer to try again.
 */
export type StepResult<T = undefined> = { ok: true; value: T } | { ok: false; error: ApiError };

const post = (config: AuthConfig, path: string, body: unknown) =>
  postJson(endpoint(config.authEndpoint ?? "", path), body, { credentials: "include" });

const NOT_OPEN: ApiError = {
  code: "not_open",
  message: "Witness accounts open soon, so there's nothing to do here yet.",
  fields: {},
};

async function settle<T>(response: Response, read: (body: unknown) => T): Promise<StepResult<T>> {
  if (response.ok) {
    const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
    return { ok: true, value: read(body) };
  }
  if (response.status === 429) {
    return {
      ok: false,
      error: {
        code: "rate_limited",
        message: "Too many tries. Wait a few minutes, then try again.",
        fields: {},
      },
    };
  }
  if (response.status < 500) {
    const error = await readError(response);
    if (error) return { ok: false, error };
  }
  throw new Error(`Request failed with status ${response.status}`);
}

/** The first name in a user object the API returned, for a friendly greeting. */
const firstName = (body: unknown): string => {
  const user =
    body && typeof body === "object" && "user" in body
      ? (body.user as Record<string, unknown>)
      : null;
  const name = typeof user?.name === "string" ? user.name : "";
  return name.trim().split(/\s+/)[0] ?? "";
};

/** Opens a confirmation link: the account is created and this browser is signed in. */
export async function confirmEmail(config: AuthConfig, token: string): Promise<StepResult<string>> {
  if (!config.authEndpoint) return { ok: false, error: NOT_OPEN };
  return settle(await post(config, "signup/verify", { token }), firstName);
}

/** Emails a reset link if the address has an account. Answers the same either way. */
export async function requestReset(config: AuthConfig, email: string): Promise<StepResult> {
  if (!config.authEndpoint) return { ok: false, error: NOT_OPEN };
  return settle(await post(config, "password/forgot", { email: email.trim() }), () => undefined);
}

/** Sets a new password from a reset link, signs this browser in and says which page is next. */
export async function resetPassword(
  config: AuthConfig,
  token: string,
  password: string,
): Promise<StepResult<string>> {
  if (!config.authEndpoint) return { ok: false, error: NOT_OPEN };
  return settle(
    await post(config, "password/reset", { token, password }),
    (body) => redirectIn(body) ?? "/",
  );
}

export type PendingSignUp = { provider: Provider; email: string; name: string };

/** The provider sign-in waiting to be finished in this browser, or null when there's none. */
export async function readPendingSignUp(config: AuthConfig): Promise<PendingSignUp | null> {
  if (!config.authEndpoint) return null;
  const response = await fetch(endpoint(config.authEndpoint, "oauth/pending"), {
    credentials: "include",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  const body = (await response.json()) as Partial<PendingSignUp>;
  if (
    typeof body.email !== "string" ||
    typeof body.name !== "string" ||
    typeof body.provider !== "string"
  ) {
    throw new Error("Unexpected pending sign-up");
  }
  return { provider: body.provider, email: body.email, name: body.name };
}

export type FinishInput = Pick<
  SignUpInput,
  "name" | "dateOfBirth" | "role" | "schoolClass" | "degree" | "track" | "jobRole" | "acceptTerms"
>;

/** Creates the account for a first provider sign-in, once the student has answered the questions. */
export async function finishSignUp(
  config: AuthConfig,
  input: FinishInput,
): Promise<StepResult<string>> {
  if (!config.authEndpoint) return { ok: false, error: NOT_OPEN };
  const response = await post(config, "oauth/finish", {
    name: input.name.trim(),
    dateOfBirth: input.dateOfBirth,
    ...profileBody(input),
    ...legalBody(input.acceptTerms),
  });
  return settle(response, firstName);
}
