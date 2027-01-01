/** Site-wide settings used by the page, the SEO tags and the prerender step. */
export const site = {
  name: "Witness",
  /** For the copyright line; set at build time so it never goes stale. */
  year: __BUILD_YEAR__,
  title: "Witness | AI can write code. Can you?",
  description:
    "AI can write code. Can you? Witness helps students learn to code, not to prompt: it records every run of your code and shows why it worked or failed, line by line. Learn, prepare and build in web development, AI/ML, data analytics, DSA, CS fundamentals and HFT.",
  shortDescription: "Learn to code. Not to prompt.",
  /**
   * Where students write about their data and accounts. Named in the Privacy Notice, as the DPDP
   * Act requires. Replace with the real inbox once the domain is bought.
   */
  privacyEmail: "privacy@witness.example",
  locale: "en_IN",
  themeColor: { light: "#ffffff", dark: "#000000" },
  keywords: [
    "learn coding with AI",
    "code debugging for students",
    "viva preparation",
    "lab practical preparation",
    "placement preparation for engineering students",
    "B.Tech coding practice",
    "DSA practice sheets",
    "system design practice",
    "operating systems interview questions",
    "DBMS and computer networks practice",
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

export type PageId =
  "home" | "auth" | "continue" | "legal" | "start" | "campus" | "learn" | "dashboard" | DeskPageId;

/** The desks: one page for each track, all built from the same parts. */
export const DESK_PAGES = ["ai", "data", "fundamentals", "dsa", "hft"] as const;
export type DeskPageId = (typeof DESK_PAGES)[number];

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
  continue: {
    path: "/auth/continue/",
    title: "Your account | Witness",
    description: "Confirm your email, reset your password or finish creating your Witness account.",
    indexed: false,
  },
  start: {
    path: "/start/",
    title: "Set up your learning | Witness",
    description: "A few questions so Witness builds a learning plan and workspace that fit you.",
    indexed: false,
  },
  campus: {
    path: "/campus/",
    title: "Placement batches | Witness",
    description:
      "For placement cells: see how a batch is preparing, who needs a nudge and which topics are hard.",
    indexed: false,
  },
  learn: {
    path: "/learn/",
    title: "Your workspace | Witness",
    description:
      "Lessons, tasks and your coach, in one place. Write the code yourself and see every run.",
    indexed: false,
  },
  dashboard: {
    path: "/dashboard/",
    title: "Your dashboard | Witness",
    description:
      "Your progress, courses, practice problems and attendance in one place. Pick up where you left off.",
    indexed: false,
  },
  ai: {
    path: "/ai/",
    title: "AI and machine learning | Witness",
    description:
      "Your AI/ML desk: courses, interactive labs, Python problems, roadmaps and interview prep.",
    indexed: false,
  },
  data: {
    path: "/data/",
    title: "Data science and analytics | Witness",
    description:
      "Your data desk: Excel, SQL, Power BI, Python, statistics and prediction, with practice and hiring rounds.",
    indexed: false,
  },
  fundamentals: {
    path: "/fundamentals/",
    title: "CS fundamentals | Witness",
    description:
      "Your fundamentals desk: operating systems, OOP, networks, DBMS and system design, with labs and a whiteboard.",
    indexed: false,
  },
  dsa: {
    path: "/dsa/",
    title: "Data structures and algorithms | Witness",
    description: "Your DSA desk: every structure and pattern, with sheets by role and company.",
    indexed: false,
  },
  hft: {
    path: "/hft/",
    title: "High-frequency trading | Witness",
    description:
      "Your HFT desk: markets, probability, quant research, C++ and low-latency systems.",
    indexed: false,
  },
  legal: {
    path: "/legal/",
    title: "Terms of Use and Privacy Notice | Witness",
    description:
      "The terms for using Witness, and how Witness collects, uses and protects your personal data under India's DPDP Act.",
    indexed: true,
  },
};

/** The account page's forms: a personal sign-up or log-in, or a college account's log-in. */
export type AuthMode = "signup" | "login" | "institution";

/** Some hosts don't serve a folder's index.html, so links there name the file. */
const explicitIndex = import.meta.env.VITE_EXPLICIT_INDEX === "true";

/** Each page's folder, and how deep it sits, for building links that work from any folder. */
const FOLDERS: Record<PageId, string> = {
  home: "",
  auth: "auth/",
  continue: "auth/continue/",
  legal: "legal/",
  start: "start/",
  campus: "campus/",
  learn: "learn/",
  dashboard: "dashboard/",
  ai: "ai/",
  data: "data/",
  fundamentals: "fundamentals/",
  dsa: "dsa/",
  hft: "hft/",
};
const depth = (page: PageId) => FOLDERS[page].split("/").filter(Boolean).length;

/** A relative link from one page to another, with an optional query string and hash. */
export function pageHref(
  to: PageId,
  { from = "home", query = "", hash = "" }: { from?: PageId; query?: string; hash?: string } = {},
): string {
  const up = "../".repeat(depth(from));
  const folder = FOLDERS[to];
  const target = explicitIndex ? `${folder}index.html` : folder || (up ? "" : "./");
  return `${up}${target}${query}${hash}`;
}

/** The public pages about the tracks, written at build time (see features/catalog). */
export const TRACK_PAGES = [
  { slug: "full-stack", label: "Full stack development" },
  { slug: "ai-ml", label: "AI and machine learning" },
  { slug: "data-science", label: "Data science and analytics" },
  { slug: "dsa", label: "Data structures and algorithms" },
  { slug: "fundamentals", label: "CS fundamentals" },
  { slug: "hft", label: "High-frequency trading" },
] as const;
export const trackHref = (slug: (typeof TRACK_PAGES)[number]["slug"]) =>
  `tracks/${slug}/${explicitIndex ? "index.html" : ""}`;

/** The steps the "continue" page handles; each arrives from an email or a provider. */
export type ContinueStep = "verify" | "reset" | "forgot" | "finish";

/** Links between the pages, relative so the site works from any folder. */
export const links = {
  /** The landing page, from itself. */
  home: pageHref("home"),
  /** The account page, from the landing page. Sign-up is the default mode. */
  account: (mode: AuthMode) =>
    pageHref("auth", { query: mode === "signup" ? "" : `?mode=${mode}` }),
  /** The landing page, from the account page, optionally at a section such as "#tracks". */
  homeFromAccount: (hash = "") => pageHref("home", { from: "auth", hash }),
};
