import type { Check, TaskPrivate } from "@witness/shared";
import { attr, contains, count, exists, page, text } from "../helpers.js";
import { pageSecret, practiceId } from "./build.js";

type Row = [hidden: Check[], title: string, body: string, mistake: string, head?: string];

const secrets: Record<string, Row> = {
  "phone-link": [
    [count("a", "Only one link", 1, 1)],
    "Tap to call",
    '<a href="tel:+918012345678">Call the office</a>',
    "Leaving spaces in the number",
  ],
  "email-link": [
    [count("a", "Only one link", 1, 1)],
    "Write to us",
    '<a href="mailto:team@witness.dev">Email the team</a>',
    "Writing mail: instead of mailto:",
  ],
  "nested-list": [
    [
      text("ul ul li:first-child", "The first inner item is HTML", "HTML"),
      text("ul ul li:last-child", "The last inner item is JavaScript", "JavaScript"),
      count("ul", "Two lists in all", 2, 2),
    ],
    "A list inside a list",
    "<ul>\n  <li>Front end\n    <ul>\n      <li>HTML</li>\n      <li>CSS</li>\n      <li>JavaScript</li>\n    </ul>\n  </li>\n  <li>Back end</li>\n</ul>",
    "Putting the inner list between two li elements instead of inside one",
  ],
  "start-at-five": [
    [
      text("ol li:first-child", "The first step is right", "Run the code"),
      count("ul", "No bulleted list", 0, 0),
    ],
    "Numbering from five",
    '<ol start="5">\n  <li>Run the code</li>\n  <li>Read the error</li>\n  <li>Fix one thing</li>\n</ol>',
    "Typing the numbers into the items",
  ],
  countdown: [
    [
      text("ol li:first-child", "It starts with Three", "Three"),
      text("ol li:last-child", "It ends with One", "One"),
    ],
    "Countdown list",
    "<ol reversed>\n  <li>Three</li>\n  <li>Two</li>\n  <li>One</li>\n</ol>",
    'Using start="3" alone, which still counts up',
  ],
  quote: [
    [
      text("blockquote + p", "The credit is Kent Beck", "Kent Beck"),
      count("blockquote", "One quotation", 1, 1),
    ],
    "A quotation",
    "<blockquote>\n  <p>Make it work, make it right, make it fast.</p>\n</blockquote>\n<p>Kent Beck</p>",
    "Putting the author inside the quotation",
  ],
  abbreviation: [
    [
      contains("p", "The sentence is there", "I am learning"),
      count("abbr", "One abbreviation", 1, 1),
    ],
    "Spell it out",
    '<p>I am learning <abbr title="HyperText Markup Language">HTML</abbr>.</p>',
    "Putting the full form in brackets instead of title",
  ],
  "strong-and-em": [
    [
      count("p", "One paragraph", 1, 1),
      contains("p", "The whole sentence is there", "you close the tab"),
    ],
    "Important and stressed",
    "<p><strong>Save your work</strong> <em>before</em> you close the tab.</p>",
    "Using b and i, which only change the look",
  ],
  "code-block": [
    [count("pre", "One code block", 1, 1)],
    "Show some code",
    '<pre><code>console.log("Hi");</code></pre>',
    "Putting pre inside code",
  ],
  "page-title": [
    [exists("h1", "The heading is still there"), count("title", "One title", 1, 1)],
    "",
    "",
    "Changing the h1 instead of the title",
  ],
  "meta-description": [
    [
      exists("h1", "The heading is still there"),
      count('meta[name="description"]', "One description", 1, 1),
    ],
    "Notes",
    "<h1>Notes</h1>",
    "Putting the meta in the body",
    '<meta name="description" content="Short notes on HTML, written while learning." />',
  ],
  "image-link": [
    [
      attr("a img", "alt", "The image has alt text", "Witness home"),
      attr("a img", "src", "It shows logo.png", "logo.png"),
    ],
    "A clickable picture",
    '<a href="/"><img src="logo.png" alt="Witness home" /></a>',
    "Leaving alt out, so the link has no name",
  ],
  "lazy-image": [
    [attr("img", "src", "It shows map.png", "map.png")],
    "Load it later",
    '<img src="map.png" alt="Campus map" loading="lazy" />',
    'Writing loading="late"',
  ],
  "table-caption": [
    [
      count("thead th", "Two headers", 2, 2),
      exists("table > caption:first-child", "The caption comes first"),
    ],
    "Name the table",
    "<table>\n  <caption>Fees</caption>\n  <thead>\n    <tr><th>Term</th><th>Amount</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>First</td><td>25000</td></tr>\n    <tr><td>Second</td><td>25000</td></tr>\n  </tbody>\n</table>",
    "Using an h2 above the table instead of a caption",
  ],
  colspan: [
    [
      text("th", "The header says Marks", "Marks"),
      count("tr:last-child td", "Two cells below", 2, 2),
    ],
    "A wide cell",
    '<table>\n  <tr><th colspan="2">Marks</th></tr>\n  <tr><td>Theory</td><td>Lab</td></tr>\n</table>',
    "Writing colspan on the row instead of the cell",
  ],
  "table-total": [
    [contains("tbody", "Pen is listed", "Pen"), count("tfoot tr", "One total row", 1, 1)],
    "A total row",
    "<table>\n  <tbody>\n    <tr><td>Pen</td><td>20</td></tr>\n    <tr><td>Book</td><td>180</td></tr>\n  </tbody>\n  <tfoot>\n    <tr><td>Total</td><td>200</td></tr>\n  </tfoot>\n</table>",
    "Putting the total row in tbody",
  ],
  "email-signup": [
    [
      attr("input", "id", "The box's id is email", "email"),
      contains("button", "The button says Sign up", "Sign up"),
      exists("form input", "The box is in the form"),
    ],
    "Email sign-up",
    '<form>\n  <label for="email">Email</label>\n  <input id="email" type="email" required />\n  <button>Sign up</button>\n</form>',
    'type="text", which accepts anything',
  ],
  "feedback-box": [
    [
      attr("textarea", "name", "It's named feedback", "feedback"),
      contains("button", "The button says Send", "Send"),
    ],
    "Feedback box",
    '<form>\n  <label for="feedback">Your feedback</label>\n  <textarea id="feedback" name="feedback" rows="4"></textarea>\n  <button>Send</button>\n</form>',
    "Using an input, which is one line",
  ],
  "year-choice": [
    [
      count("fieldset label", "Each radio has a label", 3, 3),
      attr('input[type="radio"]:last-of-type', "value", "The last value is 3", "3"),
    ],
    "Pick your year",
    '<fieldset>\n  <legend>Year</legend>\n  <input type="radio" name="year" value="1" id="y1" /><label for="y1">1</label>\n  <input type="radio" name="year" value="2" id="y2" /><label for="y2">2</label>\n  <input type="radio" name="year" value="3" id="y3" /><label for="y3">3</label>\n</fieldset>',
    "Giving each radio a different name, so all three can be picked",
  ],
  "terms-box": [
    [
      attr("label", "for", "The label points at it", "terms"),
      text("label", "The label is exact", "I agree to the terms"),
    ],
    "Agree to the terms",
    '<input type="checkbox" id="terms" required />\n<label for="terms">I agree to the terms</label>',
    "Leaving the label unconnected",
  ],
  "age-box": [
    [attr("input", "name", "It's named age", "age"), text("label", "The label says Age", "Age")],
    "A number between",
    '<label for="age">Age</label>\n<input type="number" id="age" name="age" min="16" max="60" />',
    "Checking the range only in the label text",
  ],
  "birth-date": [
    [
      attr("label", "for", "The label points at it", "dob"),
      attr("input", "id", "The id is dob", "dob"),
    ],
    "Date of birth",
    '<label for="dob">Date of birth</label>\n<input type="date" id="dob" name="dob" />',
    'type="text" with a placeholder',
  ],
  faq: [
    [count("details", "One question", 1, 1), count("details summary", "One summary", 1, 1)],
    "A question that opens",
    "<details>\n  <summary>Is Witness free?</summary>\n  <p>Yes, for students.</p>\n</details>",
    "Putting the answer in the summary",
  ],
  "dated-post": [
    [
      text("article h2", "The heading says Week one", "Week one"),
      text("article time", "The date reads well", "3 January 2027"),
    ],
    "A dated post",
    '<article>\n  <h2>Week one</h2>\n  <time datetime="2027-01-03">3 January 2027</time>\n</article>',
    "Writing the datetime as 03/01/2027",
  ],
  "named-nav": [
    [count("nav", "Still two menus", 2, 2), exists("main h1", "The page is unchanged")],
    "Menus",
    '<nav aria-label="Main">\n  <a href="/">Home</a>\n</nav>\n<main>\n  <h1>Home</h1>\n</main>\n<nav aria-label="Footer">\n  <a href="/about">About</a>\n</nav>',
    "Using title, which screen readers may not read",
  ],
  "skip-link": [
    [
      text("body > a:first-child", "It says Skip to content", "Skip to content"),
      count("main", "One main", 1, 1),
    ],
    "Skip",
    '<a href="#content">Skip to content</a>\n<nav>\n  <a href="/">Home</a>\n  <a href="/learn">Learn</a>\n</nav>\n<main id="content">\n  <h1>Learn</h1>\n</main>',
    "Putting the skip link after the menu",
  ],
  "icon-button": [
    [text("button", "It still shows ×", "×"), count("button", "One button", 1, 1)],
    "Dialog",
    '<button aria-label="Close">×</button>',
    "Adding visible text instead of a name",
  ],
  "site-footer": [
    [count("footer", "One footer", 1, 1)],
    "A footer",
    "<footer>\n  <small>© 2027 Witness</small>\n</footer>",
    "Using a div with the class footer",
  ],
  address: [
    [contains("address", "Bengaluru is there", "Bengaluru"), count("address", "One address", 1, 1)],
    "Where we are",
    "<address>\n  Witness<br />\n  12 MG Road<br />\n  Bengaluru\n</address>",
    "Using three paragraphs instead of line breaks",
  ],
  "video-captions": [
    [
      attr("video track", "srclang", "The captions are English", "en"),
      attr("video track", "src", "They come from lesson.vtt", "lesson.vtt"),
    ],
    "Captions for a video",
    '<video src="lesson.mp4" controls>\n  <track kind="captions" src="lesson.vtt" srclang="en" />\n</video>',
    "Putting the track after the video instead of inside it",
  ],
};

/** Pages whose solution changes the head as well as the body. */
const WHOLE: Record<string, string> = {
  "page-title": page("Witness notes", "<h1>Notes</h1>"),
};

export const htmlPractice2Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, [hidden, title, body, mistake, head]]) => [
    practiceId("html", slug),
    pageSecret({
      hidden,
      solution: { "index.html": WHOLE[slug] ?? page(title, body, head) },
      mistakes: [mistake],
    }),
  ]),
);
