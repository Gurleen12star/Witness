import type { TaskPrivate } from "@witness/shared";
import {
  attr,
  contains,
  count,
  doctype,
  exists,
  onPage,
  order,
  page,
  style,
  text,
} from "../helpers.js";

const only = (html: string) => ({ "index.html": html });

/** Server-only: what the HTML tasks check out of sight, and their reference answers. */
export const htmlTasksPrivate: Record<string, TaskPrivate> = {
  "html-1-easy": {
    hiddenChecks: [
      exists("head > title", "The title is in the head"),
      exists("body > h1", "The heading is in the body"),
      count("h1", "One main heading", 1, 1),
    ],
    solution: only(page("Hello", "<h1>Hello, world</h1>")),
    commonMistakes: [
      "Putting the h1 inside the head",
      "Forgetting the doctype",
      "Writing the title text in the body",
    ],
  },
  "html-1-medium": {
    hiddenChecks: [
      exists('meta[charset="utf-8"], meta[charset="UTF-8"]', "The character set is UTF-8"),
      count("h1", "One heading with the name", 1, 1),
      order(["h1", "p"], "The heading comes before the paragraphs"),
    ],
    solution: only(
      page(
        "About me",
        "<h1>Priya Sharma</h1>\n<p>I study computer science at a college in Pune.</p>\n<p>I want to build an app that helps farmers sell directly.</p>",
      ),
    ),
    commonMistakes: ["Setting lang on the body instead of html", "Spelling charset as char-set"],
  },
  "html-1-hard": {
    hiddenChecks: [
      exists("meta[charset]", "The character set is declared"),
      attr("html", "lang", "The language is set"),
      text("h1", "The heading says Lab schedule", "Lab schedule"),
      exists("body > p", "A paragraph about the next lab"),
      exists("head > meta[name='viewport']", "The viewport tag is in the head"),
    ],
    solution: only(
      page(
        "Lab schedule",
        "<h1>Lab schedule</h1>\n<p>Next: Data structures lab on Thursday at 2 pm.</p>",
      ),
    ),
    commonMistakes: ["initial-scale written as initial scale", "Viewport tag placed in the body"],
  },
  "html-2-easy": {
    hiddenChecks: [
      count("h1", "One main heading", 1, 1),
      count("p", "A paragraph under each section", 2),
      contains("h2", "The first section is Ingredients", "Ingredients"),
    ],
    solution: only(
      page(
        "Masala chai",
        "<h1>Masala chai</h1>\n<h2>Ingredients</h2>\n<p>Water, milk, tea leaves, ginger, cardamom and sugar.</p>\n<h2>Method</h2>\n<p>Boil the water with ginger and cardamom, add tea and milk, then sugar.</p>",
      ),
    ),
    commonMistakes: ["Using h1 for every heading", "Skipping straight to h3"],
  },
  "html-2-medium": {
    hiddenChecks: [count("p", "Two paragraphs", 2), count("h1", "One heading", 1, 1)],
    solution: only(
      page(
        "Exam notice",
        "<h1>Mid-semester exams</h1>\n<p>Exams run from 14 to 21 October.</p>\n<p><strong>Note:</strong> Reach the hall <em>before</em> 9:30.</p>",
      ),
    ),
    commonMistakes: [
      "Using b and i instead of strong and em",
      "Putting strong around the whole paragraph",
    ],
  },
  "html-2-hard": {
    hiddenChecks: [
      order(["h1", "h2", "h3"], "Headings go down one level at a time"),
      exists("p br", "The address uses a line break"),
      count("h4, h5, h6", "No skipped levels", 0, 0),
    ],
    solution: only(
      page(
        "Tech fest",
        "<h1>Techvista 2026</h1>\n<h2>Events</h2>\n<h3>Code sprint</h3>\n<p>Solve five problems in two hours.</p>\n<h3>Robo race</h3>\n<p>Race your robot through the maze.</p>\n<h2>Schedule</h2>\n<p>12 and 13 February, 9 am to 6 pm.</p>\n<h2>Contact</h2>\n<p>Main building, Room 204<br>Pune 411001</p>\n<blockquote>The best two days of my year. (Last year's winner)</blockquote>",
      ),
    ),
    commonMistakes: [
      "An h3 for Schedule because it looks smaller",
      "Two separate paragraphs for the address",
    ],
  },
  "html-3-easy": {
    hiddenChecks: [count("a", "One link", 1, 1)],
    solution: only(page("Links", '<a href="https://nptel.ac.in">Read the NPTEL courses</a>')),
    commonMistakes: ["Using src instead of href", "Leaving out https://"],
  },
  "html-3-medium": {
    hiddenChecks: [
      attr("figure img", "width", "The width is 600", "600"),
      attr("figure img", "height", "The height is 400", "400"),
      order(["figure img", "figcaption"], "The caption comes after the image"),
    ],
    solution: only(
      page(
        "Campus",
        '<figure>\n  <img src="campus.jpg" alt="The main building with rain clouds overhead and a green lawn" width="600" height="400">\n  <figcaption>Our campus in the monsoon</figcaption>\n</figure>',
      ),
    ),
    commonMistakes: ['alt text that says "image"', "The caption outside the figure"],
  },
  "html-3-hard": {
    hiddenChecks: [
      exists("nav ul", "The links are a list"),
      attr('nav a[href="index.html"]', "href", "Home goes to index.html", "index.html"),
      attr('nav a[href="courses.html"]', "href", "Courses goes to courses.html", "courses.html"),
      text("#contact h2", "The section's heading is Contact us", "Contact us"),
    ],
    solution: only(
      page(
        "Navigation",
        '<nav>\n  <ul>\n    <li><a href="index.html">Home</a></li>\n    <li><a href="courses.html">Courses</a></li>\n    <li><a href="#contact">Contact</a></li>\n  </ul>\n</nav>\n<section id="contact">\n  <h2>Contact us</h2>\n  <p>Write to us at the office.</p>\n</section>',
      ),
    ),
    commonMistakes: [
      'href="contact" without the #',
      "The id on the h2 instead of the section (works, but the task asks for the section)",
    ],
  },
  "html-4-easy": {
    hiddenChecks: [
      count("ol", "Not a numbered list", 0, 0),
      contains("ul", "Torch is on the list", "torch"),
    ],
    solution: only(
      page(
        "Shopping",
        "<ul>\n  <li>Soap</li>\n  <li>Bucket</li>\n  <li>Notebook</li>\n  <li>Torch</li>\n</ul>",
      ),
    ),
    commonMistakes: ["Using ol", "Putting text directly in ul without li"],
  },
  "html-4-medium": {
    hiddenChecks: [
      count("ol > li > ul", "Only one nested list", 1, 1),
      contains("ol > li:nth-child(2)", "The second step is Run the installer", "Run the installer"),
    ],
    solution: only(
      page(
        "Install VS Code",
        "<ol>\n  <li>Download the installer</li>\n  <li>Run the installer\n    <ul>\n      <li>Add to PATH</li>\n      <li>Create a desktop icon</li>\n    </ul>\n  </li>\n  <li>Open VS Code</li>\n</ol>",
      ),
    ),
    commonMistakes: [
      "Closing the li before the nested list",
      "Putting the nested ul between two li elements",
    ],
  },
  "html-4-hard": {
    hiddenChecks: [
      count("tbody td", "Six data cells", 6, 6),
      text("thead th", "The first column is Time", "Time"),
      order(["caption", "thead", "tbody"], "Caption, then head, then body"),
    ],
    solution: only(
      page(
        "Timetable",
        '<table>\n  <caption>Monday</caption>\n  <thead>\n    <tr><th scope="col">Time</th><th scope="col">Subject</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>9:00</td><td>Maths</td></tr>\n    <tr><td>10:00</td><td>Physics</td></tr>\n    <tr><td>11:00</td><td>Chemistry</td></tr>\n  </tbody>\n</table>',
      ),
    ),
    commonMistakes: ["td in the header row", "Forgetting scope", "The caption outside the table"],
  },
  "html-5-easy": {
    hiddenChecks: [
      attr("input#q", "name", "The field has a name for the server"),
      text('label[for="q"]', "The label says Search courses", "Search courses"),
    ],
    solution: only(
      page(
        "Search",
        '<form action="/search">\n  <label for="q">Search courses</label>\n  <input id="q" name="q" type="search">\n  <button type="submit">Search</button>\n</form>',
      ),
    ),
    commonMistakes: ["A placeholder instead of a label", "for and id that don't match"],
  },
  "html-5-medium": {
    hiddenChecks: [
      count("form label", "Both fields are labelled", 2),
      attr('input[type="email"]', "id", "The email field has an id for its label"),
      attr('input[type="password"]', "id", "The password field has an id for its label"),
    ],
    solution: only(
      page(
        "Sign up",
        '<form action="/signup" method="post">\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required>\n  <label for="password">Password</label>\n  <input id="password" name="password" type="password" required>\n  <button type="submit">Create account</button>\n</form>',
      ),
    ),
    commonMistakes: ['type="text" for the password', "Labels without for"],
  },
  "html-5-hard": {
    hiddenChecks: [
      exists('label[for] + select, label[for="course"]', "The dropdown is labelled"),
      count('fieldset input[type="radio"][name]', "The choices share a name", 3, 3),
      exists('label[for] ~ textarea, label[for="comments"]', "The comments box is labelled"),
      text("form button", "The button says Send feedback", "Send feedback"),
    ],
    solution: only(
      page(
        "Feedback",
        '<form action="/feedback" method="post">\n  <label for="course">Course</label>\n  <select id="course" name="course">\n    <option value="ds">Data structures</option>\n    <option value="os">Operating systems</option>\n    <option value="dbms">Databases</option>\n  </select>\n  <fieldset>\n    <legend>How was it?</legend>\n    <input type="radio" id="good" name="rating" value="good"><label for="good">Good</label>\n    <input type="radio" id="okay" name="rating" value="okay"><label for="okay">Okay</label>\n    <input type="radio" id="poor" name="rating" value="poor"><label for="poor">Poor</label>\n  </fieldset>\n  <label for="comments">Comments</label>\n  <textarea id="comments" name="comments" rows="4"></textarea>\n  <button type="submit">Send feedback</button>\n</form>',
      ),
    ),
    commonMistakes: [
      "Radios with different names, so all can be chosen",
      "A one-line input instead of textarea",
    ],
  },
  "html-ft-1": {
    hiddenChecks: [
      attr('a[href="join.html"]', "href", "The link goes to join.html", "join.html"),
      text('a[href="join.html"]', "The link says Join the club", "Join the club"),
      exists("h1", "A heading"),
      exists("p", "A paragraph"),
    ],
    solution: only(
      page(
        "Code Club",
        '<h1>Code Club</h1>\n<p>We meet to build small projects together.</p>\n<ul>\n  <li>Monday</li>\n  <li>Wednesday</li>\n  <li>Friday</li>\n</ul>\n<a href="join.html">Join the club</a>',
      ),
    ),
    commonMistakes: [],
  },
  "html-ft-2": {
    hiddenChecks: [
      count("input[required]", "Name and email are required", 2),
      exists('input[type="email"]', "The email field is an email field"),
    ],
    solution: only(
      page(
        "Contact",
        '<form>\n  <label for="n">Name</label>\n  <input id="n" name="name" required>\n  <label for="e">Email</label>\n  <input id="e" name="email" type="email" required>\n  <label for="m">Message</label>\n  <textarea id="m" name="message"></textarea>\n  <button type="submit">Send</button>\n</form>',
      ),
    ),
    commonMistakes: [],
  },
  "html-ft-3": {
    hiddenChecks: [
      count("thead th", "Two column headers", 2, 2),
      count("tbody td", "Six cells of data", 6, 6),
    ],
    solution: only(
      page(
        "Results",
        '<table>\n  <caption>Results</caption>\n  <thead><tr><th scope="col">Name</th><th scope="col">Marks</th></tr></thead>\n  <tbody>\n    <tr><td>Asha</td><td>88</td></tr>\n    <tr><td>Ravi</td><td>76</td></tr>\n    <tr><td>Meera</td><td>91</td></tr>\n  </tbody>\n</table>',
      ),
    ),
    commonMistakes: [],
  },
  "html-ft-4": {
    hiddenChecks: [
      text("h1, h2", "The heading says Gallery", "Gallery"),
      attr('img[src="a.jpg"]', "alt", "The first image has alt text"),
      attr('img[src="b.jpg"]', "alt", "The second image has alt text"),
    ],
    solution: only(
      page(
        "Gallery",
        '<h1>Gallery</h1>\n<figure><img src="a.jpg" alt="Students at the hackathon"><figcaption>Hackathon</figcaption></figure>\n<figure><img src="b.jpg" alt="The library reading room"><figcaption>Library</figcaption></figure>',
      ),
    ),
    commonMistakes: [],
  },
  "html-final-1": {
    hiddenChecks: [
      attr("html", "lang", "The language is set"),
      count("h1", "One main heading", 1, 1),
      exists("strong", "Something important is marked"),
      exists("ul li, ol li", "A list of courses"),
      exists("img[alt]", "The image has alt text"),
      exists("form button", "The form has a button"),
    ],
    solution: only(
      page(
        "Computer science department",
        '<nav><ul><li><a href="#courses">Courses</a></li><li><a href="#faculty">Faculty</a></li><li><a href="#enquire">Enquire</a></li></ul></nav>\n<h1>Department of Computer Science</h1>\n<p>Admissions close on 30 June. <strong>Apply early.</strong></p>\n<figure><img src="lab.jpg" alt="Students working in the computer lab"><figcaption>Our main lab</figcaption></figure>\n<h2 id="courses">Courses</h2>\n<ul><li>B.Tech CSE</li><li>M.Tech AI</li></ul>\n<h2 id="faculty">Faculty</h2>\n<table><caption>Faculty</caption><thead><tr><th scope="col">Name</th><th scope="col">Subject</th></tr></thead><tbody><tr><td>Dr. Rao</td><td>Algorithms</td></tr></tbody></table>\n<h2 id="enquire">Enquire</h2>\n<form><label for="em">Email</label><input id="em" type="email" name="email" required><button type="submit">Send</button></form>',
      ),
    ),
    commonMistakes: [],
  },
  "html-project-1": {
    hiddenChecks: [
      onPage(
        "pages/about.html",
        attr('a[href="../index.html"]', "href", "The about page links home"),
      ),
      style("body", "font-family", "Home uses the stylesheet", "arial,sans-serif"),
      onPage(
        "pages/about.html",
        style("body", "font-family", "The about page uses it too", "arial,sans-serif"),
      ),
    ],
    solution: {
      "index.html": page(
        "Code Club",
        '<h1>Code Club</h1>\n<p>We build small projects every week.</p>\n<a href="pages/about.html">About the club</a>',
        '<link rel="stylesheet" href="css/site.css" />',
      ),
      "pages/about.html": page(
        "About",
        '<h1>About the club</h1>\n<p>Started by second-year students in 2025.</p>\n<a href="../index.html">Home</a>',
        '<link rel="stylesheet" href="../css/site.css" />',
      ),
      "css/site.css": "body {\n  font-family: Arial, sans-serif;\n}\n",
    },
    commonMistakes: [
      "Linking ../css/site.css from index.html, which is already at the top",
      "Making about.html at the top instead of in a pages folder",
    ],
  },
  "html-3-project": {
    hiddenChecks: [
      doctype(),
      onPage("pages/projects.html", doctype()),
      onPage(
        "pages/projects.html",
        text("h1", "The projects page's heading says Projects", "Projects"),
      ),
      onPage("pages/projects.html", count("li", "At least two projects", 2)),
      onPage("pages/projects.html", attr('a[href="../index.html"]', "href", "It links back home")),
    ],
    solution: {
      "index.html": page(
        "My portfolio",
        '<h1>My portfolio</h1>\n<p>I build small web apps.</p>\n<a href="pages/projects.html">My projects</a>',
      ),
      "pages/projects.html": page(
        "Projects",
        '<h1>Projects</h1>\n<ul>\n  <li>A timetable app</li>\n  <li>A marks calculator</li>\n</ul>\n<a href="../index.html">Home</a>',
      ),
    },
    commonMistakes: [
      "Linking to projects.html from index.html, without the pages folder",
      "Linking to index.html from inside pages, without ../",
    ],
  },
};
