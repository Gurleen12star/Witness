import type { Check, TaskPrivate } from "@witness/shared";
import { notStyle, sheet, style } from "../helpers.js";
import { pageSecret, practiceId } from "./build.js";
import { BUTTON, CARD, GRID, HERO, NAV, styled } from "./css.js";
import { AVATAR, BADGE_CARD, BANNER, FORM_BUTTON, LINKS, PHOTO, SEARCH } from "./css-2.js";

type Row = [hidden: Check[], title: string, html: string, css: string, mistake: string];

const secrets: Record<string, Row> = {
  "shout-text": [
    [notStyle(".hero h1", "text-transform", "The heading is unchanged", "uppercase")],
    "Small capitals",
    HERO,
    ".hero p {\n  text-transform: uppercase;\n  letter-spacing: 2px;\n}\n",
    "Typing the words in capitals in the HTML",
  ],
  "readable-lines": [
    [notStyle(".card h2", "font-size", "The heading is unchanged", "18px")],
    "Room between lines",
    CARD,
    ".card p {\n  line-height: 1.6;\n  font-size: 18px;\n}\n",
    "line-height: 1.6px, which squashes the lines together",
  ],
  "semi-bold": [
    [notStyle(".card p", "font-weight", "The paragraph is unchanged", "600")],
    "Weight of a heading",
    CARD,
    ".card h2 {\n  font-weight: 600;\n  color: #111827;\n}\n",
    "font-style: bold, which isn't a value",
  ],
  "plain-links": [
    [style(".menu a:last-child", "text-decoration", "Every link", "none")],
    "Links without underlines",
    NAV,
    ".menu a {\n  text-decoration: none;\n  color: #4f46e5;\n}\n",
    "Styling .menu instead of its links",
  ],
  "id-banner": [
    [notStyle("p", "background-color", "The paragraph is unchanged", "#0f766e")],
    "Style by id",
    BANNER,
    "#banner {\n  background: #0f766e;\n  color: white;\n}\n",
    "Writing .banner, which is a class selector",
  ],
  "outside-links": [
    [notStyle('a[href="/learn"]', "color", "The inside link is unchanged", "#b91c1c")],
    "Mark outside links",
    LINKS,
    'a[target="_blank"] {\n  color: #b91c1c;\n}\n',
    "Colouring every link",
  ],
  "child-links": [
    [style(".menu > a:last-child", "padding-left", "Every side, every link", "8px")],
    "Direct children only",
    NAV,
    ".menu > a {\n  padding: 8px;\n}\n",
    "Writing .menu a, which also reaches deeper links",
  ],
  "striped-tiles": [
    [
      notStyle(".tile:nth-child(2)", "background-color", "Tile 2 isn't shaded", "#e0e7ff"),
      style(".tile:nth-child(5)", "background-color", "Tile 5 is shaded", "#e0e7ff"),
    ],
    "Every other tile",
    GRID,
    ".tile:nth-child(odd) {\n  background: #e0e7ff;\n}\n",
    "Writing :nth-child(even), which shades the other ones",
  ],
  "centred-card": [
    [notStyle(".card", "text-align", "The text isn't centred", "center")],
    "Centre a box",
    CARD,
    ".card {\n  max-width: 320px;\n  margin: 0 auto;\n}\n",
    "text-align: center, which centres the words, not the box",
  ],
  "border-box": [
    [style("p", "box-sizing", "Every element", "border-box")],
    "Sizes that include padding",
    CARD,
    "* {\n  box-sizing: border-box;\n}\n",
    "Setting it on .card only",
  ],
  "underlined-hero": [
    [
      style(".hero", "border-bottom-style", "A solid line", "solid"),
      style(".hero", "border-bottom-color", "An indigo line", "#4f46e5"),
    ],
    "A thick underline",
    HERO,
    ".hero {\n  border-bottom: 4px solid #4f46e5;\n  padding-bottom: 24px;\n}\n",
    "text-decoration: underline, which underlines the words",
  ],
  "round-avatar": [
    [style(".avatar", "height", "64px tall", "64px")],
    "A round photo",
    AVATAR,
    ".avatar {\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n}\n",
    "Different width and height, which makes an oval",
  ],
  "card-shadow": [
    [sheet("box-shadow\\s*:\\s*[^;]*\\d", "The shadow has sizes")],
    "Lift the card",
    CARD,
    ".card {\n  box-shadow: 0 4px 12px rgb(0 0 0 / 0.1);\n  border-radius: 12px;\n}\n",
    "Using border for the shadow",
  ],
  "menu-column": [
    [style(".menu", "row-gap", "8px between links", "8px")],
    "A side menu",
    NAV,
    ".menu {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n",
    "flex-direction: row, which is the default",
  ],
  "dead-centre": [
    [style(".hero", "display", "A flex container", "flex")],
    "Centre in the middle",
    HERO,
    ".hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n}\n",
    "Forgetting the height, so there's nothing to centre in",
  ],
  "wrap-tiles": [
    [
      style(".grid", "display", "A flex container", "flex"),
      style(".tile:last-child", "width", "Every tile", "120px"),
    ],
    "Tiles that wrap",
    GRID,
    ".grid {\n  display: flex;\n  flex-wrap: wrap;\n}\n\n.tile {\n  width: 120px;\n}\n",
    "Leaving out flex-wrap, so the tiles shrink",
  ],
  "grow-input": [
    [notStyle(".search button", "flex-grow", "The button doesn't grow", "1")],
    "A search box that fills",
    SEARCH,
    ".search {\n  display: flex;\n}\n\n.search input {\n  flex: 1;\n}\n",
    "Growing the form instead of the input",
  ],
  "four-columns": [
    [
      style(".grid", "display", "A grid", "grid"),
      style(".grid", "row-gap", "Gaps both ways", "16px"),
    ],
    "Four columns",
    GRID,
    ".grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 16px;\n}\n",
    "Writing repeat(1fr, 4), with the count last",
  ],
  "wide-tile": [
    [notStyle(".tile:nth-child(2)", "grid-column", "Only the first spans", "span 2")],
    "A tile that spans",
    GRID,
    ".grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n\n.tile:first-child {\n  grid-column: span 2;\n}\n",
    "grid-column: 2, which moves the tile instead of widening it",
  ],
  "auto-fit": [
    [sheet("\\.grid\\s*\\{[^}]*display\\s*:\\s*grid", "The grid rule is on .grid")],
    "As many as fit",
    GRID,
    ".grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));\n}\n",
    "minmax(1fr, 160px), with the sizes the wrong way round",
  ],
  "grid-centre": [
    [notStyle(".hero", "display", "Not flex", "flex")],
    "Centre with grid",
    HERO,
    ".hero {\n  display: grid;\n  place-items: center;\n}\n",
    "place-content, which moves the whole block",
  ],
  "hover-underline": [
    [sheet(":hover", "There's a hover rule")],
    "Underline on hover",
    NAV,
    ".menu a {\n  text-decoration: none;\n}\n\n.menu a:hover {\n  text-decoration: underline;\n}\n",
    "Writing a :hover with a space before it",
  ],
  "disabled-button": [
    [sheet(":disabled", "It uses :disabled")],
    "A disabled look",
    FORM_BUTTON,
    ".primary:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n",
    "Styling .primary always, so it looks off when enabled too",
  ],
  "focus-ring": [
    [sheet(":focus-visible", "It uses :focus-visible")],
    "Show keyboard focus",
    BUTTON,
    ".primary:focus-visible {\n  outline: 3px solid #f59e0b;\n  outline-offset: 2px;\n}\n",
    "outline: none, which hides focus completely",
  ],
  "smooth-hover": [
    [sheet("0?\\.2s|200ms", "It takes 0.2s")],
    "A smooth change",
    BUTTON,
    ".primary {\n  transition: background-color 0.2s;\n}\n",
    "Putting the transition only in :hover, so it snaps back",
  ],
  "corner-badge": [
    [style(".badge", "top", "8px from the top", "8px")],
    "A corner badge",
    BADGE_CARD,
    ".card {\n  position: relative;\n}\n\n.badge {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n}\n",
    "Leaving the card static, so the badge flies to the page's corner",
  ],
  "fixed-button": [
    [notStyle(".primary", "position", "Not sticky", "sticky")],
    "A button that stays",
    BUTTON,
    ".primary {\n  position: fixed;\n  bottom: 16px;\n  right: 16px;\n}\n",
    "position: absolute, which scrolls away",
  ],
  "three-on-desktop": [
    [style(".grid", "display", "A grid", "grid")],
    "Three columns on big screens",
    GRID,
    ".grid {\n  display: grid;\n  grid-template-columns: 1fr;\n}\n\n@media (min-width: 768px) {\n  .grid {\n    grid-template-columns: repeat(3, 1fr);\n  }\n}\n",
    "max-width, which applies to small screens",
  ],
  "hide-on-phones": [
    [notStyle(".menu", "display", "Shown on big screens", "none")],
    "Hide on phones",
    NAV,
    "@media (max-width: 600px) {\n  .menu {\n    display: none;\n  }\n}\n",
    "Hiding it outside the media query, so it's gone everywhere",
  ],
  "fluid-image": [
    [notStyle(".photo", "width", "No fixed width", "600px")],
    "Images that fit",
    PHOTO,
    ".photo {\n  max-width: 100%;\n  height: auto;\n}\n",
    "width: 100%, which also stretches small images",
  ],
  "fluid-heading": [
    [sheet("6vw", "It grows with the width")],
    "A heading that scales",
    HERO,
    ".hero h1 {\n  font-size: clamp(32px, 6vw, 64px);\n}\n",
    "clamp(64px, 6vw, 32px), with the limits swapped",
  ],
  "brand-variable": [
    [sheet("var\\(--brand\\)", "The variable is read")],
    "One colour, one place",
    BUTTON,
    ":root {\n  --brand: #4f46e5;\n}\n\n.primary {\n  background: var(--brand);\n}\n",
    "Writing var(brand) without the dashes",
  ],
};

export const cssPractice2Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, [hidden, title, html, css, mistake]]) => [
    practiceId("css", slug),
    pageSecret({ hidden, solution: styled(title, html, css), mistakes: [mistake] }),
  ]),
);
