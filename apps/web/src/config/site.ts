/** Site-wide settings used by the page, the SEO tags and the prerender step. */
export const site = {
  name: "Witness",
  title: "Witness | Use AI. Keep the skill.",
  description:
    "Witness records every run of your code, explains why it failed from what actually happened, and tracks which lines you truly understand. Learn, prepare and build across web development, AI/ML, system design, HFT and data analytics.",
  shortDescription: "Use AI. Keep the skill.",
  locale: "en_IN",
  themeColor: { light: "#ffffff", dark: "#000000" },
  keywords: [
    "learn coding with AI",
    "code debugging for students",
    "viva preparation",
    "lab practical preparation",
    "system design practice",
    "AI engineer interview preparation",
    "HFT C++ preparation",
    "SQL practice",
  ],
} as const;

export const navigation = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Tracks", href: "#tracks" },
  { label: "For colleges", href: "#colleges" },
  { label: "Privacy", href: "#privacy" },
] as const;
