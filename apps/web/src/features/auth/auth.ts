import {
  ADULT_AGE,
  ADULT_ROLES,
  ageOn,
  isRealDate,
  isStrongEnough,
  LEGAL_VERSIONS,
  MIN_AGE,
  PASSWORD_MESSAGE,
  readProfile,
  todayInIndia,
  type ProfileAnswers,
} from "@witness/shared";
import { isValidEmail, requestEarlyAccess } from "@/lib/early-access";
import { demoLogIn, demoLogOut, demoSignedInHome, demoSignUp } from "./demo";
import { postJson, sameSitePath } from "@/lib/http";
import { closeNotebook } from "@/lib/notebook";

/** Everything the sign-up form asks. Profile answers that don't apply to the role are ignored. */
export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
  role: string;
  schoolClass: string;
  degree: string;
  track: string;
  jobRole: string;
  acceptTerms: boolean;
};
export type LogInInput = { email: string; password: string };
/** A college-made account: the college email and the password the college handed out. */
export type InstitutionInput = LogInInput;
export type Field = keyof SignUpInput;

/** Each field's input `name`, so a form can find and focus it. Birthdays use the autofill name. */
export const inputName = (field: Field) => (field === "dateOfBirth" ? "bday" : field);

/** Focuses a field inside a form by its name. Only called from event handlers. */
export function focusField(form: HTMLFormElement | null, field: Field) {
  form?.querySelector<HTMLElement>(`[name="${inputName(field)}"]`)?.focus();
}
export type FieldErrors = Partial<Record<Field, string>>;

/** Where account requests go. Both are optional; see `signUp` for what happens without them. */
export type AuthConfig = {
  authEndpoint?: string | undefined;
  earlyAccessEndpoint?: string | undefined;
  /** With no accounts API, sign in as a pretend student (previews only; see demo.ts). */
  demo?: boolean | undefined;
};

/** The endpoints this build was configured with. */
export const defaultAuthConfig: AuthConfig = {
  authEndpoint: import.meta.env.VITE_AUTH_ENDPOINT,
  earlyAccessEndpoint: import.meta.env.VITE_EARLY_ACCESS_ENDPOINT,
  demo: import.meta.env.VITE_DEMO === "true",
};

/**
 * What came of a request:
 * - `signed-in`: the accounts API accepted it; go to `redirect`.
 * - `check-email`: a confirmation link was sent; the account exists once it's opened.
 * - `waitlisted`: accounts aren't open, so the email joined early access instead.
 * - `not-open`: nothing is connected to receive it; nothing was sent.
 * - `rejected`: the accounts API refused it, for reasons the student can fix.
 */
export type AuthOutcome =
  | { kind: "signed-in"; redirect: string }
  | { kind: "check-email" }
  | { kind: "waitlisted" }
  | { kind: "not-open" }
  | { kind: "rejected"; message?: string; fields?: FieldErrors };

export { passwordChecks } from "@witness/shared";

const EMAIL_MESSAGE = "Enter an email address like name@college.edu.";

/** The age a date of birth gives today, or null while it isn't a real date yet. */
export function ageToday(dateOfBirth: string, now = new Date()): number | null {
  if (!isRealDate(dateOfBirth)) return null;
  const today = todayInIndia(now);
  return dateOfBirth > today ? null : ageOn(dateOfBirth, today);
}

/** Checks the date of birth and the "I am a…" answers, shared by sign-up and finishing a sign-in. */
export function validateProfile(
  input: Pick<SignUpInput, "dateOfBirth" | "role" | "schoolClass" | "degree" | "track" | "jobRole">,
  now = new Date(),
): FieldErrors {
  const errors: FieldErrors = {};
  const age = ageToday(input.dateOfBirth, now);
  if (age === null || input.dateOfBirth < "1900-01-01") {
    errors.dateOfBirth = "Enter your date of birth.";
  } else if (age < MIN_AGE) {
    errors.dateOfBirth = `Witness accounts are for students aged ${MIN_AGE} and over.`;
  }
  const profile = readProfile(input satisfies ProfileAnswers);
  if (!profile.ok) {
    errors[profile.field] = profile.message;
  } else if (age !== null && age < ADULT_AGE && ADULT_ROLES.includes(profile.profile.role)) {
    errors.role =
      "Working professionals must be 18 or over. If you're still studying, choose school or college student.";
  }
  return errors;
}

