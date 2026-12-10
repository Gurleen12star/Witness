import type { Task } from "@witness/shared";
import { page, sheet, style, styleAt } from "../helpers.js";
import { pageTask } from "./build.js";

const LINK = '<link rel="stylesheet" href="style.css" />';

/** A page with its HTML written, and a style sheet for the student to fill. */
export const styled = (title: string, body: string, css = "/* Your CSS here */\n") => ({
  "index.html": page(title, body, LINK),
  "style.css": css,
});

export const CARD = '<div class="card">\n  <h2>Witty</h2>\n  <p>Your coding coach.</p>\n</div>';
export const NAV =
  '<nav class="menu">\n  <a href="#">Home</a>\n  <a href="#">Learn</a>\n  <a href="#">Practice</a>\n</nav>';
export const GRID =
  '<section class="grid">\n  <div class="tile">1</div>\n  <div class="tile">2</div>\n  <div class="tile">3</div>\n  <div class="tile">4</div>\n  <div class="tile">5</div>\n  <div class="tile">6</div>\n</section>';
export const BUTTON = '<button class="primary">Submit</button>';
export const NOTICE = '<p class="notice">Fees are due on Friday.</p>\n<p>Library closes at 8.</p>';
export const HERO =
  '<header class="hero">\n  <h1>Learn to code</h1>\n  <p>One run at a time.</p>\n</header>';

