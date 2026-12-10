import type { TaskPrivate } from "@witness/shared";
import { attr, count, exists, page, text } from "../helpers.js";
import { pageSecret, practiceId, type PageSecret } from "./build.js";
import { present } from "./html.js";

const only = (title: string, body: string) => ({ "index.html": page(title, body) });

const secrets: Record<string, PageSecret> = {
  "about-me": {
    hidden: [
      text("p:first-of-type", "The first paragraph is exact", "I study computer science."),
      text(
        "p:last-of-type",
        "The second paragraph is exact",
        "I am learning to code with Witness.",
      ),
      count("h1", "Only one main heading", 1, 1),
    ],
    solution: only(
      "About me",
      "<h1>About me</h1>\n<p>I study computer science.</p>\n<p>I am learning to code with Witness.</p>",
    ),
    mistakes: ["Putting both sentences in one paragraph"],
  },
  "link-out": {
    hidden: [
      attr("a", "rel", 'It has rel="noopener"', "noopener"),
      count("a", "Only one link", 1, 1),
    ],
    solution: only(
      "Links",
      '<a href="https://developer.mozilla.org" target="_blank" rel="noopener">Read the docs</a>',
    ),
    mistakes: ['Writing target="blank" without the underscore'],
  },
  "image-alt": {
    hidden: [
      attr("figure img", "width", "It is 400 wide", "400"),
      count("img", "Only one image", 1, 1),
    ],
    solution: only(
      "Campus",
      '<figure>\n  <img src="campus.jpg" alt="Our college\'s main building" width="400">\n  <figcaption>The main building, 2026</figcaption>\n</figure>',
    ),
    mistakes: ["Leaving alt out", "Putting the caption outside the figure"],
  },
  "shopping-list": {
    hidden: [
      text("ul > li:nth-child(1)", "The first item is Bucket", "Bucket"),
      text("ul > li:nth-child(2)", "The second item is Extension cord", "Extension cord"),
      text("ul > li:nth-child(3)", "The third item is Notebooks", "Notebooks"),
    ],
    solution: only(
      "Shopping",
      "<h2>Hostel shopping</h2>\n<ul>\n  <li>Bucket</li>\n  <li>Extension cord</li>\n  <li>Notebooks</li>\n</ul>",
    ),
    mistakes: ["Using ol, which numbers the items"],
  },
  "recipe-steps": {
    hidden: [
      text("ol > li:nth-child(2)", "Step two is Add tea leaves", "Add tea leaves"),
      text("ol > li:nth-child(3)", "Step three is Add milk and sugar", "Add milk and sugar"),
      text("ol > li:nth-child(4)", "Step four is Strain and serve", "Strain and serve"),
    ],
    solution: only(
      "Chai",
      "<ol>\n  <li>Boil water</li>\n  <li>Add tea leaves</li>\n  <li>Add milk and sugar</li>\n  <li>Strain and serve</li>\n</ol>",
    ),
    mistakes: ["Typing 1. 2. 3. into the items as well"],
  },
  timetable: {
    hidden: [
      text("thead th:nth-child(2)", "The second heading is Subject", "Subject"),
      count("tbody td", "Six class cells", 6, 6),
      text("tbody tr:nth-child(2) td:nth-child(2)", "Tuesday's subject is Networks", "Networks"),
    ],
    solution: only(
      "Timetable",
      "<table>\n  <thead>\n    <tr><th>Day</th><th>Subject</th><th>Time</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Monday</td><td>DBMS</td><td>10:00</td></tr>\n    <tr><td>Tuesday</td><td>Networks</td><td>11:30</td></tr>\n  </tbody>\n</table>",
    ),
    mistakes: ["Using td for the header cells"],
  },
  "login-form": {
    hidden: [
      attr("label[for=email]", "for", "The email label points at the box", "email"),
      attr("label[for=password]", "for", "The password label points at the box", "password"),
      present("input#email", "required", "Email is required"),
      present("input#password", "required", "Password is required"),
    ],
    solution: only(
      "Log in",
      '<form>\n  <label for="email">Email</label>\n  <input type="email" id="email" required>\n  <label for="password">Password</label>\n  <input type="password" id="password" required>\n  <button type="submit">Log in</button>\n</form>',
    ),
    mistakes: [
      "A label with no for, so clicking it doesn't focus the box",
      'type="text" for the password',
    ],
  },
  landmarks: {
    hidden: [
      count("nav a", "The nav has two links", 2, 2),
      exists("main article h2", "The article has a heading"),
      count("header", "One header", 1, 1),
    ],
    solution: only(
      "Campus News",
      '<header>\n  <h1>Campus News</h1>\n</header>\n<nav>\n  <a href="index.html">Home</a>\n  <a href="events.html">Events</a>\n</nav>\n<main>\n  <article>\n    <h2>Fest dates announced</h2>\n    <p>The tech fest runs from 12 to 14 March.</p>\n  </article>\n</main>\n<footer>\n  <p>Written by students.</p>\n</footer>',
    ),
    mistakes: ["Putting the footer inside main"],
  },
  "branch-select": {
    hidden: [
      attr("select#branch option:nth-child(1)", "value", "CSE's value is cse", "cse"),
      attr("select#branch option:nth-child(3)", "value", "ME's value is me", "me"),
      text("label", "The label says Branch", "Branch"),
    ],
    solution: only(
      "Branch",
      '<label for="branch">Branch</label>\n<select id="branch">\n  <option value="cse">CSE</option>\n  <option value="ece">ECE</option>\n  <option value="me">ME</option>\n</select>',
    ),
    mistakes: ["Leaving out value, so the text is sent instead"],
  },
  glossary: {
    hidden: [
      text("dl > dt:nth-of-type(1)", "The first term is HTML", "HTML"),
      text("dl > dt:nth-of-type(3)", "The third term is JavaScript", "JavaScript"),
    ],
    solution: only(
      "Glossary",
      "<dl>\n  <dt>HTML</dt>\n  <dd>The structure of a web page.</dd>\n  <dt>CSS</dt>\n  <dd>How a web page looks.</dd>\n  <dt>JavaScript</dt>\n  <dd>What a web page does.</dd>\n</dl>",
    ),
    mistakes: ["Using a ul with bold text instead of dt and dd"],
  },
  "meal-choice": {
    hidden: [
      attr("input[type=radio]:first-of-type", "value", "Veg's value is veg", "veg"),
      count("fieldset label", "Each radio has a label", 2, 2),
      attr("label[for=veg]", "for", "The Veg label belongs to its radio", "veg"),
    ],
    solution: only(
      "Meal",
      '<fieldset>\n  <legend>Meal</legend>\n  <input type="radio" id="veg" name="meal" value="veg">\n  <label for="veg">Veg</label>\n  <input type="radio" id="nonveg" name="meal" value="nonveg">\n  <label for="nonveg">Non-veg</label>\n</fieldset>',
    ),
    mistakes: ["Different names, so both can be picked"],
  },
  "full-page": {
    hidden: [
      text("title", "The title is Witty's notes", "Witty's notes"),
      attr("meta", "charset", "The page says it's UTF-8", "utf-8"),
    ],
    solution: only("Witty's notes", "<h1>Witty's notes</h1>"),
    mistakes: ["Forgetting lang on html", "Putting the title in the body"],
  },
};

export const htmlPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [practiceId("html", slug), pageSecret(secret)]),
);