export const TERMS_MESSAGE = "Accept the Terms and Privacy Notice to continue.";

export function validateSignUp(input: SignUpInput, now = new Date()): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) errors.name = "Enter your name.";
  if (!isValidEmail(input.email)) errors.email = EMAIL_MESSAGE;
  Object.assign(errors, validateProfile(input, now));
  if (!isStrongEnough(input.password)) errors.password = PASSWORD_MESSAGE;
  if (!input.confirmPassword) errors.confirmPassword = "Type your password again.";
  else if (input.confirmPassword !== input.password)
    errors.confirmPassword = "The passwords don't match.";
  if (!input.acceptTerms) errors.acceptTerms = TERMS_MESSAGE;
  return errors;
}

/** True when a student is under 18 and would need a parent's consent (not open yet). */
export const needsParent = (dateOfBirth: string, now = new Date()) => {
  const age = ageToday(dateOfBirth, now);
  return age !== null && age >= MIN_AGE && age < ADULT_AGE;
};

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

/** The API's error body: a stable code, a message to show, and per-field messages. */
export type ApiError = { code: string; message: string; fields: FieldErrors };

/** Reads the API's error, if the body is one. Never trusts more than the expected strings. */
export async function readError(response: Response): Promise<ApiError | null> {
  try {
    const body: unknown = await response.json();
    if (!body || typeof body !== "object" || !("error" in body)) return null;
    const error = body.error as Record<string, unknown> | null;
    if (!error || typeof error.code !== "string" || typeof error.message !== "string") return null;
    const fields: FieldErrors = {};
    if (error.fields && typeof error.fields === "object") {
      for (const [key, value] of Object.entries(error.fields as Record<string, unknown>)) {
        if (typeof value === "string") fields[key as Field] = value.slice(0, 200);
      }
    }
    return { code: error.code, message: error.message.slice(0, 300), fields };
  } catch {
    return null;
  }
}

const post = (url: string, body: unknown) => postJson(url, body, { credentials: "include" });

/** Where the API sends a signed-in student: a path on this site, never somewhere else. */
export const redirectIn = (body: unknown): string | null =>
  body && typeof body === "object" && "redirect" in body && typeof body.redirect === "string"
    ? sameSitePath(body.redirect)
    : null;

async function signedIn(response: Response): Promise<AuthOutcome> {
  const body: unknown = await response.json().catch(() => null);
  return { kind: "signed-in", redirect: redirectIn(body) ?? "/" };
}

/**
 * The dashboard of a student who is signed in already, so the account page never asks them to log
 * in again. Null for everyone else, and when the API can't be reached: the form then shows.
 */
