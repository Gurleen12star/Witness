/** Site-wide settings used by the page, the SEO tags and the prerender step. */
export const site = {
  name: "Witness",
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
  { label: "For colleges", href: "#colleges" },
  { label: "FAQ", href: "#faq" },
] as const;
