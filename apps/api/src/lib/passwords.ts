import { hash, verify, type Options } from "@node-rs/argon2";

/**
 * OWASP's recommended minimum: 19 MiB of memory, 2 passes, 1 lane. The library's default
 * algorithm is Argon2id (its enum can't be imported under isolatedModules); a test checks that
 * every hash starts with $argon2id$, and the database refuses any other.
 */
const PRODUCTION: Options = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export type PasswordHasher = {
  hash(password: string): Promise<string>;
  verify(hash: string, password: string): Promise<boolean>;
  /** Spends the same time as a real check, for accounts that don't exist (see logIn). */
  burn(password: string): Promise<void>;
  /** True when a stored hash used weaker settings than today's, so it should be redone. */
  needsRehash(hash: string): boolean;
};

/**
 * The same password typed on a phone and a laptop can arrive as different Unicode (an accented
 * letter as one character or two). NFC makes them the same before hashing.
 */
const normalise = (password: string) => password.normalize("NFC");

export function createPasswordHasher(options: Options = PRODUCTION): PasswordHasher {
  const params: Options = { ...options };
  const current = `$argon2id$v=19$m=${options.memoryCost ?? 19_456},t=${options.timeCost ?? 2},p=${options.parallelism ?? 1}$`;
  let dummy: Promise<string> | undefined;
  return {
    needsRehash: (stored) => !stored.startsWith(current),
    hash: (password) => hash(normalise(password), params),
    verify: async (stored, password) => {
      try {
        return await verify(stored, normalise(password));
      } catch {
        // A malformed stored hash must never let anyone in.
        return false;
      }
    },
    burn: async (password) => {
      dummy ??= hash("witness-timing-equaliser", params);
      await verify(await dummy, normalise(password)).catch(() => false);
    },
  };
}
