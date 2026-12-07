import { postJson } from "./http";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/** Sends an early access request. Throws when the endpoint does not accept it. */
export async function requestEarlyAccess(endpoint: string, email: string): Promise<void> {
  const response = await postJson(endpoint, { email: email.trim() });
  if (!response.ok) {
    throw new Error(`Early access request failed with status ${response.status}`);
  }
}
