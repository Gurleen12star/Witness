import type { TaskPrivate } from "@witness/shared";
import { notStyle, sheet, style, styleAt } from "../helpers.js";
import { pageSecret, practiceId, type PageSecret } from "./build.js";
import { BUTTON, CARD, GRID, HERO, NAV, NOTICE, styled } from "./css.js";

const TOP =
  '<header class="top">\n  <strong class="logo">Witness</strong>\n  <nav>\n    <a href="#">Learn</a>\n    <a href="#">Practice</a>\n  </nav>\n</header>';

const secrets: Record<string, PageSecret> = {
  "brand-colours": {
    hidden: [style(".card h2", "color", "Heading colour exact", "#4f46e5")],
    solution: styled(
      "Card",
      CARD,
      ".card h2 {\n  color: #4f46e5;\n}\n\n.card p {\n  color: #374151;\n}\n",
    ),
    mistakes: ["Colouring every h2 on the page instead of the card's"],
  },
  "card-box": {
    hidden: [
      style(".card", "border-top-width", "A 1px border", "1px"),
      style(".card", "border-top-style", "A solid border", "solid"),
      style(".card", "background-color", "A white background", "#ffffff"),
      style(".card", "padding-left", "Padding on every side", "16px"),
    ],
    solution: styled(
      "Card",
      CARD,
      ".card {\n  padding: 16px;\n  border: 1px solid #d1d5db;\n  border-radius: 8px;\n  background: white;\n}\n",
    ),
    mistakes: ["Using margin, which is space outside the border"],
  },
  "centre-text": {
    hidden: [style(".hero p", "font-style", "The paragraph is italic", "italic")],
    solution: styled(
      "Hero",
      HERO,
      ".hero {\n  text-align: center;\n}\n\n.hero h1 {\n  font-size: 48px;\n}\n\n.hero p {\n  font-style: italic;\n}\n",
    ),
    mistakes: ["Centring with margin, which moves the box, not the text"],
  },
  "nav-row": {
    hidden: [style(".menu a", "text-decoration", "No underline", "none")],
    solution: styled(
      "Menu",
      NAV,
      ".menu {\n  display: flex;\n  gap: 24px;\n}\n\n.menu a {\n  text-decoration: none;\n}\n",
    ),
    mistakes: ["Putting display: flex on the links instead of the menu"],
  },
  "space-between": {
    hidden: [style(".top", "align-items", "Centred vertically", "center")],
    solution: styled(
      "Header",
      TOP,
      ".top {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n",
    ),
    mistakes: ["Swapping justify-content and align-items"],
  },
  "three-columns": {
    hidden: [
      style(
        ".grid",
        "grid-template-columns",
        "Three equal columns",
        "repeat(3, 1fr)",
        "1fr 1fr 1fr",
      ),
      style(".grid", "column-gap", "12px between columns", "12px"),
    ],
    solution: styled(
      "Grid",
      GRID,
      ".grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n",
    ),
    mistakes: ["Setting widths on the tiles instead of columns on the grid"],
  },
  "button-hover": {
    hidden: [
      style(".primary", "color", "White text", "#ffffff"),
      sheet("\\.primary:focus(-visible)?\\s*\\{[^}]*outline", "It shows focus"),
    ],
    solution: styled(
      "Button",
      BUTTON,
      ".primary {\n  background-color: #4f46e5;\n  color: white;\n  border: none;\n  padding: 10px 20px;\n}\n\n.primary:hover {\n  background-color: #4338ca;\n}\n\n.primary:focus-visible {\n  outline: 2px solid #4f46e5;\n  outline-offset: 2px;\n}\n",
    ),
    mistakes: ["Removing the outline with nothing in its place, so keyboard users get lost"],
  },
  "notice-class": {
    hidden: [
      notStyle("p:not(.notice)", "background-color", "The other paragraph is unchanged", "#fef3c7"),
      style(".notice", "border-left-style", "A solid left border", "solid"),
    ],
    solution: styled(
      "Notices",
      NOTICE,
      ".notice {\n  background-color: #fef3c7;\n  border-left: 4px solid #f59e0b;\n}\n",
    ),
    mistakes: ["Styling p, which changes both paragraphs"],
  },
  "mobile-stack": {
    hidden: [
      style(
        ".grid",
        "grid-template-columns",
        "Three columns on wide screens",
        "repeat(3, 1fr)",
        "1fr 1fr 1fr",
      ),
      styleAt("@media (max-width: 600px)", ".grid", "display", "Still a grid on phones", "grid"),
    ],
    solution: styled(
      "Grid",
      GRID,
      ".grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n\n@media (max-width: 600px) {\n  .grid {\n    grid-template-columns: 1fr;\n  }\n}\n",
    ),
    mistakes: ["Writing min-width, which applies to wide screens instead"],
  },
  "sticky-header": {
    hidden: [
      style(".hero", "z-index", "It sits above the page", "10"),
      style(".hero", "background-color", "A white background", "#ffffff"),
    ],
    solution: styled(
      "Hero",
      HERO,
      ".hero {\n  position: sticky;\n  top: 0;\n  background: white;\n  z-index: 10;\n}\n",
    ),
    mistakes: ["position: fixed, which takes the header out of the page's flow"],
  },
};

export const cssPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [practiceId("css", slug), pageSecret(secret)]),
);
