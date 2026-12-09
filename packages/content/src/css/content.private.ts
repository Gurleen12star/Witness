import type { TaskPrivate } from "@witness/shared";
import { notStyle, page, style } from "../helpers.js";

const LINK = '<link rel="stylesheet" href="style.css" />';

/** A reference answer: the page as given, and the stylesheet that solves it. */
const answer = (title: string, body: string, sheet: string) => ({
  "index.html": page(title, body, LINK),
  "style.css": sheet,
});

/** Server-only: the CSS tasks' hidden checks and reference answers. */
export const cssTasksPrivate: Record<string, TaskPrivate> = {
  "css-1-easy": {
    hiddenChecks: [style("p:last-of-type", "color", "Every paragraph is grey", "#555555")],
    solution: answer(
      "Class notes",
      "<h1>Class notes</h1>\n<p>Chapter 3: photosynthesis.</p>\n<p>Test on Friday.</p>",
      "h1 {\n  color: navy;\n}\n\np {\n  color: #555555;\n}\n",
    ),
    commonMistakes: [
      "Writing colour instead of color",
      "Forgetting the semicolon between declarations",
    ],
  },
  "css-1-medium": {
    hiddenChecks: [
      style("p.warning:last-of-type", "color", "The second warning is red too", "#b91c1c"),
      notStyle(
        "p:not(.warning):not(#total)",
        "font-weight",
        "Other lines aren't bold",
        "700",
        "bolder",
      ),
    ],
    solution: answer(
      "Fees",
      '<h1>Semester fees</h1>\n<p class="warning">Last date: 15 July.</p>\n<p>Tuition: ₹42,000</p>\n<p>Hostel: ₹28,000</p>\n<p id="total">Total: ₹70,000</p>\n<p class="warning">A late fee applies after the last date.</p>',
      ".warning {\n  color: #b91c1c;\n}\n\n#total {\n  font-weight: bold;\n}\n",
    ),
    commonMistakes: ["Using #warning for a class", "Styling every p bold"],
  },
  "css-1-hard": {
    hiddenChecks: [
      style("footer a", "color", "The footer link stays gray", "gray"),
      style("nav a:last-child", "color", "Every nav link is white", "white"),
    ],
    solution: answer(
      "Clubs",
      '<nav>\n  <a href="index.html">Home</a>\n  <a href="clubs.html">Clubs</a>\n</nav>\n<h1>Clubs</h1>\n<footer>\n  <a href="contact.html">Contact</a>\n</footer>',
      "a {\n  color: gray;\n}\n\n/* Your CSS below */\nnav {\n  background-color: #1e293b;\n}\n\nnav a {\n  color: white;\n}\n",
    ),
    commonMistakes: ["Changing the a rule, which turns the footer link white", "Using !important"],
  },
  "css-2-easy": {
    hiddenChecks: [
      notStyle("p:not(.banner)", "text-align", "Other paragraphs aren't centred", "center"),
    ],
    solution: answer(
      "Notice",
      '<p class="banner">The library is closed on Sunday.</p>\n<p>Opening hours: 8 am to 8 pm.</p>',
      ".banner {\n  background-color: #fef3c7;\n  color: #78350f;\n  text-align: center;\n}\n",
    ),
    commonMistakes: ["Centring with align instead of text-align", "Styling every paragraph"],
  },
  "css-2-medium": {
    hiddenChecks: [
      style("p", "font-size", "Body text is 1rem", "1rem"),
      style(
        "h1",
        "font-family",
        "The heading uses the same font",
        "georgia,serif",
        '"georgia",serif',
      ),
    ],
    solution: answer(
      "Article",
      "<h1>Why we sleep</h1>\n<p>Sleep is when the brain sorts the day's memories.</p>\n<p>Students who sleep well before an exam remember more.</p>",
      "body {\n  font-family: Georgia, serif;\n  font-size: 1rem;\n  line-height: 1.6;\n}\n\nh1 {\n  font-size: 2rem;\n}\n",
    ),
    commonMistakes: ["Setting the font on p only", "Writing line-height: 1.6px"],
  },
  "css-2-hard": {
    hiddenChecks: [
      style(".profile h2", "color", "The name is light", "#f9fafb"),
      notStyle("h1", "color", "The page heading isn't light", "#f9fafb"),
    ],
    solution: answer(
      "Team",
      '<h1>Our mentors</h1>\n<div class="profile">\n  <h2>Priya Nair</h2>\n  <p class="role">Front-end mentor</p>\n  <p>Ten years building websites for banks.</p>\n</div>',
      ".profile {\n  background-color: #111827;\n  color: #f9fafb;\n}\n\n.role {\n  color: #9ca3af;\n}\n",
    ),
    commonMistakes: [
      "Putting the light colour on body",
      "Writing .profile .role before .profile and losing on order",
    ],
  },
  "css-3-easy": {
    hiddenChecks: [
      style(".card", "padding-top", "Padding all round", "16px"),
      style(".card", "border-top-color", "The border is #cbd5e1", "#cbd5e1"),
    ],
    solution: answer(
      "Cards",
      '<div class="card">Maths: 92</div>\n<div class="card">Physics: 88</div>',
      ".card {\n  padding: 16px;\n  border: 1px solid #cbd5e1;\n  margin-bottom: 24px;\n}\n",
    ),
    commonMistakes: [
      "Swapping padding and margin",
      "A border without a style, which draws nothing",
    ],
  },
  "css-3-medium": {
    hiddenChecks: [
      style("main", "margin-right", "Equal automatic margins", "auto"),
      style("h1", "box-sizing", "Every element uses border-box", "border-box"),
    ],
    solution: answer(
      "Blog",
      "<main>\n  <h1>My first hackathon</h1>\n  <p>We had 24 hours to build an app for farmers.</p>\n</main>",
      "* {\n  box-sizing: border-box;\n}\n\nmain {\n  max-width: 720px;\n  margin: 0 auto;\n  padding: 0 16px;\n}\n",
    ),
    commonMistakes: [
      "width instead of max-width, which overflows phones",
      "text-align: center, which centres the text, not the box",
    ],
  },
  "css-3-hard": {
    hiddenChecks: [
      style(".button", "display", "The link is inline-block", "inline-block"),
      style(".button", "color", "The text is white", "white"),
      style(".button", "border-top-style", "It has a solid border", "solid"),
    ],
    solution: answer(
      "Register",
      '<h1>Register for the fest</h1>\n<a class="button" href="register.html">Register now</a>',
      ".button {\n  display: inline-block;\n  background-color: #2563eb;\n  color: white;\n  padding: 12px 20px;\n  border: 2px solid #1d4ed8;\n  text-decoration: none;\n}\n",
    ),
    commonMistakes: ["Replacing the link with a button element", "Padding without inline-block"],
  },
  "css-4-easy": {
    hiddenChecks: [notStyle("h1", "display", "The heading stays visible", "none")],
    solution: answer(
      "Post",
      '<h1>Results are out</h1>\n<p class="draft">Check numbers before publishing!</p>\n<p><span class="tag">Exams</span> <span class="tag">Notices</span></p>',
      ".draft {\n  display: none;\n}\n\n.tag {\n  display: inline-block;\n}\n",
    ),
    commonMistakes: [
      "visibility: hidden, which keeps the space",
      "Deleting the draft from the HTML",
    ],
  },
  "css-4-medium": {
    hiddenChecks: [style(".menu a", "padding-left", "Padding on every side", "8px")],
    solution: answer(
      "Menu",
      '<nav>\n  <ul class="menu">\n    <li><a href="index.html">Home</a></li>\n    <li><a href="events.html">Events</a></li>\n    <li><a href="contact.html">Contact</a></li>\n  </ul>\n</nav>',
      ".menu {\n  list-style: none;\n}\n\n.menu li {\n  display: inline-block;\n}\n\n.menu a {\n  padding: 8px;\n}\n",
    ),
    commonMistakes: [
      "list-style on the li instead of the list",
      "display: inline, which ignores padding in the layout",
    ],
  },
  "css-4-hard": {
    hiddenChecks: [notStyle("h1", "position", "Nothing else is moved", "absolute", "fixed")],
    solution: answer(
      "Offer",
      '<h1>Offers</h1>\n<div class="card">\n  <span class="badge">50% off</span>\n  <h2>Coding bootcamp</h2>\n  <p>Six weekends, one project.</p>\n</div>',
      ".card {\n  position: relative;\n}\n\n.badge {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n}\n",
    ),
    commonMistakes: [
      "No position on the card, so the badge goes to the page corner",
      "Using margins to push the badge",
    ],
  },
  "css-ft-1": {
    hiddenChecks: [
      style("td", "padding-left", "Every cell has 8px padding", "8px"),
      style("tr.top td", "font-weight", "The top row is bold", "700"),
    ],
    solution: answer(
      "Results",
      '<table>\n  <tr><th>Name</th><th>Marks</th></tr>\n  <tr class="top"><td>Meera</td><td>91</td></tr>\n  <tr><td>Asha</td><td>88</td></tr>\n</table>',
      "th {\n  background-color: #e2e8f0;\n}\n\nth,\ntd {\n  padding: 8px;\n}\n\n.top {\n  font-weight: bold;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-ft-2": {
    hiddenChecks: [
      style(".plan", "padding-top", "24px padding", "24px"),
      style(".plan", "margin-left", "The card is centred", "auto"),
      style(".price", "font-size", "The price is 2rem", "2rem"),
      style(".price", "color", "The price is #15803d", "#15803d"),
    ],
    solution: answer(
      "Pricing",
      '<div class="plan">\n  <h2>Student</h2>\n  <p class="price">₹199 a month</p>\n  <p>Every course, every test.</p>\n</div>',
      ".plan {\n  max-width: 320px;\n  padding: 24px;\n  border: 1px solid #d1d5db;\n  margin: 0 auto;\n}\n\n.price {\n  font-size: 2rem;\n  color: #15803d;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-ft-3": {
    hiddenChecks: [
      notStyle(
        "blockquote",
        "border-top-style",
        "No border on the top",
        "solid",
        "dashed",
        "dotted",
        "double",
      ),
      style("blockquote", "font-style", "The quote is italic", "italic"),
      style("blockquote", "color", "The text is #374151", "#374151"),
    ],
    solution: answer(
      "Quote",
      "<h1>Words to code by</h1>\n<blockquote>First, solve the problem. Then, write the code.</blockquote>",
      "blockquote {\n  border-left: 4px solid #f59e0b;\n  padding: 0 16px;\n  font-style: italic;\n  color: #374151;\n}\n",
    ),
    commonMistakes: [],
  },
  "css-ft-4": {
    hiddenChecks: [
      style("header", "top", "It sticks at the very top", "0"),
      style("header", "background-color", "The header is white", "white"),
      style(".ad", "display", "The ad is hidden", "none"),
    ],
    solution: answer(
      "Timetable",
      '<header><h1>Timetable</h1></header>\n<div class="ad">Buy notes!</div>\n<p>Monday: Maths, Physics.</p>\n<p>Tuesday: Chemistry, English.</p>',
      "header {\n  position: sticky;\n  top: 0;\n  background-color: white;\n}\n\n.ad {\n  display: none;\n}\n",
    ),
    commonMistakes: [],
  },
};
