import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts secrets kept for a student, such as their GitHub token, with AES-256-GCM. The key
 * comes from the configuration, so a copy of the database alone reveals nothing.
 */
export type SecretBox = {
  seal(plain: string): Buffer;
  open(sealed: Buffer): string;
};

/** A box from a 32-byte key, given as base64. */
export function secretBox(keyBase64: string): SecretBox {
  const key = Buffer.from(keyBase64, "base64");
  if (key.length !== 32) throw new Error("The secret key must be 32 bytes, base64-encoded.");
  return {
    seal(plain) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
      // Version byte, then the nonce, the tag and the ciphertext.
      return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), body]);
    },
    open(sealed) {
      if (sealed[0] !== 1 || sealed.length < 29) throw new Error("Unknown secret format.");
      const decipher = createDecipheriv("aes-256-gcm", key, sealed.subarray(1, 13));
      decipher.setAuthTag(sealed.subarray(13, 29));
      return Buffer.concat([decipher.update(sealed.subarray(29)), decipher.final()]).toString(
        "utf8",
      );
    },
  };
}
