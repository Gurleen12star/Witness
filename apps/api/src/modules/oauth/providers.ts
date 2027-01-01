import { decodeIdToken, GitHub, Google, MicrosoftEntraId } from "arctic";
import type { Config } from "../../config.js";
import type { OAuthProvider } from "../../db/schema.js";
import type { Clock } from "../../lib/clock.js";
import {
  githubIdentity,
  googleIdentity,
  IdentityError,
  microsoftIdentity,
  type Identity,
} from "./identity.js";

/** One way to sign in. Real providers wrap Arctic; tests use fakes with the same shape. */
export interface IdentityProvider {
  readonly id: OAuthProvider;
  authorizationUrl(state: string, codeVerifier: string): URL;
  identify(code: string, codeVerifier: string): Promise<Identity>;
}

export type Providers = Partial<Record<OAuthProvider, IdentityProvider>>;

export const callbackUrl = (config: Config, provider: OAuthProvider) =>
  `${config.API_ORIGIN}${config.API_PATH}/auth/oauth/${provider}/callback`;

/** Lets students with several accounts pick one, instead of being signed in with the last used. */
const chooseAccount = (url: URL) => {
  url.searchParams.set("prompt", "select_account");
  return url;
};

const GITHUB_API = "https://api.github.com";

async function githubGet(path: string, accessToken: string): Promise<unknown> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "witness-api",
    },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new IdentityError(`GitHub ${path} answered ${response.status}`);
  return response.json();
}

/** The providers configured for this deployment; one without an id and secret is left out. */
export function createProviders(config: Config, clock: Clock): Providers {
  const providers: Providers = {};

  if (config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET) {
    const clientId = config.GOOGLE_CLIENT_ID;
    const google = new Google(clientId, config.GOOGLE_CLIENT_SECRET, callbackUrl(config, "google"));
    providers.google = {
      id: "google",
      authorizationUrl: (state, verifier) =>
        chooseAccount(
          google.createAuthorizationURL(state, verifier, ["openid", "email", "profile"]),
        ),
      identify: async (code, verifier) => {
        const tokens = await google.validateAuthorizationCode(code, verifier);
        return googleIdentity(decodeIdToken(tokens.idToken()), clientId, clock.now());
      },
    };
  }

  if (config.MICROSOFT_CLIENT_ID && config.MICROSOFT_CLIENT_SECRET) {
    const clientId = config.MICROSOFT_CLIENT_ID;
    const microsoft = new MicrosoftEntraId(
      config.MICROSOFT_TENANT,
      clientId,
      config.MICROSOFT_CLIENT_SECRET,
      callbackUrl(config, "microsoft"),
    );
    providers.microsoft = {
      id: "microsoft",
      authorizationUrl: (state, verifier) =>
        chooseAccount(
          microsoft.createAuthorizationURL(state, verifier, ["openid", "email", "profile"]),
        ),
      identify: async (code, verifier) => {
        const tokens = await microsoft.validateAuthorizationCode(code, verifier);
        return microsoftIdentity(decodeIdToken(tokens.idToken()), clientId, clock.now());
      },
    };
  }

  if (config.GITHUB_CLIENT_ID && config.GITHUB_CLIENT_SECRET) {
    const github = new GitHub(
      config.GITHUB_CLIENT_ID,
      config.GITHUB_CLIENT_SECRET,
      callbackUrl(config, "github"),
    );
    providers.github = {
      id: "github",
      // GitHub's OAuth apps don't take a PKCE challenge through Arctic; state alone protects it.
      authorizationUrl: (state) =>
        github.createAuthorizationURL(state, ["read:user", "user:email"]),
      identify: async (code) => {
        const tokens = await github.validateAuthorizationCode(code);
        const accessToken = tokens.accessToken();
        const [user, emails] = await Promise.all([
          githubGet("/user", accessToken),
          githubGet("/user/emails", accessToken),
        ]);
        return githubIdentity(user, emails);
      },
    };
  }

  return providers;
}
