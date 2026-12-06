/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that accepts a JSON POST of { email } for early access sign-ups. Optional. */
  readonly VITE_EARLY_ACCESS_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
