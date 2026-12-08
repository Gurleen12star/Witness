import type { Lesson } from "@witness/shared";
import { check, html, list, p, page, tip, warn } from "../helpers.js";

/** HTML, Foundation: the lessons of modules 1 to 5. */
export const htmlLessons: Lesson[] = [
  /* ---------------------------------------------------------------- Module 1: first page */
  {
    id: "html-1-1",
    title: "What a web page is made of",
    minutes: 8,
    blocks: [
      p(
        "Every web page you have ever opened is a text file written in **HTML**. The browser reads that file and draws what it describes: headings, paragraphs, pictures, buttons.",
      ),
      p(
        "HTML describes content with **tags**. A tag is a word in angle brackets. Most come in pairs: an opening tag, the content, and a closing tag with a slash.",
      ),
      {
        type: "figure",
        figure: "tag-anatomy",
        caption: "An element: opening tag, content, closing tag",
      },
      html(
        "<h1>Hello, world</h1>\n<p>This is my first web page.</p>",
        "Two elements: a heading and a paragraph",
      ),
      p(
        "The opening tag, the content and the closing tag together make an **element**. `h1` means the biggest heading; `p` means a paragraph.",
      ),
      tip(
        "Tags are not shown on the page. They tell the browser what each piece of text is, and the browser decides how it looks.",
      ),
      {
        type: "tryit",
        language: "html",
        code: "<h1>Hello, world</h1>\n<p>Change this sentence and press Run.</p>",
        prompt: "Change the words inside the tags, then run it.",
      },
      check(
        "html-1-1-a",
        "Which part of `<p>Hi</p>` is the closing tag?",
        ["<p>", "Hi", "</p>", "p"],
        2,
        "The closing tag repeats the name with a slash before it: </p>.",
      ),
      check(
        "html-1-1-b",
        "What does the browser show for `<h1>Welcome</h1>`?",
        ["The text <h1>Welcome</h1>", "Welcome, as a big heading", "Nothing", "An error"],
        1,
        "Tags aren't shown. The browser shows the content, styled as a heading.",
      ),
    ],
    practice: {
      goal: "Write a heading that says Hello, world and a paragraph about yourself under it.",
      files: { "index.html": "<!-- Write your heading and paragraph here -->\n" },
    },
  },
  {
    id: "html-1-2",
    title: "The boilerplate every page starts with",
    minutes: 10,
    blocks: [
      p(
        "A complete HTML page has a fixed outline, called the **boilerplate**. You will type it at the top of every page you make, so it is worth understanding each line.",
      ),
      {
        type: "figure",
        figure: "page-anatomy",
        caption: "The boilerplate: what goes in the head and what goes in the body",
      },
      html(page("My first page", "<h1>Hello, world</h1>")),
      list([
        "`<!DOCTYPE html>` tells the browser this is a modern HTML page. It always comes first.",
        '`<html lang="en">` wraps the whole page. `lang` tells screen readers and search engines the language.',
        "`<head>` holds information **about** the page, not shown in it.",
        '`<meta charset="utf-8">` lets the page show every language\'s letters, ₹ and emoji included.',
        '`<meta name="viewport" …>` makes the page fit a phone screen instead of shrinking.',
        "`<title>` is the text on the browser tab and in search results.",
        "`<body>` holds everything the visitor sees.",
      ]),
      warn(
        'Without `<!DOCTYPE html>` browsers switch to an old "quirks" mode and pages can look different in each browser.',
      ),
      p(
        "Notice how each element sits **inside** another: the title is inside the head, the head is inside html. This is called **nesting**, and the indentation shows it.",
      ),
      { type: "figure", figure: "nesting", caption: "Elements nest like boxes inside boxes" },
      check(
        "html-1-2-a",
        "Which element holds what the visitor sees?",
        ["<head>", "<title>", "<body>", "<meta>"],
        2,
        "Everything visible goes inside <body>. The head holds information about the page.",
      ),
      check(
        "html-1-2-b",
        "Where does the text on the browser tab come from?",
        ["<h1>", "<title>", "The file name", "<meta charset>"],
        1,
        "The browser tab and search results show the <title>.",
      ),
    ],
    practice: {
      goal: "Type the whole boilerplate yourself, with the title My first page and a heading in the body.",
      files: { "index.html": "" },
    },
  },
  /* -------------------------------------------------------------- Module 2: text */
  {
    id: "html-2-1",
    title: "Headings make an outline",
    minutes: 8,
    blocks: [
      p(
        "HTML has six heading levels, `h1` to `h6`. They are not about size; they are an **outline** of the page, like the chapters and sections of a book.",
      ),
      html(
        "<h1>Indian street food</h1>\n<h2>North</h2>\n<h3>Chole bhature</h3>\n<h2>South</h2>\n<h3>Masala dosa</h3>",
      ),
      list([
        "Use **one** `h1` per page: the page's main title.",
        "`h2` for sections, `h3` for parts of a section, and so on.",
        "Don't skip levels (an `h4` straight under an `h2`): screen reader users jump between headings to find their way.",
      ]),
      tip(
        "Need bigger or smaller text? That's CSS's job. Pick the heading level for its place in the outline, never for its size.",
      ),
      {
        type: "tryit",
        language: "html",
        code: "<h1>My college</h1>\n<h2>Departments</h2>\n<h3>Computer science</h3>",
        prompt: "Add a second h2 section with an h3 under it.",
      },
      check(
        "html-2-1-a",
        "How many h1 headings should a page have?",
        ["None", "One", "One per section", "As many as you like"],
        1,
        "One h1: the page's main title. Sections use h2.",
      ),
    ],
    practice: {
      goal: "Outline a recipe page: one h1 with the dish, h2 sections for Ingredients and Method.",
      files: { "index.html": page("Recipe", "<!-- Your outline here -->") },
    },
  },
  {
    id: "html-2-2",
    title: "Paragraphs, emphasis and quotes",
    minutes: 9,
    blocks: [
      p(
        "Running text goes in paragraphs, `p`. The browser ignores extra spaces and line breaks in your code: whitespace is squashed to a single space.",
      ),
      html("<p>This    sentence\n   stays on one line.</p>"),
      p("Inside a paragraph, mark words that matter:"),
      list([
        "`<strong>` for importance, shown bold: a warning such as **Do not share your OTP.**",
        '`<em>` for stress, shown italic: the word you\'d say louder, as in "you must submit by Friday".',
        "`<br>` for a line break inside text, such as an address. It has no closing tag.",
        "`<blockquote>` for a quotation from somewhere else.",
      ]),
      html(
        "<p><strong>Note:</strong> the lab closes at <em>5 pm</em> sharp.</p>\n<p>IIT Bombay<br>Powai, Mumbai</p>",
      ),
      warn(
        "Don't use `<br>` to make space between paragraphs. Use separate `p` elements; spacing is CSS's job.",
      ),
      check(
        "html-2-2-a",
        "Which tag marks text as important?",
        ["<b>", "<strong>", "<em>", "<br>"],
        1,
        "<strong> means important. <b> only changes the look, with no meaning.",
      ),
    ],
    practice: {
      goal: "Write two paragraphs about your college. Make one warning strong, stress one word with em, and add the address with a line break.",
      files: { "index.html": page("About my college", "<h1>About my college</h1>") },
    },
  },
  /* ---------------------------------------------------------- Module 3: links and images */
  {
    id: "html-3-1",
    title: "Links",
    minutes: 9,
    blocks: [
      p(
        'Links are what make the web a web. The `a` element (for "anchor") wraps the clickable text, and its `href` attribute says where it goes.',
      ),
      {
        type: "figure",
        figure: "link-anatomy",
        caption: "A link: the tag, the href attribute, the clickable text",
      },
      html('<a href="https://www.isro.gov.in">Visit ISRO</a>'),
      p(
        "**Attributes** add information to an opening tag: a name, `=`, and a value in double quotes.",
      ),
      list([
        "An **absolute** URL has the whole address: `https://example.com/about`.",
        "A **relative** URL points to a file next to yours: `about.html`.",
        '`href="#contact"` jumps to the element with `id="contact"` on the same page.',
        '`target="_blank"` opens a new tab; use it rarely, it surprises people.',
      ]),
      tip(
        'Link text should say where it goes. "Download the syllabus" beats "click here", for everyone and for search engines.',
      ),
      check(
        "html-3-1-a",
        "Which attribute holds a link's address?",
        ["src", "link", "href", "url"],
        2,
        "href, short for hypertext reference.",
      ),
    ],
    practice: {
      goal: "Make a list of three links to sites you use for studying, each with text that says where it goes.",
      files: { "index.html": page("Study links", "<h1>Study links</h1>") },
    },
  },
  {
    id: "html-3-2",
    title: "Images and their alt text",
    minutes: 9,
    blocks: [
      p(
        "`img` puts a picture on the page. It has no closing tag. `src` says which file, and `alt` describes the picture in words.",
      ),
      html(
        '<img src="taj-mahal.jpg" alt="The Taj Mahal at sunrise, seen across the reflecting pool" width="600" height="400">',
      ),
      list([
        "`alt` is read aloud by screen readers and shown if the image fails to load. Describe what matters in the picture.",
        'A purely decorative image gets an empty `alt=""`, so screen readers skip it.',
        "`width` and `height` let the browser keep space for the image while it loads, so the page doesn't jump.",
      ]),
      p("To give an image a caption, wrap both in `figure`, with the caption in `figcaption`:"),
      html(
        '<figure>\n  <img src="chart.png" alt="Bar chart of placements rising from 2022 to 2025">\n  <figcaption>Placements, 2022 to 2025</figcaption>\n</figure>',
      ),
      check(
        "html-3-2-a",
        "What should alt text do?",
        ["Repeat the file name", "Say what the picture shows", 'Say "image"', "Be left out"],
        1,
        "Alt text stands in for the picture, so it describes what the picture shows.",
      ),
    ],
  },
  /* ---------------------------------------------------------- Module 4: lists and tables */
  {
    id: "html-4-1",
    title: "Lists",
    minutes: 8,
    blocks: [
      p(
        "Lists group related items. `ul` is an unordered list (bullets); `ol` is an ordered list (numbers). Each item is an `li`.",
      ),
      html(
        "<ul>\n  <li>Notebook</li>\n  <li>Pen</li>\n</ul>\n<ol>\n  <li>Boil water</li>\n  <li>Add tea leaves</li>\n</ol>",
      ),
      p(
        "Use `ol` when order matters (steps, rankings) and `ul` when it doesn't. A list can sit inside an `li` to make a sub-list:",
      ),
      html(
        "<ul>\n  <li>Semester 1\n    <ul>\n      <li>Maths</li>\n      <li>Physics</li>\n    </ul>\n  </li>\n</ul>",
      ),
      warn(
        "Only `li` elements go directly inside `ul` and `ol`. Put headings and paragraphs outside the list or inside an `li`.",
      ),
      check(
        "html-4-1-a",
        "Steps of a recipe go in…",
        ["<ul>", "<ol>", "<p>", "<table>"],
        1,
        "Steps have an order, so an ordered list.",
      ),
    ],
    practice: {
      goal: "Write the steps to make chai as an ordered list, with a bullet list of ingredients nested in the first step.",
      files: { "index.html": page("Chai", "<h1>Making chai</h1>") },
    },
  },
  {
    id: "html-4-2",
    title: "Tables for data",
    minutes: 11,
    blocks: [
      p(
        "Tables are for data with rows and columns, like a timetable or marks. (Never for laying out a page.)",
      ),
      html(
        '<table>\n  <caption>Monday timetable</caption>\n  <thead>\n    <tr><th scope="col">Time</th><th scope="col">Subject</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>9:00</td><td>Maths</td></tr>\n    <tr><td>10:00</td><td>Physics</td></tr>\n  </tbody>\n</table>',
      ),
      list([
        "`tr` is a row. `td` is a data cell; `th` is a header cell.",
        "`thead` holds the header row; `tbody` holds the data rows.",
        "`caption` names the table for everyone, screen readers included.",
        '`scope="col"` on a `th` says it heads a column (`"row"` for a row).',
      ]),
      check(
        "html-4-2-a",
        "Which element is a header cell?",
        ["<td>", "<th>", "<tr>", "<thead>"],
        1,
        "th: table header cell. td is a data cell, tr a row.",
      ),
    ],
  },
  /* ---------------------------------------------------------------- Module 5: forms */
  {
    id: "html-5-1",
    title: "Forms and labels",
    minutes: 10,
    blocks: [
      p(
        "Forms collect information: a login, a search, feedback. Every field needs a **label** saying what to type, joined to its input by `for` and `id`.",
      ),
      {
        type: "figure",
        figure: "form-flow",
        caption: "A label points at its input with for and id",
      },
      html(
        '<form action="/register" method="post">\n  <label for="name">Full name</label>\n  <input id="name" name="name" type="text" required>\n\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required>\n\n  <button type="submit">Register</button>\n</form>',
      ),
      list([
        "`name` is what the server receives the value as.",
        "`type` changes the field: `email`, `password`, `number`, `date`, `tel` and more. Phones show the right keyboard for each.",
        "`required` stops the form sending until the field is filled.",
        "Clicking a label focuses its field: a bigger target, and screen readers read it out.",
      ]),
      warn("A placeholder is not a label: it disappears as soon as you type."),
      check(
        "html-5-1-a",
        "How is a label joined to its input?",
        [
          "By sitting next to it",
          "label for matches input id",
          "label name matches input name",
          "By wrapping it in a div",
        ],
        1,
        "for on the label and id on the input must match.",
      ),
    ],
    practice: {
      goal: "Build a login form: an email field and a password field, both labelled and required, and a Log in button.",
      files: { "index.html": page("Log in", "<h1>Log in</h1>") },
    },
  },
  {
    id: "html-5-2",
    title: "Choices: radio buttons, checkboxes and dropdowns",
    minutes: 10,
    blocks: [
      p("When the answer is one of a few choices, offer them instead of a text box."),
      html(
        '<fieldset>\n  <legend>Year</legend>\n  <input type="radio" id="y1" name="year" value="1">\n  <label for="y1">First</label>\n  <input type="radio" id="y2" name="year" value="2">\n  <label for="y2">Second</label>\n</fieldset>',
      ),
      list([
        "Radio buttons with the same `name` form a group: one can be chosen.",
        "Checkboxes allow several; each is its own yes or no.",
        "`fieldset` groups related fields, and its `legend` is the group's question.",
        "`select` with `option`s is a dropdown, good for long lists like states.",
        "`textarea` is a text box for several lines.",
      ]),
      html(
        '<label for="state">State</label>\n<select id="state" name="state">\n  <option value="ka">Karnataka</option>\n  <option value="mh">Maharashtra</option>\n</select>\n\n<label for="msg">Message</label>\n<textarea id="msg" name="message" rows="4"></textarea>',
      ),
      check(
        "html-5-2-a",
        "What makes radio buttons one group?",
        ["Being in one div", "The same name", "The same id", "The same value"],
        1,
        "Radios sharing a name are one group, so only one can be on.",
      ),
    ],
  },
];
