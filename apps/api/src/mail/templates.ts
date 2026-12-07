import type { Email } from "./mailer.js";

/** Escapes text placed in HTML. Names come from users and must never become markup. */
const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function layout(
  to: string,
  subject: string,
  lines: string[],
  action?: { label: string; url: string },
) {
  const text = [
    ...lines,
    ...(action ? ["", `${action.label}: ${action.url}`] : []),
    "",
    "Witness",
  ].join("\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px;font:16px/1.6 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0a0a0a;background:#ffffff">
<div style="max-width:520px">
${lines.map((line) => `<p style="margin:0 0 16px">${escape(line)}</p>`).join("\n")}
${
  action
    ? `<p style="margin:24px 0"><a href="${escape(action.url)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#0a0a0a;color:#ffffff;text-decoration:none;font-weight:600">${escape(action.label)}</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#5c5c5a">If the button doesn't work, copy this link into your browser:<br>${escape(action.url)}</p>`
    : ""
}
<p style="margin:24px 0 0;font-size:13px;color:#5c5c5a">Witness</p>
</div></body></html>`;
  return { to, subject, text, html } satisfies Email;
}

export const verifySignupEmail = (to: string, name: string, url: string) =>
  layout(
    to,
    "Confirm your email for Witness",
    [
      `Hi ${name},`,
      "Confirm this is your email to finish creating your Witness account. The link works for 24 hours.",
      "If you didn't sign up for Witness, ignore this email and no account will be created.",
    ],
    { label: "Confirm my email", url },
  );

export const accountExistsEmail = (to: string, loginUrl: string, resetUrl: string) =>
  layout(to, "You already have a Witness account", [
    "Someone tried to sign up for Witness with this email, but it already has an account.",
    `If it was you, log in instead: ${loginUrl}`,
    `Forgot your password? Reset it here: ${resetUrl}`,
    "If it wasn't you, you can ignore this email. Your account hasn't changed.",
  ]);

export const resetPasswordEmail = (to: string, url: string) =>
  layout(
    to,
    "Reset your Witness password",
    [
      "Someone asked to reset the password for the Witness account with this email.",
      "If it was you, choose a new password with the link below. It works for one hour.",
      "If it wasn't you, ignore this email. Your password stays the same.",
    ],
    { label: "Choose a new password", url },
  );

export const passwordChangedEmail = (to: string, resetUrl: string) =>
  layout(to, "Your Witness password was changed", [
    "The password for your Witness account was just changed, and you were logged out on your other devices.",
    `If you didn't do this, reset your password now: ${resetUrl}`,
  ]);

const PROVIDER_NAMES = { google: "Google", microsoft: "Microsoft", github: "GitHub" } as const;

export const providerLinkedEmail = (
  to: string,
  provider: keyof typeof PROVIDER_NAMES,
  resetUrl: string,
) =>
  layout(to, `${PROVIDER_NAMES[provider]} can now sign you in to Witness`, [
    `You signed in to Witness with ${PROVIDER_NAMES[provider]} for the first time, so it's now connected to your account.`,
    `If this wasn't you, reset your password now and write to us: ${resetUrl}`,
  ]);
