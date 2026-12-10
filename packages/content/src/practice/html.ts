import type { Check, Task } from "@witness/shared";
import { attr, count, doctype, order, page, text } from "../helpers.js";
import { pageTask } from "./build.js";

/** A blank page to start from. */
export const blank = (title: string) => ({
  "index.html": page(title, "<!-- Your HTML goes here -->"),
});

/** An attribute that must be there, whatever its value. */
export const present = (selector: string, name: string, label: string): Check => ({
  kind: "attr",
  selector,
  name,
  label,
  present: true,
});

/** HTML practice: building pages from the right elements, one structure at a time. */
export const htmlPractice: Task[] = [
  pageTask("html", {
    slug: "about-me",
    title: "About me",
    difficulty: "easy",
    tags: ["headings", "paragraphs"],
    text: [
      "Make a page with a main heading `<h1>` saying `About me` and two paragraphs under it. The first says `I study computer science.` and the second `I am learning to code with Witness.`",
    ],
    starter: blank("About me"),
    checks: [
      text("h1", "The heading says About me", "About me"),
      count("p", "There are two paragraphs", 2, 2),
    ],
    result: "A heading and two paragraphs",
    hints: [
      "Everything you see goes inside the body.",
      "One h1, then two p elements, each holding its own sentence.",
      "<h1>About me</h1> then <p>I study computer science.</p> then the second p.",
    ],
  }),
  pageTask("html", {
    slug: "link-out",
    title: "A link that opens safely",
    difficulty: "easy",
    tags: ["links", "attributes"],
    text: [
      'Add a link with the words `Read the docs` going to `https://developer.mozilla.org`. It must open in a new tab, so give it `target="_blank"`, and `rel="noopener"` so the new page can\'t control yours.',
    ],
    starter: blank("Links"),
    checks: [
      text("a", "The link says Read the docs", "Read the docs"),
      attr("a", "href", "It goes to MDN", "https://developer.mozilla.org"),
      attr("a", "target", "It opens in a new tab", "_blank"),
    ],
    result: "One link to MDN that opens in a new tab",
    hints: [
      "A link is the a element; where it goes is its href.",
      "target and rel are attributes too, written inside the opening tag.",
      '<a href="https://developer.mozilla.org" target="_blank" rel="noopener">Read the docs</a>',
    ],
  }),
  pageTask("html", {
    slug: "image-alt",
    title: "An image everyone can read",
    difficulty: "easy",
    tags: ["images", "accessibility"],
    text: [
      "Show the image `campus.jpg` with the alternative text `Our college's main building`, and a width of 400. Put it inside a `figure`, with a `figcaption` saying `The main building, 2026`.",
    ],
    starter: blank("Campus"),
    checks: [
      attr("figure img", "src", "The image is campus.jpg", "campus.jpg"),
      attr("figure img", "alt", "It has the alternative text", "Our college's main building"),
      text("figure figcaption", "The caption is there", "The main building, 2026"),
    ],
    result: "A captioned image with alt text",
    hints: [
      "img has no closing tag; everything about it goes in attributes.",
      "alt describes the picture for screen readers and when it doesn't load.",
      '<figure><img src="campus.jpg" alt="..." width="400"><figcaption>...</figcaption></figure>',
    ],
  }),
  pageTask("html", {
    slug: "shopping-list",
    title: "Shopping list",
    difficulty: "easy",
    tags: ["lists"],
    text: [
      "Make a heading `<h2>` saying `Hostel shopping` and a bulleted list of three items: `Bucket`, `Extension cord`, `Notebooks`.",
    ],
    starter: blank("Shopping"),
    checks: [
      text("h2", "The heading says Hostel shopping", "Hostel shopping"),
      count("ul > li", "The list has three items", 3, 3),
    ],
    result: "A heading and a bulleted list",
    hints: [
      "A bulleted list is an unordered list.",
      "ul holds the list; each item is an li inside it.",
      "<ul><li>Bucket</li><li>Extension cord</li><li>Notebooks</li></ul>",
    ],
  }),
  pageTask("html", {
    slug: "recipe-steps",
    title: "Recipe steps",
    difficulty: "easy",
    tags: ["lists"],
    text: [
      "Write the steps to make chai as a numbered list, in this order: `Boil water`, `Add tea leaves`, `Add milk and sugar`, `Strain and serve`.",
    ],
    starter: blank("Chai"),
    checks: [
      count("ol > li", "There are four steps", 4, 4),
      text("ol > li:first-child", "The first step is Boil water", "Boil water"),
    ],
    result: "A numbered list of four steps",
    hints: [
      "A numbered list is an ordered list.",
      "ol instead of ul; the items are still li.",
      "The browser numbers them, so don't type the numbers yourself.",
    ],
  }),
  pageTask("html", {
    slug: "timetable",
    title: "Timetable",
    difficulty: "medium",
    tags: ["tables"],
    text: [
      "Make a table with a header row of `Day`, `Subject` and `Time`, and two rows below it: `Monday`, `DBMS`, `10:00` and `Tuesday`, `Networks`, `11:30`.",
      "Use `th` for the header cells, inside a `thead`, and put the other rows in a `tbody`.",
    ],
    starter: blank("Timetable"),
    checks: [
      count("thead th", "The header has three cells", 3, 3),
      count("tbody tr", "There are two rows of classes", 2, 2),
    ],
    result: "A table with a header and two rows",
    hints: [
      "A table is rows (tr) of cells.",
      "Header cells are th; ordinary cells are td.",
      "table > thead > tr > th, and table > tbody > tr > td.",
    ],
  }),
  pageTask("html", {
    slug: "login-form",
    title: "Login form",
    difficulty: "medium",
    tags: ["forms", "accessibility"],
    text: [
      "Make a form with an email box and a password box, each with a `label` joined to it by `for` and `id` (use the ids `email` and `password`), both required, and a button that says `Log in`.",
    ],
    starter: blank("Log in"),
    checks: [
      attr("input#email", "type", "The email box is type email", "email"),
      attr("input#password", "type", "The password box hides what's typed", "password"),
      text("form button", "The button says Log in", "Log in"),
    ],
    result: "A form with two labelled boxes and a button",
    hints: [
      "Each box is an input; its type decides what kind.",
      "A label's for must equal its input's id.",
      "Add the word required inside each input tag.",
    ],
  }),
  pageTask("html", {
    slug: "landmarks",
    title: "Page landmarks",
    difficulty: "medium",
    tags: ["semantics"],
    text: [
      "Lay a page out with landmarks, in this order: a `header` holding an `h1` saying `Campus News`, a `nav` with two links, a `main` with an `article` that has an `h2`, and a `footer`.",
    ],
    starter: blank("Campus News"),
    checks: [
      text("header h1", "The header has the title", "Campus News"),
      order(["header", "nav", "main", "footer"], "The landmarks are in order"),
    ],
    result: "header, nav, main and footer in order",
    hints: [
      "Landmarks are elements named after what they hold.",
      "The links go in nav; the story goes in main, inside an article.",
      "header, then nav with two a, then main > article > h2, then footer.",
    ],
  }),
  pageTask("html", {
    slug: "branch-select",
    title: "Choose a branch",
    difficulty: "medium",
    tags: ["forms"],
    text: [
      "Make a labelled drop-down with the id `branch` and the label `Branch`, offering three options: `CSE`, `ECE` and `ME`, with the values `cse`, `ece` and `me`.",
    ],
    starter: blank("Branch"),
    checks: [
      count("select#branch option", "There are three options", 3, 3),
      attr("label", "for", "The label belongs to the drop-down", "branch"),
    ],
    result: "A labelled drop-down with three branches",
    hints: [
      "A drop-down is a select with option elements inside.",
      "Each option has a value (sent with the form) and text (shown).",
      '<option value="cse">CSE</option>',
    ],
  }),
  pageTask("html", {
    slug: "glossary",
    title: "Glossary",
    difficulty: "medium",
    tags: ["lists", "semantics"],
    text: [
      "Make a glossary with a description list: the terms `HTML`, `CSS` and `JavaScript`, each followed by a one-line description of your own.",
    ],
    starter: blank("Glossary"),
    checks: [count("dl > dt", "Three terms", 3, 3), count("dl > dd", "Three descriptions", 3, 3)],
    result: "Three terms, each with its description",
    hints: [
      "Terms and descriptions are a description list.",
      "dl holds the list; dt is a term and dd its description.",
      "<dl><dt>HTML</dt><dd>...</dd> and so on.",
    ],
  }),
  pageTask("html", {
    slug: "meal-choice",
    title: "Veg or non-veg",
    difficulty: "hard",
    tags: ["forms", "accessibility"],
    text: [
      "Make a group of radio buttons for the mess menu: a `fieldset` with the `legend` `Meal`, and two choices, `Veg` and `Non-veg`, each with its own label. Only one may be picked, so both share the name `meal`. Their values are `veg` and `nonveg`.",
    ],
    starter: blank("Meal"),
    checks: [
      text("fieldset > legend", "The group is called Meal", "Meal"),
      count("fieldset input[type=radio][name=meal]", "Two radios share the name meal", 2, 2),
    ],
    result: "A labelled group of two radio buttons",
    hints: [
      "Radios with the same name form one group: picking one unpicks the other.",
      "fieldset groups them; legend is the group's title.",
      'Each input type="radio" needs an id and a label with the matching for.',
    ],
  }),
  pageTask("html", {
    slug: "full-page",
    title: "A complete page",
    difficulty: "hard",
    tags: ["structure", "head"],
    text: [
      'Starting from nothing, write a whole HTML page: the doctype, `html` with `lang="en"`, a `head` with `meta charset="utf-8"` and the title `Witty\'s notes`, and a body with an `h1` saying `Witty\'s notes`.',
    ],
    starter: { "index.html": "" },
    checks: [
      doctype(),
      attr("html", "lang", "The page says it's in English", "en"),
      text("h1", "The heading is there", "Witty's notes"),
    ],
    result: "A complete page that says what language it's in",
    hints: [
      "Every page starts with the doctype line.",
      "Then html, holding head and body.",
      '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>...</title></head><body>...</body></html>',
    ],
  }),
];
