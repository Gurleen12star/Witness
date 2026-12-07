import type { LightMyRequestResponse } from "fastify";
import { APP_ORIGIN, type Harness } from "./harness.js";

export const COOKIE = "__Host-witness_session";

/** Calls the API the way the website does: from its origin, with JSON, carrying its cookie. */
export function client(h: Harness) {
  let cookie: string | undefined;
  const send = async (method: "GET" | "POST" | "DELETE", url: string, body?: unknown) => {
    const response = await h.app.inject({
      method,
      url,
      headers: {
        origin: APP_ORIGIN,
        "user-agent": "vitest",
        ...(cookie ? { cookie: `${COOKIE}=${cookie}` } : {}),
      },
      ...(body === undefined ? {} : { payload: body as object }),
    });
    const set = sessionCookie(response);
    if (set !== undefined) cookie = set.value || undefined;
    return response;
  };
  return {
    get: (url: string) => send("GET", url),
    post: (url: string, body: unknown = {}) => send("POST", url, body),
    delete: (url: string) => send("DELETE", url),
    get cookie() {
      return cookie;
    },
    set cookie(value: string | undefined) {
      cookie = value;
    },
  };
}

export function sessionCookie(response: LightMyRequestResponse) {
  return response.cookies.find((c) => c.name === COOKIE);
}

/** The token in the last email's link to an address. */
export function linkToken(h: Harness, to: string): string {
  const email = h.mailer.lastTo(to);
  const match = /#token=([A-Za-z0-9_-]{43})/.exec(email?.text ?? "");
  if (!match?.[1]) throw new Error(`No link in the last email to ${to}`);
  return match[1];
}

export const adult = {
  name: "Priya Sharma",
  email: "priya@college.edu",
  password: "loops-and-2026",
  dateOfBirth: "2004-05-17",
  noticeVersion: "2026-12-01",
};

/** Signs up and confirms the email, leaving the client signed in. */
export async function signUpAndVerify(
  h: Harness,
  c: ReturnType<typeof client>,
  overrides: Partial<typeof adult> = {},
) {
  const details = { ...adult, ...overrides };
  const started = await c.post("/auth/signup", details);
  if (started.statusCode !== 202) throw new Error(`sign-up failed: ${started.body}`);
  const verified = await c.post("/auth/signup/verify", { token: linkToken(h, details.email) });
  if (verified.statusCode !== 201) throw new Error(`verify failed: ${verified.body}`);
  return verified.json<{ user: { id: string; email: string } }>().user;
}
