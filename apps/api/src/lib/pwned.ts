import { createHash } from "node:crypto";

/**
 * Checks a password against Have I Been Pwned's list of passwords exposed in breaches, without
 * sending the password: only the first 5 characters of its SHA-1 leave the server (k-anonymity),
 * and padded responses hide which prefix was asked about.
 *
 * Fails open: if the service is slow or down, sign-up continues. The check makes accounts safer;
 * it must never stop students from signing up.
 */
export type BreachCheck = (password: string) => Promise<boolean>;

export function createBreachCheck({
  fetch: fetchImpl = globalThis.fetch,
  timeoutMs = 1500,
}: { fetch?: typeof fetch; timeoutMs?: number } = {}): BreachCheck {
  return async (password) => {
    const digest = createHash("sha1")
      .update(password.normalize("NFC"), "utf8")
      .digest("hex")
      .toUpperCase();
    const prefix = digest.slice(0, 5);
    const suffix = digest.slice(5);
    try {
      const response = await fetchImpl(`https://api.pwnedpasswords.com/range/${prefix}`, {
        headers: { "Add-Padding": "true", "User-Agent": "witness-api" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) return false;
      const body = await response.text();
      return body.split("\n").some((line) => {
        const [hash, count] = line.trim().split(":");
        return hash === suffix && Number(count) > 0;
      });
    } catch {
      return false;
    }
  };
}

/** For tests and local development: no network calls. */
export const noBreachCheck: BreachCheck = () => Promise.resolve(false);
