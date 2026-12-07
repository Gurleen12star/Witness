import { z } from "zod";

/** Same rules as the website's forms, so a form that passes there passes here. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const email = z
  .string({ error: "Enter your email." })
  .trim()
  .toLowerCase()
  .normalize("NFC")
  .max(254, "That email is too long.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter an email like name@college.edu.");

export const password = z
  .string({ error: "Enter a password." })
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters, with a letter and a number.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`)
  .refine((value) => /\p{L}/u.test(value) && /\p{N}/u.test(value), {
    error: `Use at least ${PASSWORD_MIN} characters, with a letter and a number.`,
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
  .pipe(z.string().min(1, "Enter your name.").max(100, "Use at most 100 characters."));

export const dateOfBirth = z
  .string({ error: "Enter your date of birth." })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && value >= "1900-01-01"
    );
  }, "Enter a real date of birth.");

export const token = z.string({ error: "This link is incomplete." }).min(1).max(100);

export const signUpBody = z.object({
  name: displayName,
  email,
  password,
  dateOfBirth,
  noticeVersion: z.string().max(20),
});

export const logInBody = z.object({ email, password: existingPassword });
export const emailBody = z.object({ email });
export const tokenBody = z.object({ token });
export const resetBody = z.object({ token, password });
export const changePasswordBody = z.object({
  currentPassword: existingPassword,
  newPassword: password,
});
