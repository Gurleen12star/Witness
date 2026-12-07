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
  type Field,
  type FieldErrors,
} from "./auth";

/** What the student has typed into the account form. */
export type Values = { name: string; email: string; password: string };

/** A message under the form: an error to fix, or information with an optional demo link. */
export type Notice = { tone: "error" | "info"; message: string; demo?: boolean };

/** Everything that differs between the account page's three forms. */
export type ModeSpec = {
  title: string;
  lead: string;
  submit: string;
  busy: string;
  /** The inputs the form shows, in order. */
  fields: readonly Field[];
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
    busy: "Creating your account",
    fields: ["name", "email", "password"],
    emailLabel: "Email",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordAutocomplete: "new-password",
    passwordRules: true,
    providers: "signup",
    validate: validateSignUp,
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
    fields: ["email", "password"],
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
    fields: ["email", "password"],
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

export const FAILED: Notice = {
  tone: "error",
  message: "We couldn't reach Witness. Check your connection and try again.",
};
