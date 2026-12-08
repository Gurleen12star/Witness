import {
  EMAIL_MAX,
  isRealDate,
  NAME_MAX,
  PASSWORD_MAX,
  PASSWORD_MESSAGE,
  passwordChecks,
  readProfile,
  type Profile,
} from "@witness/shared";
import { z } from "zod";

export const email = z
  .string({ error: "Enter your email." })
  .trim()
  .toLowerCase()
  .normalize("NFC")
  .max(EMAIL_MAX, "That email is too long.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter an email like name@college.edu.");

/** A new password: the same rules the website lists under the field. */
export const password = z
  .string({ error: "Enter a password." })
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)
  .refine((value) => passwordChecks(value).every((check) => check.met), {
    error: PASSWORD_MESSAGE,
  });

/** A password being checked at log-in: only its length is limited, never its content. */
export const existingPassword = z
  .string({ error: "Enter your password." })
  .min(1, "Enter your password.")
  .max(PASSWORD_MAX, "That password is too long.");

export const displayName = z
  .string({ error: "Enter your name." })
  .normalize("NFC")
  // Control characters and invisible formatting marks have no place in a name.
  .transform((value) =>
    value
      .replace(/[\p{Cc}\p{Cf}]/gu, "")
      .replace(/\s+/g, " ")
      .trim(),
  )
  .pipe(z.string().min(1, "Enter your name.").max(NAME_MAX, `Use at most ${NAME_MAX} characters.`));

export const dateOfBirth = z
  .string({ error: "Enter your date of birth." })
  .refine((value) => isRealDate(value) && value >= "1900-01-01", {
    error: "Enter a real date of birth.",
  });

export const token = z.string({ error: "This link is incomplete." }).min(1).max(100);

/** "I am a…" and its follow-up question, flat so each maps to one form field. */
const profileAnswers = {
  role: z.string().max(32).optional(),
  schoolClass: z.string().max(32).optional(),
  degree: z.string().max(32).optional(),
  track: z.string().max(32).optional(),
  jobRole: z.string().max(32).optional(),
};

/** Acceptance of the Terms and the Privacy Notice, with the versions the page showed. */
const legal = {
  acceptTerms: z.literal(true, { error: "Accept the Terms and Privacy Notice to continue." }),
  termsVersion: z.string().max(20),
  privacyVersion: z.string().max(20),
};

type ProfileInput = {
  role?: string | undefined;
  schoolClass?: string | undefined;
  degree?: string | undefined;
  track?: string | undefined;
  jobRole?: string | undefined;
};

/**
 * Problems that involve more than one field: the follow-up question for the chosen role, and
 * (for sign-up) the password typed twice. `when` makes them run even when other fields have
 * problems, so the form shows everything to fix at once rather than one round at a time.
 */
function crossFieldChecks(confirm: boolean) {
  return (
    value: ProfileInput & { password?: unknown; confirmPassword?: unknown },
    context: z.RefinementCtx,
  ) => {
    if (confirm && typeof value.password === "string" && value.confirmPassword !== value.password) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "The passwords don't match.",
      });
    }
    const result = readProfile(value);
    if (!result.ok)
      context.addIssue({ code: "custom", path: [result.field], message: result.message });
  };
}
const always = { when: () => true };

/**
 * Turns the answers into a Profile. Zod runs a transform even after a check reported a problem,
 * so incomplete answers report their problem here too and never pass as a success.
 */
function withProfile<T extends ProfileInput>(
  value: T,
  context: z.RefinementCtx,
): T & { profile: Profile } {
  const result = readProfile(value);
  if (result.ok) return { ...value, profile: result.profile };
  context.addIssue({ code: "custom", path: [result.field], message: result.message });
  return z.NEVER;
}

export const signUpBody = z
  .object({
    name: displayName,
    email,
    password,
    confirmPassword: z.string({ error: "Type your password again." }).max(PASSWORD_MAX),
    dateOfBirth,
    ...profileAnswers,
    ...legal,
  })
  .superRefine(crossFieldChecks(true), always)
  .transform(withProfile);

export const logInBody = z.object({ email, password: existingPassword });
export const emailBody = z.object({ email });
export const tokenBody = z.object({ token });
export const resetBody = z.object({ token, password });
export const changePasswordBody = z.object({
  currentPassword: existingPassword,
  newPassword: password,
});

/** Finishing a first sign-in with a provider: the same questions, minus email and password. */
export const finishBody = z
  .object({
    dateOfBirth,
    name: displayName.optional(),
    ...profileAnswers,
    ...legal,
  })
  .superRefine(crossFieldChecks(false), always)
  .transform(withProfile);
