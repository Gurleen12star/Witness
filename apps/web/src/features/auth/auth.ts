import { isValidEmail, requestEarlyAccess } from "@/lib/early-access";

export type SignUpInput = { name: string; email: string; password: string };
export type LogInInput = { email: string; password: string };
/** A college-made account: the college email and the password the college handed out. */
export type InstitutionInput = LogInInput;
export type Field = "name" | "email" | "password";
export type FieldErrors = Partial<Record<Field, string>>;

/** Where account requests go. Both are optional; see `signUp` for what happens without them. */
export type AuthConfig = {
  authEndpoint?: string | undefined;
  earlyAccessEndpoint?: string | undefined;
};

/**
 * What came of a request:
 * - `signed-in`: the accounts API accepted it; go to `redirect`.
 * - `waitlisted`: accounts aren't open, so the email joined early access instead.
 * - `not-open`: nothing is connected to receive it; nothing was sent.
 * - `rejected`: the accounts API refused it, for a reason the student can fix.
 */
export type AuthOutcome =
  | { kind: "signed-in"; redirect: string }
  | { kind: "waitlisted" }
  | { kind: "not-open" }
  | { kind: "rejected"; message: string; field?: Field };

export const PASSWORD_MIN_LENGTH = 8;

/** The rules a new password must meet, in the order the form lists them. */
export function passwordChecks(password: string) {
  return [
    {
      id: "length",
      label: `At least ${PASSWORD_MIN_LENGTH} characters`,
      met: password.length >= PASSWORD_MIN_LENGTH,
    },
    {
      id: "mix",
      label: "A letter and a number",
      met: /\p{L}/u.test(password) && /\d/.test(password),
    },
  ] as const;
}

const EMAIL_MESSAGE = "Enter an email address like name@college.edu.";

export function validateSignUp({ name, email, password }: SignUpInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!name.trim()) errors.name = "Enter your name.";
  if (!isValidEmail(email)) errors.email = EMAIL_MESSAGE;
  if (!passwordChecks(password).every((check) => check.met)) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`;
  }
  return errors;
}

/** Free email services, which can't be a college email. */
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
  "rediffmail.com",
]);

/** True for an address at a free email service rather than an organisation. */
export function isPersonalEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return PERSONAL_DOMAINS.has(domain);
}

export function validateInstitution({ email, password }: InstitutionInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidEmail(email)) {
    errors.email = "Enter your college email, like roll.number@college.edu.in.";
  } else if (isPersonalEmail(email)) {
    errors.email = "Use the email your college gave you, not a personal one like Gmail.";
  }
  if (!password) errors.password = "Enter the password your college gave you.";
  return errors;
}

export function validateLogIn({ email, password }: LogInInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidEmail(email)) errors.email = EMAIL_MESSAGE;
  if (!password) errors.password = "Enter your password.";
  return errors;
}

/** A message the API sent back, if it sent a usable one. */
async function serverMessage(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object" && "message" in body && typeof body.message === "string") {
      return body.message.slice(0, 200);
    }
  } catch {
    // The body wasn't JSON; fall back to the default message.
  }
  return undefined;
}

async function post(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
}

async function signedIn(response: Response): Promise<AuthOutcome> {
  let redirect = "/";
  try {
    const body: unknown = await response.json();
    if (
      body &&
      typeof body === "object" &&
      "redirect" in body &&
      typeof body.redirect === "string"
    ) {
      // Only follow redirects within this site.
      if (body.redirect.startsWith("/") && !body.redirect.startsWith("//"))
        redirect = body.redirect;
    }
  } catch {
    // No body: go to the site's home.
  }
  return { kind: "signed-in", redirect };
}

const endpoint = (base: string, path: string) => `${base.replace(/\/+$/, "")}/${path}`;

/**
 * Creates an account. With no accounts API yet, the email joins early access when that is
 * connected; with neither, nothing is sent. Throws when the request can't be completed (offline,
 * or the server failed), so the form can offer to try again.
 */
export async function signUp(input: SignUpInput, config: AuthConfig): Promise<AuthOutcome> {
  if (config.authEndpoint) {
    const response = await post(endpoint(config.authEndpoint, "signup"), {
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
    });
    if (response.ok) return signedIn(response);
    if (response.status === 409) {
      return {
        kind: "rejected",
        field: "email",
        message: "An account already uses this email. Log in instead.",
      };
    }
    if (response.status === 400 || response.status === 422) {
      return {
        kind: "rejected",
        message: (await serverMessage(response)) ?? "Check your details and try again.",
      };
    }
    throw new Error(`Sign-up failed with status ${response.status}`);
  }
  if (config.earlyAccessEndpoint) {
    await requestEarlyAccess(config.earlyAccessEndpoint, input.email);
    return { kind: "waitlisted" };
  }
  return { kind: "not-open" };
}

/** Logs in. Throws when the request can't be completed, so the form can offer to try again. */
export async function logIn(input: LogInInput, config: AuthConfig): Promise<AuthOutcome> {
  if (!config.authEndpoint) return { kind: "not-open" };
  const response = await post(endpoint(config.authEndpoint, "login"), {
    email: input.email.trim(),
    password: input.password,
  });
  if (response.ok) return signedIn(response);
  if (response.status === 401 || response.status === 403) {
    return {
      kind: "rejected",
      field: "password",
      message: "That email and password don't match. Check them and try again.",
    };
  }
  if (response.status === 429) {
    return { kind: "rejected", message: "Too many tries. Wait a minute, then log in again." };
  }
  throw new Error(`Log-in failed with status ${response.status}`);
}

/**
 * Logs in to an account the college made. Throws when the request can't be completed, so the
 * form can offer to try again.
 */
export async function institutionLogIn(
  input: InstitutionInput,
  config: AuthConfig,
): Promise<AuthOutcome> {
  if (!config.authEndpoint) return { kind: "not-open" };
  const response = await post(endpoint(config.authEndpoint, "institution/login"), {
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  if (response.ok) return signedIn(response);
  if (response.status === 401) {
    return {
      kind: "rejected",
      field: "password",
      message: "That college email and password don't match. Check the details your college sent.",
    };
  }
  if (response.status === 404) {
    return {
      kind: "rejected",
      field: "email",
      message: "There's no college account for this email. Check it, or ask your college.",
    };
  }
  if (response.status === 403) {
    return {
      kind: "rejected",
      message: "Your college has paused Witness accounts. Ask your college's Witness admin.",
    };
  }
  if (response.status === 429) {
    return { kind: "rejected", message: "Too many tries. Wait a minute, then log in again." };
  }
  throw new Error(`College log-in failed with status ${response.status}`);
}

/** The accounts a student can sign up or log in with, besides an email and password. */
export const PROVIDERS = [
  { id: "google", name: "Google" },
  { id: "microsoft", name: "Microsoft" },
  { id: "github", name: "GitHub" },
] as const;

export type Provider = (typeof PROVIDERS)[number]["id"];

/**
 * Where to send the browser to sign up or log in with a provider. The accounts API runs the
 * OAuth flow and sends the student back. Null when no accounts API is connected.
 */
export function providerUrl(
  provider: Provider,
  intent: "signup" | "login",
  config: AuthConfig,
): string | null {
  if (!config.authEndpoint) return null;
  // The endpoint may be relative to this site, such as /api/auth.
  const url = new URL(endpoint(config.authEndpoint, `oauth/${provider}`), window.location.href);
  url.searchParams.set("intent", intent);
  return url.toString();
}
