import type { OnboardingAnswers, OnboardingDraft, Plan } from "@witness/shared";
import { endpoint, readError, type AuthConfig } from "@/features/auth/auth";
import { postJson } from "@/lib/http";

export type OnboardingState = {
  available: boolean;
  answers: OnboardingDraft;
  completedAt: string | null;
  plan: Plan | null;
};

export type Loaded =
  | { kind: "signed-out" }
  | { kind: "ready"; firstName: string; role: string | null; state: OnboardingState };

const get = async (config: AuthConfig, path: string) =>
  fetch(endpoint(config.authEndpoint ?? "", path), {
    credentials: "include",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });

/** The API's base for /me routes: the accounts endpoint is …/auth, so its parent. */
const meBase = (config: AuthConfig) => (config.authEndpoint ?? "").replace(/\/auth\/?$/, "");

/**
 * Who is signed in and where their questionnaire stands. Throws when the API can't be reached,
 * so the page can offer to try again.
 */
export async function loadOnboarding(config: AuthConfig): Promise<Loaded> {
  const [session, onboarding] = await Promise.all([
    get(config, "session"),
    get({ authEndpoint: meBase(config) }, "me/onboarding"),
  ]);
  if (session.status === 401 || onboarding.status === 401) return { kind: "signed-out" };
  if (!session.ok || !onboarding.ok)
    throw new Error(`Loading failed (${session.status}, ${onboarding.status})`);
  const { user } = (await session.json()) as {
    user: { name: string; profile: { role: string } | null };
  };
  const { onboarding: state } = (await onboarding.json()) as { onboarding: OnboardingState };
  return {
    kind: "ready",
    firstName: user.name.trim().split(/\s+/)[0] ?? "",
    role: user.profile?.role ?? null,
    state,
  };
}

/** Saves the answers so far. Failures are reported, never thrown: saving retries on the next answer. */
export async function saveAnswers(config: AuthConfig, answers: OnboardingDraft): Promise<boolean> {
  try {
    const response = await fetch(endpoint(meBase(config), "me/onboarding"), {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ answers }),
      signal: AbortSignal.timeout(15_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Saves complete answers and returns the plan. Throws when it can't be done, with the reason. */
export async function completeAnswers(
  config: AuthConfig,
  answers: OnboardingAnswers,
): Promise<Plan> {
  const response = await postJson(
    endpoint(meBase(config), "me/onboarding/complete"),
    { answers },
    { credentials: "include" },
  );
  if (response.ok) return ((await response.json()) as { plan: Plan }).plan;
  const error = await readError(response);
  throw new Error(error?.message ?? `Saving failed (${response.status})`);
}
