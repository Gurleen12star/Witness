/**
 * The versions of the Terms and the Privacy Notice the website shows. A sign-up records exactly
 * which versions the student accepted, and the API refuses a sign-up made against an older page.
 * Change a version only together with the text it names, and keep the old text on record.
 */
export const LEGAL_VERSIONS = {
  terms: "2026-12-08",
  privacy: "2026-12-08",
} as const;
