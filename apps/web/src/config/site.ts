/** Site-wide settings used by the page, the SEO tags and the prerender step. */
export const site = {
  name: "Witness",
  /** For the copyright line; set at build time so it never goes stale. */
  year: __BUILD_YEAR__,
  title: "Witness | AI can write code. Can you?",
  description:
    "AI can write code. Can you? Witness helps students learn to code, not to prompt: it records every run of your code and shows why it worked or failed, line by line. Learn, prepare and build in web development, AI/ML, system design, HFT and data analytics.",
  shortDescription: "Learn to code. Not to prompt.",
  locale: "en_IN",
  themeColor: { light: "#ffffff", dark: "#000000" },
  keywords: [
    "learn coding with AI",
    "code debugging for students",
    "viva preparation",
    "lab practical preparation",
    "placement preparation for engineering students",
    "B.Tech coding practice",
    "system design practice",
    "AI engineer interview preparation",
    "HFT C++ preparation",
    "SQL practice",
  ],
} as const;

export const navigation = [
  { label: "Try it", href: "#tracks" },
  { label: "New to code", href: "#first-code" },
  { label: "Tracks", href: "#paths" },
  { label: "Lab manuals", href: "#lab-manual" },
  { label: "For colleges", href: "#colleges" },
  { label: "FAQ", href: "#faq" },
] as const;

export type PageId = "home" | "auth";

/** What each page tells search engines and link previews. */
export const pageMeta: Record<
  PageId,
  { path: string; title: string; description: string; indexed: boolean }
> = {
  home: { path: "/", title: site.title, description: site.description, indexed: true },
  auth: {
    path: "/auth/",
    title: "Sign up or log in | Witness",
    description:
      "Create your Witness account or log in. Learn to code, not to prompt, from first year to placements.",
    // An account form has nothing for search results; links from it still count.
    indexed: false,
  },
};

/** The account page's forms: a personal sign-up or log-in, or a college account's log-in. */
export type AuthMode = "signup" | "login" | "institution";

/** Some hosts don't serve a folder's index.html, so links there name the file. */
const explicitIndex = import.meta.env.VITE_EXPLICIT_INDEX === "true";

/** Links between the pages, relative so the site works from any folder. */
export const links = {
  /** The landing page, from itself. */
  home: explicitIndex ? "index.html" : "./",
  /** The account page, from the landing page. Sign-up is the default mode. */
  account: (mode: AuthMode) =>
    `${explicitIndex ? "auth/index.html" : "auth/"}${mode === "signup" ? "" : `?mode=${mode}`}`,
  /** The landing page, from the account page, optionally at a section such as "#tracks". */
  homeFromAccount: (hash = "") => `${explicitIndex ? "../index.html" : "../"}${hash}`,
};
