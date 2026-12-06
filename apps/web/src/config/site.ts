/** Site-wide settings used by the page, the SEO tags and the prerender step. */
export const site = {
  name: "Witness",
  title: "Witness | Code with AI. Understand every line.",
  description:
    "Witness records every run of your code and shows why it worked or failed, line by line. Learn, prepare and build in web development, AI/ML, system design, HFT and data analytics, and walk into practicals, vivas and placement interviews ready.",
  shortDescription: "Code with AI. Understand every line.",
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
  { label: "Tracks", href: "#tracks" },
  { label: "How it works", href: "#how-it-works" },
  { label: "For colleges", href: "#colleges" },
  { label: "FAQ", href: "#faq" },
] as const;
