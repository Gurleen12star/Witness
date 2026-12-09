import type { Task } from "@witness/shared";
import {
  attr,
  count,
  doctype,
  exists,
  file,
  list,
  onPage,
  order,
  p,
  page,
  text,
} from "../helpers.js";

const starter = (title: string, body = "<!-- Your code here -->") => ({
  "index.html": page(title, body),
});
const blank = { "index.html": "" };

/** HTML, Foundation: three tasks per module, then the questions the tests draw from. */
export const htmlTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 1 */
  {
    id: "html-1-easy",
    moduleId: "html-1",
    difficulty: "easy",
    title: "Hello, world",
    language: "html",
    statement: [
      p(
        "Write a complete HTML page from an empty file. Its tab should say **Hello** and it should show one heading: **Hello, world**.",
      ),
    ],
    examples: [
      { input: "An empty file", output: "A page titled Hello with the heading Hello, world" },
    ],
    starter: blank,
    visibleChecks: [
      doctype(),
      text("title", "The tab says Hello", "Hello"),
      text("h1", "The heading says Hello, world", "Hello, world"),
    ],
    hints: [
      "Every page starts with the same few lines. Which line always comes first?",
      "The title goes in the head; the heading goes in the body.",
      "Doctype first, then html with head and body inside. Title in the head, h1 in the body.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-1-medium",
    moduleId: "html-1",
    difficulty: "medium",
    title: "About me",
    language: "html",
    statement: [
      p(
        "Make an **About me** page. The tab says **About me**. The page has a heading with your name and two paragraphs: one about where you study, one about what you want to build.",
      ),
      p("Set the page's language to English and its character set to UTF-8."),
    ],
    examples: [{ input: "Your details", output: "A heading with a name, then two paragraphs" }],
    starter: blank,
    visibleChecks: [
      doctype(),
      text("title", "The tab says About me", "About me"),
      count("body > p", "Two paragraphs in the body", 2, 2),
      attr("html", "lang", "The page's language is English", "en"),
    ],
    hints: [
      "Start from the boilerplate: the language goes on the html element.",
      "The character set is a meta tag in the head.",
      "One h1 with your name, then two p elements, all inside the body.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-1-hard",
    moduleId: "html-1",
    difficulty: "hard",
    title: "A page that works on phones",
    language: "html",
    statement: [
      p(
        "Write the full boilerplate for a page called **Lab schedule**, ready for phones: the right character set, the viewport meta tag, the language, a title. In the body, one heading **Lab schedule** and a paragraph saying which lab you have next.",
      ),
      p("Everything about the page goes in the head; everything shown goes in the body."),
    ],
    examples: [{ input: "An empty file", output: "A complete page that fits a phone screen" }],
    starter: blank,
    visibleChecks: [
      doctype(),
      attr(
        'meta[name="viewport"]',
        "content",
        "The viewport meta tag fits the page to the screen",
        "width=device-width, initial-scale=1",
      ),
      text("title", "The tab says Lab schedule", "Lab schedule"),
    ],
    hints: [
      "Phones need one special meta tag to show the page at the right size.",
      "Its name is viewport, and its content sets the width to the device's width at scale 1.",
      "Head: meta charset, meta viewport, title. Body: h1, then p.",
    ],
    flowchartRequired: false,
  },
  /* ---------------------------------------------------------------- Module 2 */
  {
    id: "html-2-easy",
    moduleId: "html-2",
    difficulty: "easy",
    title: "A recipe outline",
    language: "html",
    statement: [
      p(
        "Outline a recipe for **Masala chai**: one main heading with the dish's name, then two section headings, **Ingredients** and **Method**, each with a paragraph under it.",
      ),
    ],
    examples: [{ input: "", output: "Masala chai › Ingredients, Method" }],
    starter: starter("Masala chai"),
    visibleChecks: [
      text("h1", "The main heading is Masala chai", "Masala chai"),
      count("h2", "Two section headings", 2, 2),
      order(["h1", "h2"], "The main heading comes before the sections"),
    ],
    hints: [
      "Sections under the main heading are one level down.",
      "The page title is h1, sections are h2.",
      "h1 Masala chai, then h2 Ingredients with a p, then h2 Method with a p.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-2-medium",
    moduleId: "html-2",
    difficulty: "medium",
    title: "Exam notice",
    language: "html",
    statement: [
      p(
        'Write an exam notice: a heading **Mid-semester exams**, a paragraph with the dates, and a paragraph that starts with an important **Note:** in strong, and stresses the word **before** in em ("Reach the hall before 9:30").',
      ),
    ],
    examples: [
      { input: "", output: "A heading, a dates paragraph, and a note with strong and em" },
    ],
    starter: starter("Exam notice"),
    visibleChecks: [
      text("h1", "The heading says Mid-semester exams", "Mid-semester exams"),
      text("p strong", "The note starts with Note: in strong", "Note:"),
      text("p em", "The word before is stressed", "before"),
    ],
    hints: [
      "Importance and stress have their own tags inside a paragraph.",
      "strong for the important Note:, em for the stressed word.",
      "<p><strong>Note:</strong> Reach the hall <em>before</em> 9:30.</p>",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-2-hard",
    moduleId: "html-2",
    difficulty: "hard",
    title: "A tech fest page",
    language: "html",
    statement: [
      p(
        "Build the outline of a college tech fest page. One h1 with the fest's name. Three h2 sections: **Events**, **Schedule**, **Contact**. Under Events, two h3 event names, each with a paragraph. Under Contact, the address on two lines inside one paragraph. Quote last year's winner in a blockquote.",
      ),
      p("Keep the outline in order: no skipped heading levels."),
    ],
    examples: [{ input: "", output: "h1 › h2 Events › h3 × 2, h2 Schedule, h2 Contact" }],
    starter: starter("Tech fest"),
    visibleChecks: [
      count("h1", "Exactly one main heading", 1, 1),
      count("h2", "Three sections", 3, 3),
      count("h3", "Two events", 2, 2),
      exists("blockquote", "A quote from last year's winner"),
    ],
    hints: [
      "Think of it as a book: title, chapters, then parts of a chapter.",
      "Events are parts of the Events section, so one level below h2.",
      "A line break inside the address paragraph is <br>; the quote is a blockquote.",
    ],
    flowchartRequired: false,
  },
  /* ---------------------------------------------------------------- Module 3 */
  {
    id: "html-3-easy",
    moduleId: "html-3",
    difficulty: "easy",
    title: "Link to a site",
    language: "html",
    statement: [
      p("Add a link with the text **Read the NPTEL courses** that goes to `https://nptel.ac.in`."),
    ],
    examples: [{ input: "", output: "A link: Read the NPTEL courses" }],
    starter: starter("Links"),
    visibleChecks: [
      attr("a", "href", "The link goes to https://nptel.ac.in", "https://nptel.ac.in"),
      text("a", "The link says Read the NPTEL courses", "Read the NPTEL courses"),
    ],
    hints: [
      "Links use the anchor element.",
      "The address goes in the href attribute.",
      '<a href="…">text</a>',
    ],
    flowchartRequired: false,
  },
  {
    id: "html-3-medium",
    moduleId: "html-3",
    difficulty: "medium",
    title: "A picture with a caption",
    language: "html",
    statement: [
      p(
        "Show the image `campus.jpg` with alt text that describes it, inside a figure with the caption **Our campus in the monsoon**. Give it a width of 600 and a height of 400.",
      ),
    ],
    examples: [{ input: "", output: "An image and its caption, grouped" }],
    starter: starter("Campus"),
    visibleChecks: [
      attr("figure img", "src", "The image is campus.jpg", "campus.jpg"),
      attr("figure img", "alt", "The image has alt text"),
      text("figcaption", "The caption is right", "Our campus in the monsoon"),
    ],
    hints: [
      "An image and its caption go together in one element made for that.",
      "figure holds the img and a figcaption.",
      "img needs src, alt, width and height.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-3-hard",
    moduleId: "html-3",
    difficulty: "hard",
    title: "A navigation bar",
    language: "html",
    statement: [
      p(
        'Build a site\'s navigation: a `nav` with a list of three links, **Home** (`index.html`), **Courses** (`courses.html`) and **Contact** (`#contact`). Below it, a section with `id="contact"` holding a heading **Contact us**, so the Contact link jumps there.',
      ),
    ],
    examples: [
      {
        input: "",
        output: "Home · Courses · Contact, and a contact section the last link jumps to",
      },
    ],
    starter: starter("Navigation"),
    visibleChecks: [
      count("nav li a", "Three links in a list inside nav", 3, 3),
      attr('nav a[href="#contact"]', "href", "One link jumps to #contact", "#contact"),
      exists("#contact h2", "The contact section has a heading"),
    ],
    hints: [
      "Navigation is a list of links inside a nav element.",
      "A link to #contact jumps to the element whose id is contact.",
      'nav > ul > li > a, three times; then <section id="contact"> with an h2.',
    ],
    flowchartRequired: false,
  },
  {
    id: "html-3-project",
    moduleId: "html-3",
    difficulty: "hard",
    title: "Your first project: two linked pages",
    language: "html",
    statement: [
      p(
        "Real websites are folders of files. Build one: **you make every file yourself**. The editor starts empty; press **New file** and type a path, folders and all.",
      ),
      list([
        "`index.html`: a complete page with the heading **My portfolio** and a link to `pages/projects.html`.",
        "`pages/projects.html`: a complete page with the heading **Projects**, a list of at least two projects, and a link back to `../index.html`.",
      ]),
      p(
        'Then click the links in the preview: each one opens your other page. `../` means "go up one folder".',
      ),
    ],
    examples: [
      { input: "An empty project", output: "Two pages in two folders that link to each other" },
    ],
    starter: {},
    visibleChecks: [
      file("index.html", "There's a home page, index.html"),
      file("pages/projects.html", "There's pages/projects.html"),
      text("h1", "Home's heading says My portfolio", "My portfolio"),
      attr('a[href="pages/projects.html"]', "href", "Home links to the projects page"),
    ],
    hints: [
      "Make index.html first, with the usual boilerplate. Then make pages/projects.html: typing the folder in the path makes the folder.",
      "A link's href is the path from the page you're on. From index.html, the projects page is in the pages folder.",
      "From pages/projects.html, home is one folder up: that's what ../ means.",
    ],
    flowchartRequired: false,
    project: { files: ["index.html", "pages/projects.html"] },
  },

  /* ---------------------------------------------------------------- Module 4 */
  {
    id: "html-4-easy",
    moduleId: "html-4",
    difficulty: "easy",
    title: "Shopping list",
    language: "html",
    statement: [
      p(
        "Make a bulleted list of four things to buy for the hostel: soap, bucket, notebook and torch.",
      ),
    ],
    examples: [{ input: "", output: "• soap • bucket • notebook • torch" }],
    starter: starter("Shopping"),
    visibleChecks: [count("ul > li", "Four items in a bulleted list", 4, 4)],
    hints: [
      "Order doesn't matter here, so which kind of list?",
      "An unordered list, ul.",
      "One li per item inside the ul.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-4-medium",
    moduleId: "html-4",
    difficulty: "medium",
    title: "Steps with details",
    language: "html",
    statement: [
      p(
        "Write the steps to install VS Code as a numbered list of three steps. The second step (**Run the installer**) has a nested bulleted list of two options to tick.",
      ),
    ],
    examples: [
      { input: "", output: "1. Download 2. Run the installer (• option • option) 3. Open it" },
    ],
    starter: starter("Install VS Code"),
    visibleChecks: [
      count("ol > li", "Three numbered steps", 3, 3),
      count("ol > li:nth-child(2) > ul > li", "Two options nested in the second step", 2, 2),
    ],
    hints: [
      "Steps have an order; the options don't.",
      "The nested list goes inside the second li, after its text.",
      "<li>Run the installer <ul><li>…</li><li>…</li></ul></li>",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-4-hard",
    moduleId: "html-4",
    difficulty: "hard",
    title: "A timetable",
    language: "html",
    statement: [
      p(
        "Make a table for Monday's timetable with a caption **Monday**, a header row with **Time** and **Subject** (as column headers), and three rows of classes. Use thead and tbody.",
      ),
    ],
    examples: [{ input: "", output: "Monday: Time | Subject, three rows" }],
    starter: starter("Timetable"),
    visibleChecks: [
      text("table caption", "The caption says Monday", "Monday"),
      count("thead th", "Two column headers", 2, 2),
      count("tbody tr", "Three rows of classes", 3, 3),
      attr("thead th", "scope", "Headers say they head a column", "col"),
    ],
    hints: [
      "A table has a caption, a head part and a body part.",
      'Header cells are th with scope="col"; data cells are td.',
      "caption, thead > tr > th × 2, tbody > tr × 3 with two td each.",
    ],
    flowchartRequired: false,
  },
  /* ---------------------------------------------------------------- Module 5 */
  {
    id: "html-5-easy",
    moduleId: "html-5",
    difficulty: "easy",
    title: "A search box",
    language: "html",
    statement: [
      p(
        "Make a form with one search field labelled **Search courses** (its id is `q`, its type `search`) and a button **Search**.",
      ),
    ],
    examples: [{ input: "", output: "Search courses [        ] [Search]" }],
    starter: starter("Search"),
    visibleChecks: [
      exists("form", "There is a form"),
      attr('label[for="q"]', "for", "The label points at the field", "q"),
      attr("input#q", "type", "The field is a search field", "search"),
      exists("form button", "There is a button"),
    ],
    hints: [
      "Every field needs a label joined to it.",
      "The label's for matches the input's id.",
      '<label for="q">…</label><input id="q" type="search" name="q">',
    ],
    flowchartRequired: false,
  },
  {
    id: "html-5-medium",
    moduleId: "html-5",
    difficulty: "medium",
    title: "Sign-up form",
    language: "html",
    statement: [
      p(
        "Build a sign-up form: an email field, a password field, both labelled and required, and a **Create account** button.",
      ),
    ],
    examples: [{ input: "", output: "Email [   ] Password [   ] [Create account]" }],
    starter: starter("Sign up"),
    visibleChecks: [
      {
        kind: "attr",
        selector: 'input[type="email"]',
        name: "required",
        present: true,
        label: "The email is required",
      },
      {
        kind: "attr",
        selector: 'input[type="password"]',
        name: "required",
        present: true,
        label: "The password is required",
      },
      text("form button", "The button says Create account", "Create account"),
    ],
    hints: [
      "Each field has its own type, so phones show the right keyboard.",
      "required is an attribute with no value.",
      "Two label + input pairs, then a submit button.",
    ],
    flowchartRequired: false,
  },
  {
    id: "html-5-hard",
    moduleId: "html-5",
    difficulty: "hard",
    title: "Feedback form",
    language: "html",
    statement: [
      p(
        "Build a course feedback form: a dropdown to pick the course (three options), a radio group asking **How was it?** with three choices in a fieldset with a legend, and a multi-line comments box. Every field labelled. A **Send feedback** button.",
      ),
    ],
    examples: [
      {
        input: "",
        output: "Course [▼] · How was it? ( ) ( ) ( ) · Comments [   ] · [Send feedback]",
      },
    ],
    starter: starter("Feedback"),
    visibleChecks: [
      count("select option", "Three courses to choose from", 3, 3),
      count('fieldset input[type="radio"]', "Three choices", 3, 3),
      exists("fieldset legend", "The choices have a question"),
      exists("textarea", "There is a comments box"),
    ],
    hints: [
      "Choices from a list, one of a few, and free text each have their own element.",
      "Radios that share a name are one group; group them in a fieldset with a legend.",
      "select with options, fieldset with legend and radios, textarea, button.",
    ],
    flowchartRequired: false,
  },
  /* ------------------------------------------------- Foundation test and final test pool */
  {
    id: "html-ft-1",
    moduleId: "html-test",
    difficulty: "medium",
    title: "Club page",
    language: "html",
    statement: [
      p(
        "Write a complete page for a coding club: title **Code Club**, a heading, a paragraph, a list of three meeting days, and a link to `join.html` saying **Join the club**.",
      ),
    ],
    examples: [{ input: "", output: "A complete page with a heading, paragraph, list and link" }],
    starter: blank,
    visibleChecks: [
      doctype(),
      text("title", "The tab says Code Club", "Code Club"),
      count("ul li, ol li", "Three meeting days", 3, 3),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "html-ft-2",
    moduleId: "html-test",
    difficulty: "medium",
    title: "Contact form",
    language: "html",
    statement: [
      p(
        "Write a contact form with labelled, required fields for name and email, a message box, and a **Send** button.",
      ),
    ],
    examples: [{ input: "", output: "Name, Email, Message, Send" }],
    starter: starter("Contact"),
    visibleChecks: [
      count("form label", "Every field has a label", 3),
      exists("textarea", "There is a message box"),
      text("form button", "The button says Send", "Send"),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "html-ft-3",
    moduleId: "html-test",
    difficulty: "medium",
    title: "Results table",
    language: "html",
    statement: [
      p(
        "Make a table of three students' marks with a caption **Results**, column headers **Name** and **Marks**, and three rows.",
      ),
    ],
    examples: [{ input: "", output: "Results: Name | Marks × 3" }],
    starter: starter("Results"),
    visibleChecks: [
      text("caption", "The caption says Results", "Results"),
      count("tbody tr", "Three students", 3, 3),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "html-ft-4",
    moduleId: "html-test",
    difficulty: "medium",
    title: "Gallery",
    language: "html",
    statement: [
      p(
        "Show two images, `a.jpg` and `b.jpg`, each in a figure with alt text and a caption, under a heading **Gallery**.",
      ),
    ],
    examples: [{ input: "", output: "Gallery: two captioned pictures" }],
    starter: starter("Gallery"),
    visibleChecks: [
      count("figure img[alt]", "Two images with alt text", 2, 2),
      count("figcaption", "Two captions", 2, 2),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "html-final-1",
    moduleId: "html-test",
    difficulty: "hard",
    title: "A college department page",
    language: "html",
    statement: [
      p(
        "Build a complete page for a college department from scratch, using everything from the course: a phone-ready head, a navigation bar, an outline of headings, a paragraph with something important marked, a figure with a captioned image, a list of courses, a table of faculty, and an enquiry form with labelled fields.",
      ),
    ],
    examples: [{ input: "An empty file", output: "A complete, well-structured department page" }],
    starter: blank,
    visibleChecks: [
      doctype(),
      exists('meta[name="viewport"]', "Ready for phones"),
      exists("nav a", "A navigation bar"),
      exists("figure figcaption", "A captioned figure"),
      exists("table th", "A table with headers"),
      exists("form label", "A form with labels"),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "html-project-1",
    moduleId: "html-test",
    difficulty: "hard",
    title: "A two-page club site",
    language: "html",
    statement: [
      p(
        "Build a small website for a coding club, as a real project: **you make every folder and file yourself**. The editor starts empty; use **New file** and type a path with its folders, like `pages/about.html`.",
      ),
      list([
        "`index.html`: the home page, with a heading and a link to the about page.",
        "`pages/about.html`: an about page, with a heading **About the club** and a link back home.",
        "`css/site.css`: one stylesheet that both pages link, giving the body the font **Arial** (with a sans-serif fallback).",
      ]),
      p(
        "Links between files go from the page's own folder: from `pages/about.html`, home is `../index.html` and the stylesheet is `../css/site.css`.",
      ),
    ],
    examples: [
      {
        input: "An empty project",
        output: "index.html, pages/about.html and css/site.css, linked together",
      },
    ],
    starter: {},
    visibleChecks: [
      file("index.html", "There's a home page, index.html"),
      file("pages/about.html", "There's an about page in a pages folder"),
      file("css/site.css", "There's a stylesheet in a css folder"),
      attr('a[href="pages/about.html"]', "href", "Home links to the about page"),
      onPage(
        "pages/about.html",
        text("h1", "The about page's heading says About the club", "About the club"),
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
    project: { files: ["index.html", "pages/about.html", "css/site.css"] },
  },
];
