/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that accepts a JSON POST of { email } for early access sign-ups. Optional. */
  readonly VITE_EARLY_ACCESS_ENDPOINT?: string;
  /**
   * Base URL of the accounts API. Sign-ups POST { name, email, password } to `/signup` and log-ins
   * POST { email, password } to `/login`. Optional: without it, sign-ups join early access.
   */
  readonly VITE_AUTH_ENDPOINT?: string;
  /** "true" in preview builds: with no VITE_AUTH_ENDPOINT, sign-in goes on as a pretend student. */
  readonly VITE_DEMO?: string;
  /** "true" for a host that serves no raw data files; see src/lib/data-file.ts. */
  readonly VITE_TEXT_ASSETS?: string;
  /** The Azure OpenAI resource's origin, for Witty's voice over WebRTC. Optional. */
  readonly VITE_REALTIME_ORIGIN?: string;
  /** URL that accepts beacon POSTs of Core Web Vitals from real visitors. Optional. */
  readonly VITE_VITALS_ENDPOINT?: string;
  /** URL that accepts beacon POSTs of errors from real visitors. Optional. */
  readonly VITE_ERRORS_ENDPOINT?: string;
  /** Names the deployed build in error reports, for example a commit hash. Optional. */
  readonly VITE_RELEASE?: string;
  /** "true" for hosts that don't serve a folder's index.html, so links name the file. */
  readonly VITE_EXPLICIT_INDEX?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The year the site was built, from vite.config.ts. */
declare const __BUILD_YEAR__: number;