/** CSS practice: colours, the box model, flexbox, grid, states and responsive rules. */
export const cssPractice: Task[] = [
  pageTask("css", {
    slug: "brand-colours",
    title: "Brand colours",
    difficulty: "easy",
    tags: ["colours", "selectors"],
    text: [
      "In **style.css**, give the card's heading the colour `#4f46e5` and its paragraph the colour `#374151`. Don't change the HTML.",
    ],
    starter: styled("Card", CARD),
    checks: [
      style(".card h2", "color", "The heading is #4f46e5", "#4f46e5"),
      style(".card p", "color", "The paragraph is #374151", "#374151"),
    ],
    result: "A coloured heading and paragraph",
    hints: [
      "A selector picks elements; .card h2 means an h2 inside class card.",
      "The text colour property is color.",
      ".card h2 { color: #4f46e5; }",
    ],
  }),
  pageTask("css", {
    slug: "card-box",
    title: "A padded card",
    difficulty: "easy",
    tags: ["box model"],
    text: [
      "Make the card a box: `16px` of padding, a `1px solid #d1d5db` border, `8px` rounded corners and a white background.",
    ],
    starter: styled("Card", CARD),
    checks: [
      style(".card", "padding-top", "16px of padding", "16px"),
      style(".card", "border-radius", "8px rounded corners", "8px"),
    ],
    result: "A white card with padding, border and rounded corners",
    hints: [
      "Padding is space inside the border; the border is drawn around it.",
      "border takes a width, a style and a colour in one line.",
      ".card { padding: 16px; border: 1px solid #d1d5db; border-radius: 8px; background: white; }",
    ],
  }),
  pageTask("css", {
    slug: "centre-text",
    title: "Centre the hero",
    difficulty: "easy",
    tags: ["text"],
    text: [
      "Centre the text of the `.hero` header, make its heading `48px` tall, and make the paragraph italic.",
    ],
    starter: styled("Hero", HERO),
    checks: [
      style(".hero", "text-align", "The text is centred", "center"),
      style(".hero h1", "font-size", "The heading is 48px", "48px"),
    ],
    result: "A centred header with a big heading",
    hints: [
      "Text alignment is set on the box that holds the text.",
      "font-size sets size; font-style sets italic.",
      ".hero { text-align: center; } .hero h1 { font-size: 48px; } .hero p { font-style: italic; }",
    ],
  }),
  pageTask("css", {
    slug: "nav-row",
    title: "Menu in a row",
    difficulty: "medium",
    tags: ["flexbox"],
    text: [
      "Make the menu's links sit in a row with `24px` between them, using flexbox on `.menu`. Remove the links' underline.",
    ],
    starter: styled("Menu", NAV),
    checks: [
      style(".menu", "display", "The menu is a flex container", "flex"),
      style(".menu", "column-gap", "24px between the links", "24px"),
    ],
    result: "Three links in a row, spaced, without underlines",
    hints: [
      "display: flex on the parent lays its children out in a row.",
      "gap sets the space between them.",
      ".menu { display: flex; gap: 24px; } .menu a { text-decoration: none; }",
    ],
  }),
  pageTask("css", {
    slug: "space-between",
    title: "Logo left, menu right",
    difficulty: "medium",
    tags: ["flexbox"],
    text: [
      "The header holds a logo and the menu. Use flexbox so the logo sits at the left edge and the menu at the right, both centred vertically.",
    ],
    starter: styled(
      "Header",
      '<header class="top">\n  <strong class="logo">Witness</strong>\n  <nav>\n    <a href="#">Learn</a>\n    <a href="#">Practice</a>\n  </nav>\n</header>',
    ),
    checks: [
      style(".top", "display", "The header is a flex container", "flex"),
      style(".top", "justify-content", "The two ends are pushed apart", "space-between"),
    ],
    result: "Logo on the left, menu on the right",
    hints: [
      "justify-content shares out space along the row.",
      "align-items lines things up across the row.",
      ".top { display: flex; justify-content: space-between; align-items: center; }",
    ],
  }),
  pageTask("css", {
    slug: "three-columns",
    title: "Three-column grid",
    difficulty: "medium",
    tags: ["grid"],
    text: ["Lay the six tiles out in a grid of three equal columns with `12px` gaps."],
    starter: styled("Grid", GRID),
    checks: [
      style(".grid", "display", "The section is a grid", "grid"),
      style(".grid", "row-gap", "12px gaps", "12px"),
    ],
    result: "Two rows of three tiles",
    hints: [
      "display: grid on the parent, then say what its columns are.",
      "1fr is one share of the free space; repeat(3, 1fr) is three equal columns.",
      ".grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }",
    ],
  }),
  pageTask("css", {
    slug: "button-hover",
    title: "Button states",
    difficulty: "medium",
    tags: ["pseudo-classes", "states"],
    text: [
      "Style `.primary`: background `#4f46e5`, white text, no border, `10px 20px` of padding. When the pointer is over it, the background becomes `#4338ca`. When it has keyboard focus, show a `2px solid #4f46e5` outline `2px` away from it.",
    ],
    starter: styled("Button", BUTTON),
    checks: [
      style(".primary", "background-color", "The button is indigo", "#4f46e5"),
      sheet("\\.primary:hover\\s*\\{[^}]*#4338ca", "It darkens on hover"),
    ],
    result: "An indigo button that darkens on hover and shows focus",
    hints: [
      "A state is a pseudo-class after the selector, such as :hover.",
      ":focus-visible shows only for the keyboard; outline-offset moves the outline away.",
      ".primary:hover { background-color: #4338ca; }",
    ],
  }),
  pageTask("css", {
    slug: "notice-class",
    title: "Only the notice",
    difficulty: "easy",
    tags: ["selectors", "classes"],
    text: [
      "Give only the paragraph with the class `notice` a yellow background `#fef3c7` and a `4px solid #f59e0b` left border. The other paragraph must stay as it is.",
    ],
    starter: styled("Notices", NOTICE),
    checks: [
      style(".notice", "background-color", "The notice is yellow", "#fef3c7"),
      style(".notice", "border-left-width", "It has a 4px left border", "4px"),
    ],
    result: "One highlighted notice",
    hints: [
      "A class selector starts with a dot.",
      "border-left sets only the left border.",
      ".notice { background-color: #fef3c7; border-left: 4px solid #f59e0b; }",
    ],
  }),
  pageTask("css", {
    slug: "mobile-stack",
    title: "Stack on phones",
    difficulty: "hard",
    tags: ["responsive", "media queries", "grid"],
    text: ["Make the grid three equal columns, but on screens `600px` wide or less, one column."],
    starter: styled("Grid", GRID),
    checks: [
      style(".grid", "display", "The section is a grid", "grid"),
      styleAt(
        "@media (max-width: 600px)",
        ".grid",
        "grid-template-columns",
        "One column on phones",
        "1fr",
      ),
    ],
    result: "Three columns, one on small screens",
    hints: [
      "A media query applies rules only when its condition is true.",
      "@media (max-width: 600px) { ... } holds the phone rules.",
      "Inside it: .grid { grid-template-columns: 1fr; }",
    ],
  }),
  pageTask("css", {
    slug: "sticky-header",
    title: "Header that stays",
    difficulty: "hard",
    tags: ["position"],
    text: [
      "Keep the `.hero` header at the top of the window while the page scrolls: make it sticky at `top: 0`, give it a white background, and put it above the rest with `z-index: 10`.",
    ],
    starter: styled("Hero", HERO),
    checks: [
      style(".hero", "position", "The header is sticky", "sticky"),
      style(".hero", "top", "It sticks at the very top", "0px", "0"),
    ],
    result: "A header that sticks to the top",
    hints: [
      "position: sticky keeps an element in view once it reaches an edge.",
      "top says which edge, and how far from it.",
      ".hero { position: sticky; top: 0; background: white; z-index: 10; }",
    ],
  }),
];
