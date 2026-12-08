import type { AuthMode } from "@/config/site";
import {
  institutionLogIn,
  logIn,
  signUp,
  validateInstitution,
  validateLogIn,
  validateSignUp,
  type AuthConfig,
  type AuthOutcome,
  type FieldErrors,
  type SignUpInput,
} from "./auth";

/** What the student has typed into the account form. Log-in uses only the email and password. */
export type Values = SignUpInput;

export const EMPTY: Values = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  dateOfBirth: "",
  role: "",
  schoolClass: "",
  degree: "",
  track: "",
  jobRole: "",
  acceptTerms: false,
};

/** A message under the form: an error to fix, or information with an optional demo link. */
export type Notice = { tone: "error" | "info"; message: string; demo?: boolean };

/** Everything that differs between the account page's three forms. */
export type ModeSpec = {
  title: string;
  lead: string;
  submit: string;
  busy: string;
  /** Whether this form is the full sign-up, with its extra questions. */
  signUp: boolean;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordAutocomplete: "new-password" | "current-password";
  /** Lists the password rules under a new password. */
  passwordRules: boolean;
  /** Offers Google, Microsoft and GitHub, with this intent. */
  providers: "signup" | "login" | null;
  validate: (values: Values) => FieldErrors;
  send: (values: Values, config: AuthConfig) => Promise<AuthOutcome>;
  /** Shown when nothing is connected to receive the request yet. */
  notOpen: Notice;
};

export const MODES: Record<AuthMode, ModeSpec> = {
  signup: {
    title: "Create your account",
    lead: "Learn to code, not to prompt. It takes a minute.",
    submit: "Create account",
    busy: "Sending your confirmation link",
    signUp: true,
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordAutocomplete: "new-password",
    passwordRules: true,
    providers: "signup",
    validate: (values) => validateSignUp(values),
    send: (values, config) => signUp(values, config),
    notOpen: {
      tone: "info",
      message: "Witness accounts open soon, so nothing was sent yet.",
      demo: true,
    },
  },
  login: {
    title: "Welcome back",
    lead: "Log in to pick up where you left off.",
    submit: "Log in",
    busy: "Logging you in",
    signUp: false,
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordAutocomplete: "current-password",
    passwordRules: false,
    providers: "login",
    validate: validateLogIn,
    send: (values, config) => logIn(values, config),
    notOpen: {
      tone: "info",
      message: "Witness accounts open soon, so there's nothing to log in to yet.",
      demo: true,
    },
  },
  institution: {
    title: "Log in with your college",
    lead: "Your college has already made your account. Use the college email and password it gave you.",
    submit: "Log in",
    busy: "Logging you in",
    signUp: false,
    emailLabel: "College email",
    emailPlaceholder: "roll.number@college.edu.in",
    passwordLabel: "Password from your college",
    passwordAutocomplete: "current-password",
    passwordRules: false,
    providers: null,
    validate: validateInstitution,
    send: (values, config) => institutionLogIn(values, config),
    notOpen: {
      tone: "info",
      message: "College accounts open soon, so there's nothing to log in to yet.",
      demo: true,
    },
  },
};

/**
 * Why a sign-in with Google, Microsoft or GitHub came back without signing in. The API sends the
 * student back to this page with one of these codes in `?error=`.
 */
export const SIGN_IN_ERROR_CODES = [
  "oauth_cancelled",
  "oauth_failed",
  "oauth_expired",
  "email_unverified",
  "account_conflict",
  "account_suspended",
  "parental_consent_pending",
  "provider_unavailable",
] as const;
export type SignInError = (typeof SIGN_IN_ERROR_CODES)[number] | "none";

export const SIGN_IN_ERRORS: Record<Exclude<SignInError, "none">, string> = {
  oauth_cancelled: "Sign-in was cancelled. Choose another way to continue, or try again.",
  oauth_failed:
    "We couldn't finish signing you in with that account. Try again, or use your email.",
  oauth_expired: "That sign-in took too long or started in another browser. Try again here.",
  email_unverified:
    "That account's email isn't verified, so it can't sign you in. Verify it with the provider, or sign up with your email.",
  account_conflict:
    "Your Witness account is already connected to a different account with that provider. Use that one, or your email.",
  account_suspended: "This account is suspended. Write to us if you think that's a mistake.",
  parental_consent_pending: "This account is waiting for a parent's permission.",
  provider_unavailable: "That sign-in option isn't available yet. Use your email for now.",
};

export const FAILED: Notice = {
  tone: "error",
  message: "We couldn't reach Witness. Check your connection and try again.",
};