export async function homeWhenSignedIn(config: AuthConfig): Promise<string | null> {
  if (!config.authEndpoint) return config.demo ? demoSignedInHome() : null;
  try {
    const response = await fetch(endpoint(config.authEndpoint, "home"), {
      credentials: "include",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    return response.ok ? redirectIn(await response.json()) : null;
  } catch {
    return null;
  }
}

export const endpoint = (base: string, path: string) => `${base.replace(/\/+$/, "")}/${path}`;

const TOO_MANY = "Too many tries. Wait a few minutes, then try again.";

/**
 * Turns a refusal the student can act on into `rejected`, or throws for anything else (the
 * server failed, or answered something unexpected), so the form offers to try again.
 */
async function refusal(response: Response, what: string): Promise<AuthOutcome> {
  if (response.status === 429) return { kind: "rejected", message: TOO_MANY };
  if (response.status >= 400 && response.status < 500) {
    const error = await readError(response);
    if (error) {
      const hasFields = Object.keys(error.fields).length > 0;
      return hasFields
        ? { kind: "rejected", fields: error.fields }
        : { kind: "rejected", message: error.message };
    }
  }
  throw new Error(`${what} failed with status ${response.status}`);
}

/** The body the API expects for "I am a…", Terms acceptance and the versions shown. */
export const profileBody = (
  input: Pick<SignUpInput, "role" | "schoolClass" | "degree" | "track" | "jobRole">,
) => ({
  role: input.role,
  ...(input.role === "school_student" ? { schoolClass: input.schoolClass } : {}),
  ...(input.role === "college_student" ? { degree: input.degree } : {}),
  ...(input.role === "professional" ? { track: input.track, jobRole: input.jobRole } : {}),
});
export const legalBody = (accepted: boolean) => ({
  acceptTerms: accepted,
  termsVersion: LEGAL_VERSIONS.terms,
  privacyVersion: LEGAL_VERSIONS.privacy,
});

/**
 * Starts an account. The API emails a confirmation link and the account exists once it's opened.
 * With no accounts API yet, the email joins early access when that's connected; with neither,
 * nothing is sent. Throws when the request can't be completed, so the form can offer to retry.
 */
export async function signUp(input: SignUpInput, config: AuthConfig): Promise<AuthOutcome> {
  if (config.authEndpoint) {
    const response = await post(endpoint(config.authEndpoint, "signup"), {
      name: input.name.trim(),
      email: input.email.trim(),
      password: input.password,
      confirmPassword: input.confirmPassword,
      dateOfBirth: input.dateOfBirth,
      ...profileBody(input),
      ...legalBody(input.acceptTerms),
    });
    if (response.status === 202) return { kind: "check-email" };
    return refusal(response, "Sign-up");
  }
  if (config.demo)
    return {
      kind: "signed-in",
      redirect: demoSignUp({ name: input.name.trim(), role: input.role }),
    };
  if (config.earlyAccessEndpoint) {
    await requestEarlyAccess(config.earlyAccessEndpoint, input.email);
    return { kind: "waitlisted" };
  }
  return { kind: "not-open" };
}

const WRONG_DETAILS = "That email and password don't match. Check them and try again.";

/** Logs in. Throws when the request can't be completed, so the form can offer to try again. */
export async function logIn(input: LogInInput, config: AuthConfig): Promise<AuthOutcome> {
  if (!config.authEndpoint) {
    return config.demo ? { kind: "signed-in", redirect: demoLogIn() } : { kind: "not-open" };
  }
  const response = await post(endpoint(config.authEndpoint, "login"), {
    email: input.email.trim(),
    password: input.password,
  });
  if (response.ok) return signedIn(response);
  if (response.status === 401) return { kind: "rejected", fields: { password: WRONG_DETAILS } };
  return refusal(response, "Log-in");
}

/**
 * Ends the session: the API forgets it and clears the cookie, or the demo forgets its student.
 * Resolves even when the network is down, so the student is never stuck signed in on screen.
 */
export async function logOut(config: AuthConfig = defaultAuthConfig): Promise<void> {
  demoLogOut();
  if (!config.authEndpoint) return;
  await closeNotebook();
  try {
    await post(endpoint(config.authEndpoint, "logout"), {});
  } catch {
    // Offline: the cookie stays until it expires, but this page still leaves the account.
  }
}

/**
 * Logs in to an account the college made. Throws when the request can't be completed, so the
 * form can offer to try again.
 */
export async function institutionLogIn(
  input: InstitutionInput,
  config: AuthConfig,
): Promise<AuthOutcome> {
  if (!config.authEndpoint)
    return config.demo ? { kind: "signed-in", redirect: demoLogIn() } : { kind: "not-open" };
  const response = await post(endpoint(config.authEndpoint, "institution/login"), {
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  if (response.ok) return signedIn(response);
  switch (response.status) {
    case 401:
      return {
        kind: "rejected",
        fields: {
          password:
            "That college email and password don't match. Check the details your college sent.",
        },
      };
    case 404:
      return {
        kind: "rejected",
        fields: {
          email: "There's no college account for this email. Check it, or ask your college.",
        },
      };
    case 403:
      return {
        kind: "rejected",
        message: "Your college has paused Witness accounts. Ask your college's Witness admin.",
      };
    default:
      return refusal(response, "College log-in");
  }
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
