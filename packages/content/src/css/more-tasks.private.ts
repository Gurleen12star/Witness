import type { TaskPrivate } from "@witness/shared";
import { notStyle, sheet, style } from "../helpers.js";
import { cssMoreTasks } from "./more-tasks.js";

const starterOf = (id: string) => cssMoreTasks.find((task) => task.id === id)!.starter;
/** The page as given, with the stylesheet that solves it. */
const withCss = (id: string, css: string) => ({ ...starterOf(id), "style.css": css });
/** The page as given, with more rules after the stylesheet it started with. */
const addedTo = (id: string, css: string) =>
  withCss(id, `${starterOf(id)["style.css"] ?? ""}\n${css}`);

/** Server-only: hidden checks and reference answers for CSS modules 5 to 11 and the test questions. */
export const cssMoreTasksPrivate: Record<string, TaskPrivate> = {
  "css-5-easy": {
    hiddenChecks: [
      style(".menu", "list-style-type", "The bullets stay off", "none"),
      style(".menu", "column-gap", "The gap is between columns", "16px"),
    ],
    solution: withCss(
      "css-5-easy",
      ".menu {\n  list-style: none;\n  padding: 0;\n  display: flex;\n  justify-content: space-between;\n  gap: 16px;\n}\n",
    ),
    commonMistakes: ["display: flex on the li items", "justify-content: space-around"],
  },
  "css-5-medium": {
    hiddenChecks: [
      style(".hero", "min-height", "The height is kept", "300px"),
      style(".hero", "background-color", "The colour is kept", "#e0f2fe"),
    ],
    solution: withCss(
      "css-5-medium",
      ".hero {\n  min-height: 300px;\n  background-color: #e0f2fe;\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n}\n",
    ),
    commonMistakes: ["justify-content and align-items the wrong way round", "No column direction"],
  },
  "css-5-hard": {
    hiddenChecks: [
      style(".card", "flex-shrink", "A card can shrink", "1"),
      style(".card", "padding", "The padding is kept", "16px"),
    ],
    solution: withCss(
      "css-5-hard",
      ".cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 16px;\n}\n\n.card {\n  flex: 1 1 200px;\n  padding: 16px;\n  background-color: #f1f5f9;\n}\n",
    ),
    commonMistakes: [
      "flex: 1, which starts at 0 and never wraps",
      "flex-wrap on the cards instead of the container",
    ],
  },
  "css-6-easy": {
    hiddenChecks: [
      style(".gallery", "column-gap", "The gap is 16px", "16px"),
      style(".gallery div", "padding", "The padding is kept", "24px"),
    ],
    solution: withCss(
      "css-6-easy",
      ".gallery {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n\n.gallery div {\n  padding: 24px;\n  background-color: #bfdbfe;\n}\n",
    ),
    commonMistakes: ["grid-template-rows instead of columns", "display: flex"],
  },
  "css-6-medium": {
    hiddenChecks: [
      style(".layout", "gap", "The gap is 24px", "24px"),
      style("main", "padding", "The padding is kept", "12px"),
    ],
    solution: withCss(
      "css-6-medium",
      ".layout {\n  display: grid;\n  grid-template-columns: 200px 1fr;\n  gap: 24px;\n}\n\nheader,\nfooter {\n  grid-column: 1 / -1;\n}\n\nheader,\nnav,\nmain,\nfooter {\n  padding: 12px;\n  background-color: #e2e8f0;\n}\n",
    ),
    commonMistakes: ["Columns written as 200px 200px", "Only the header spans both columns"],
  },
  "css-6-hard": {
    hiddenChecks: [
      style(".gallery", "grid-template-columns", "The columns are set"),
      style(".item", "padding", "The padding is kept", "24px"),
      sheet("auto-fit", "auto-fit stretches the columns"),
    ],
    solution: withCss(
      "css-6-hard",
      ".gallery {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));\n  gap: 16px;\n}\n\n.item {\n  padding: 24px;\n  background-color: #bfdbfe;\n}\n\n.item--wide {\n  grid-column: span 2;\n}\n",
    ),
    commonMistakes: ["auto-fill leaving empty columns", "minmax(160px, 160px)"],
  },
  "css-7-easy": {
    hiddenChecks: [
      notStyle(".container", "width", "The container has no fixed width", "900px"),
      notStyle("img", "width", "The image has no fixed width", "1200px"),
      style(".container", "margin-right", "Both sides are auto", "auto"),
    ],
    solution: withCss(
      "css-7-easy",
      ".container {\n  max-width: 800px;\n  margin: 0 auto;\n}\n\nimg {\n  max-width: 100%;\n  height: auto;\n}\n",
    ),
    commonMistakes: ["Keeping width: 900px", "max-width on the page but not the image"],
  },
  "css-7-medium": {
    hiddenChecks: [
      style(".columns", "display", "The columns are still flex", "flex"),
      notStyle(".columns", "flex-direction", "The wide layout is still a row", "column"),
      style(".columns", "gap", "The wide gap is still 16px", "16px"),
    ],
    solution: addedTo(
      "css-7-medium",
      "@media (max-width: 600px) {\n  .columns {\n    flex-direction: column;\n    gap: 8px;\n  }\n}\n",
    ),
    commonMistakes: ["min-width instead of max-width", "Changing the wide layout too"],
  },
  "css-7-hard": {
    hiddenChecks: [
      sheet("^(?!.*max-width)", "Only min-width queries are used"),
      style(".grid", "gap", "The gap is kept", "16px"),
      style(".grid", "display", "It is a grid", "grid"),
    ],
    solution: withCss(
      "css-7-hard",
      ".grid {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 16px;\n}\n\n@media (min-width: 700px) {\n  .grid {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n\n@media (min-width: 1000px) {\n  .grid {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}\n",
    ),
    commonMistakes: [
      "Three columns as the plain rule",
      "The 1000px query written before the 700px one",
    ],
  },
  "css-8-easy": {
    hiddenChecks: [
      style("button", "background-color", "The normal colour is kept", "#1d4ed8"),
      sheet(":focus-visible", "Keyboard focus is styled too"),
    ],
    solution: withCss(
      "css-8-easy",
      "button {\n  padding: 12px 24px;\n  border: 0;\n  color: #ffffff;\n  background-color: #1d4ed8;\n  transition: background-color 200ms ease;\n}\n\nbutton:hover,\nbutton:focus-visible {\n  background-color: #1e40af;\n}\n",
    ),
    commonMistakes: ["transition only on the hover rule", "transition: all 2s"],
  },
  "css-8-medium": {
    hiddenChecks: [
      style(".spinner", "animation-timing-function", "The speed is steady", "linear"),
      style(".spinner", "border-radius", "The circle is kept", "50%"),
    ],
    solution: addedTo(
      "css-8-medium",
      "@keyframes spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n.spinner {\n  animation: spin 1s linear infinite;\n}\n",
    ),
    commonMistakes: ["rotate(360) without deg", "No infinite, so it stops after one turn"],
  },
  "css-8-hard": {
    hiddenChecks: [
      style(".badge", "animation-name", "The badge still pulses normally", "pulse"),
      style(".card", "transition-property", "The card still transitions normally", "transform"),
    ],
    solution: addedTo(
      "css-8-hard",
      "@media (prefers-reduced-motion: reduce) {\n  .badge {\n    animation: none;\n  }\n\n  .card {\n    transition: none;\n  }\n}\n",
    ),
    commonMistakes: [
      "Turning the animation off for everyone",
      "The query written before the rules it overrides",
    ],
  },
  "css-9-easy": {
    hiddenChecks: [
      style(".btn", "color", "The text is white", "#ffffff"),
      sheet("var\\(--brand\\)[^}]*\\}[^}]*var\\(--brand\\)", "It is used twice"),
    ],
    solution: withCss(
      "css-9-easy",
      ":root {\n  --brand: #0b5fff;\n}\n\nh1 {\n  color: var(--brand);\n}\n\n.btn {\n  background-color: var(--brand);\n  color: #ffffff;\n}\n",
    ),
    commonMistakes: ["One hyphen in the name", "Defining it on .btn, so the heading cannot see it"],
  },
  "css-9-medium": {
    hiddenChecks: [
      style(".card", "background-color", "The background is kept", "#f1f5f9"),
      sheet(":root\\s*\\{", "The value is on :root"),
    ],
    solution: withCss(
      "css-9-medium",
      ":root {\n  --space: 8px;\n}\n\n.card {\n  padding: calc(var(--space) * 2);\n  margin-bottom: calc(var(--space) * 4);\n  background-color: #f1f5f9;\n}\n",
    ),
    commonMistakes: [
      "calc(var(--space)*2) written without spaces around the plus or minus",
      "Writing 2 * var(--space) with no calc",
    ],
  },
  "css-9-hard": {
    hiddenChecks: [
      sheet("\\[data-theme=[\"']?dark[\"']?\\]", "A dark theme exists"),
      sheet(":root\\s*\\{[^}]*--bg:\\s*#fff(fff)?\\b", "The light background is defined"),
      style("html", "--text", "The dark text is read from the root", "#e2e8f0"),
    ],
    solution: withCss(
      "css-9-hard",
      ':root {\n  --bg: #ffffff;\n  --text: #111827;\n}\n\n[data-theme="dark"] {\n  --bg: #0f172a;\n  --text: #e2e8f0;\n}\n\nbody {\n  background-color: var(--bg);\n  color: var(--text);\n}\n',
    ),
    commonMistakes: [
      "The dark rule written before :root, so the light one wins",
      "Defining the variables on body",
    ],
  },
  "css-10-easy": {
    hiddenChecks: [
      style("button", "color", "The text is white", "#ffffff"),
      style("button", "padding-top", "The padding is kept", "8px"),
    ],
    solution: withCss(
      "css-10-easy",
      ".btn {\n  padding: 8px 16px;\n  border: 0;\n}\n\n.btn--primary {\n  background-color: #16a34a;\n  color: #ffffff;\n}\n",
    ),
    commonMistakes: [
      "Making the id rule green and keeping !important",
      "Adding a second !important",
    ],
  },
  "css-10-medium": {
    hiddenChecks: [
      style(".card", "padding", "The card has 16px padding", "16px"),
      style(".card", "border-top-color", "A plain card is slate", "#cbd5e1"),
      style(".card--featured", "border-top-width", "The modifier keeps the border", "1px"),
    ],
    solution: withCss(
      "css-10-medium",
      ".card {\n  border: 1px solid #cbd5e1;\n  padding: 16px;\n}\n\n.card__title {\n  font-size: 1.25rem;\n}\n\n.card--featured {\n  border-color: #f59e0b;\n}\n",
    ),
    commonMistakes: [
      "The modifier written before .card, so .card wins",
      "Using an id for the featured card",
    ],
  },
  "css-10-hard": {
    hiddenChecks: [
      sheet("^(?!.*!\\s*important)", "No !important"),
      sheet("box-sizing:\\s*border-box", "The reset is kept"),
      sheet("border-radius:\\s*6px", "The button is kept"),
    ],
    solution: withCss(
      "css-10-hard",
      "@layer reset, base, components;\n\n@layer reset {\n  * {\n    margin: 0;\n    box-sizing: border-box;\n  }\n}\n\n@layer base {\n  body {\n    font-family: system-ui, sans-serif;\n  }\n}\n\n@layer components {\n  .btn {\n    padding: 8px 16px;\n    border-radius: 6px;\n  }\n}\n",
    ),
    commonMistakes: ["The layers declared in the wrong order", "A rule in the wrong layer"],
  },
  "css-11-easy": {
    hiddenChecks: [
      style(".thumb", "width", "The thumbnail fills the width", "100%"),
      style("h1", "font-size", "The heading uses clamp", "clamp(1.5rem,4vw,3rem)"),
    ],
    solution: withCss(
      "css-11-easy",
      "h1 {\n  font-size: clamp(1.5rem, 4vw, 3rem);\n}\n\n.thumb {\n  aspect-ratio: 16 / 9;\n  width: 100%;\n  object-fit: cover;\n}\n",
    ),
    commonMistakes: ["clamp with the values in the wrong order", "aspect-ratio: 16:9"],
  },
  "css-11-medium": {
    hiddenChecks: [
      style(".field", "margin-bottom", "The margin is kept", "12px"),
      sheet(":has\\(", "It uses :has()"),
      sheet("&", "It uses nesting"),
    ],
    solution: withCss(
      "css-11-medium",
      ".field {\n  margin-bottom: 12px;\n  border: 1px solid #cbd5e1;\n  padding: 8px;\n\n  & label {\n    font-weight: 600;\n  }\n}\n\n.field:has(input:invalid) {\n  border-color: #dc2626;\n}\n",
    ),
    commonMistakes: ["input:invalid selected instead of the field", "A nested rule without &"],
  },
  "css-11-hard": {
    hiddenChecks: [
      style(".card", "flex-direction", "A narrow card is still a column", "column"),
      style(".card", "display", "It is still flex", "flex"),
      sheet("@container", "It uses @container"),
    ],
    solution: addedTo(
      "css-11-hard",
      ".card-list {\n  container-type: inline-size;\n}\n\n@container (min-width: 400px) {\n  .card {\n    flex-direction: row;\n    gap: 16px;\n  }\n}\n",
    ),
    commonMistakes: ["@media instead of @container", "container-type on the card, not its parent"],
  },
  "css-it-1": {
    hiddenChecks: [style(".badge", "background-color", "The colour is kept", "#fde68a")],
    solution: addedTo(
      "css-it-1",
      ".badge {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  height: 120px;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-it-2": {
    hiddenChecks: [style(".page", "column-gap", "The gap is 20px", "20px")],
    solution: withCss(
      "css-it-2",
      ".page {\n  display: grid;\n  grid-template-columns: 2fr 1fr;\n  gap: 20px;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-it-3": {
    hiddenChecks: [
      notStyle("h1", "font-size", "The wide size is not the phone size", "1.75rem"),
      style("h1", "font-size", "Normally it is 2.5rem", "2.5rem"),
    ],
    solution: addedTo(
      "css-it-3",
      "@media (max-width: 600px) {\n  h1 {\n    font-size: 1.75rem;\n  }\n}\n",
    ),
    commonMistakes: [],
  },
  "css-it-4": {
    hiddenChecks: [style("a", "color", "The normal colour is kept", "#1d4ed8")],
    solution: withCss(
      "css-it-4",
      "a {\n  color: #1d4ed8;\n  transition: color 150ms ease;\n}\n\na:hover {\n  color: #be123c;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-at-1": {
    hiddenChecks: [style(".btn", "background-color", "It follows the variable", "var(--accent)")],
    solution: withCss(
      "css-at-1",
      ":root {\n  --accent: #7c3aed;\n}\n\n.btn {\n  background-color: var(--accent);\n}\n",
    ),
    commonMistakes: [],
  },
  "css-at-2": {
    hiddenChecks: [
      style(".alert", "background-color", "The first alert is plain", "#e2e8f0"),
      sheet("\\.alert\\s*\\{[^}]*\\}\\s*\\.alert--danger", "The modifier comes after the block"),
    ],
    solution: withCss(
      "css-at-2",
      ".alert {\n  background-color: #e2e8f0;\n}\n\n.alert--danger {\n  background-color: #fecaca;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-at-3": {
    hiddenChecks: [style(".banner", "font-size", "The size is fluid", "clamp(1.25rem,3vw,2rem)")],
    solution: withCss(
      "css-at-3",
      ".banner {\n  font-size: clamp(1.25rem, 3vw, 2rem);\n  aspect-ratio: 3 / 1;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-at-4": {
    hiddenChecks: [sheet("@layer\\s+base", "A base layer")],
    solution: withCss(
      "css-at-4",
      "@layer base, components;\n\n@layer base {\n  body {\n    margin: 0;\n  }\n}\n\n@layer components {\n  .btn {\n    padding: 8px;\n  }\n}\n",
    ),
    commonMistakes: [],
  },
};
