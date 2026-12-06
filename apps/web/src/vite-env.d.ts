/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL that accepts a JSON POST of { email } for early access sign-ups. Optional. */
  readonly VITE_EARLY_ACCESS_ENDPOINT?: string;
  /** URL that accepts beacon POSTs of Core Web Vitals from real visitors. Optional. */
  readonly VITE_VITALS_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
