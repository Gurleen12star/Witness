import type { TaskPrivate } from "@witness/shared";
import { attr, contains, count, exists, onPage, order, page, text } from "../helpers.js";
import { has } from "./more-tasks.js";

const only = (title: string, body: string, head = "") => ({
  "index.html": page(title, body, head),
});

type Link = [href: string, label: string];

/** A navigation, with the link whose address ends with `current` marked. */
const navOf = (current: string, links: Link[]) =>
  `<nav aria-label="Main">\n${links
    .map(
      ([href, label]) =>
        `  <a href="${href}"${current !== "" && href.endsWith(current) ? ' aria-current="page"' : ""}>${label}</a>`,
    )
    .join("\n")}\n</nav>`;

const SITE: Link[] = [
  ["index.html", "Home"],
  ["courses.html", "Courses"],
  ["contact.html", "Contact"],
];

/** The four-page site's navigation, written for a page in the root or inside `courses`. */
const fourNav = (current: string, inside: boolean) =>
  navOf(
    current.split("/").pop() ?? current,
    (
      [
        ["index.html", "Witness"],
        ["courses/html.html", "HTML"],
        ["courses/css.html", "CSS"],
        ["contact.html", "Contact"],
      ] as Link[]
    ).map(([href, label]): Link => [
      inside ? (href.startsWith("courses/") ? href.slice(8) : `../${href}`) : href,
      label,
    ]),
  );

const OMAP = "https://www.openstreetmap.org/export/embed.html";

/** Server-only: hidden checks and reference answers for HTML modules 6 to 13 and the test questions. */
export const htmlMoreTasksPrivate: Record<string, TaskPrivate> = {
  "html-6-easy": {
    hiddenChecks: [
      count("div", "No div is left", 0, 0),
      count("nav a", "The two links are kept", 2, 2),
      text("h1", "The heading is kept", "Campus Notes"),
      order(["header", "main", "footer"], "They are in the right order"),
    ],
    solution: only(
      "Campus Notes",
      '<header>\n  <h1>Campus Notes</h1>\n  <nav>\n    <a href="index.html">Home</a>\n    <a href="notes.html">Notes</a>\n  </nav>\n</header>\n<main>\n  <p>Notes from every lecture, written by students.</p>\n</main>\n<footer>\n  <p>Made at a college in Pune.</p>\n</footer>',
    ),
    commonMistakes: ["Leaving a div around the links", "Putting the nav outside the header"],
  },
  "html-6-medium": {
    hiddenChecks: [
      exists("header h1", "The header holds the h1"),
      count("main", "One main", 1, 1),
      order(["header", "main", "footer"], "The parts are in order"),
      count("article p", "Each article has a paragraph", 2),
    ],
    solution: only(
      "Campus News",
      "<header>\n  <h1>Campus News</h1>\n</header>\n<main>\n  <article>\n    <h2>Results are out</h2>\n    <p>The semester results are on the notice board.</p>\n  </article>\n  <article>\n    <h2>Library hours</h2>\n    <p>The library stays open until 9 pm this week.</p>\n  </article>\n  <aside>\n    <h2>Notices</h2>\n    <p>The canteen is closed on Friday.</p>\n  </aside>\n</main>\n<footer>\n  <p>Campus News</p>\n</footer>",
    ),
    commonMistakes: ["Using section for the stories", "Putting the aside outside main"],
  },
  "html-6-hard": {
    hiddenChecks: [
      exists("body > header > h1", "The page header holds the h1"),
      exists("article > footer", "The article has a footer"),
      count("section p", "Each section has text", 2),
      exists("body > footer", "The page has a footer"),
      count("main", "One main", 1, 1),
    ],
    solution: only(
      "Course",
      '<header>\n  <h1>Courses</h1>\n</header>\n<main>\n  <article>\n    <header>\n      <h2>HTML for beginners</h2>\n    </header>\n    <section>\n      <h3>Syllabus</h3>\n      <p>Tags, links, images, lists, tables and forms.</p>\n    </section>\n    <section>\n      <h3>Fees</h3>\n      <p>The course is free.</p>\n    </section>\n    <footer>\n      <p>Updated this month.</p>\n    </footer>\n  </article>\n  <aside>\n    <a href="css.html">Try the CSS course next</a>\n  </aside>\n</main>\n<footer>\n  <p>Witness</p>\n</footer>',
    ),
    commonMistakes: ["Sections without headings", "Putting the aside inside the article"],
  },
  "html-7-easy": {
    hiddenChecks: [
      exists("input#password[type='password']", "The password stays hidden as you type"),
      count("label[for]", "Both fields keep their labels", 2, 2),
      exists("form button[type='submit']", "The button submits"),
    ],
    solution: only(
      "Sign up",
      '<form action="/signup" method="post">\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required />\n\n  <label for="password">Password</label>\n  <input id="password" name="password" type="password" minlength="8" required />\n\n  <button type="submit">Sign up</button>\n</form>',
    ),
    commonMistakes: ["maxlength instead of minlength", "type=text for the email"],
  },
  "html-7-medium": {
    hiddenChecks: [
      attr("#phone", "type", "The number is a tel field", "tel"),
      attr("#phone", "title", "The title says what is expected"),
      exists("#age[required]", "The age is required"),
      count("label[for]", "The labels are kept", 2, 2),
    ],
    solution: only(
      "Details",
      '<form>\n  <label for="phone">Mobile number</label>\n  <input id="phone" name="phone" type="tel" pattern="[0-9]{10}" title="Ten digits, like 9876543210" required />\n\n  <label for="age">Age</label>\n  <input id="age" name="age" type="number" min="16" max="60" required />\n\n  <button>Send</button>\n</form>',
    ),
    commonMistakes: ["min and max on a text field", "No title, so the message is unclear"],
  },
  "html-7-hard": {
    hiddenChecks: [
      attr("#pin", "title", "The pincode explains itself"),
      exists("fieldset input[type='radio'][required]", "A year must be chosen"),
      count("select#course option", "The course options are kept", 3, 3),
    ],
    solution: only(
      "Register",
      '<form>\n  <label for="pin">Pincode</label>\n  <input id="pin" name="pin" pattern="[0-9]{6}" title="Six digits, like 411001" required />\n\n  <label for="course">Course</label>\n  <select id="course" name="course" required>\n    <option value="">Choose a course</option>\n    <option value="cs">Computer science</option>\n    <option value="ee">Electronics</option>\n  </select>\n\n  <fieldset>\n    <legend>Year</legend>\n    <label><input type="radio" name="year" value="1" required /> First</label>\n    <label><input type="radio" name="year" value="2" /> Second</label>\n    <label><input type="radio" name="year" value="3" /> Third</label>\n  </fieldset>\n\n  <label><input type="checkbox" name="terms" required /> I agree to the rules</label>\n\n  <button>Register</button>\n</form>',
    ),
    commonMistakes: [
      "A first option with a value, so it counts as an answer",
      "required on no radio",
    ],
  },
  "html-8-easy": {
    hiddenChecks: [
      count("video", "One video", 1, 1),
      attr("video", "width", "The width is 480", "480"),
    ],
    solution: only(
      "Lecture",
      '<video controls width="480">\n  <source src="lecture.mp4" type="video/mp4" />\n</video>',
    ),
    commonMistakes: ["Forgetting controls", "Leaving out the type"],
  },
  "html-8-medium": {
    hiddenChecks: [
      attr("track", "label", "The track is labelled"),
      exists("video[controls]", "The controls are kept"),
      exists("video > source[type='video/mp4']", "The source is kept"),
    ],
    solution: only(
      "Lecture",
      '<video controls width="480" poster="poster.jpg" preload="metadata">\n  <source src="lecture.mp4" type="video/mp4" />\n  <track kind="captions" src="lecture.en.vtt" srclang="en" label="English" default />\n  Your browser cannot play this video.\n</video>',
    ),
    commonMistakes: ["kind=subtitles", "A track with no srclang"],
  },
  "html-8-hard": {
    hiddenChecks: [
      attr("iframe", "src", "The map address", OMAP),
      exists("iframe[width][height]", "The map has a size"),
      attr("a[target]", "href", "The link opens the map", OMAP),
      attr("a[target]", "target", "It opens a new tab", "_blank"),
      attr("audio > source", "src", "The audio file", "talk.mp3"),
    ],
    solution: only(
      "Media",
      `<audio controls>\n  <source src="talk.mp3" type="audio/mpeg" />\n</audio>\n\n<video controls width="480">\n  <source src="lecture.mp4" type="video/mp4" />\n</video>\n\n<iframe\n  src="${OMAP}"\n  title="Map of the campus"\n  width="600"\n  height="400"\n  loading="lazy"\n  sandbox="allow-scripts allow-same-origin"\n></iframe>\n<p><a href="${OMAP}" target="_blank" rel="noopener">Open the map in a new page</a></p>`,
    ),
    commonMistakes: ["No title on the iframe", "target=_blank without rel=noopener"],
  },
  "html-9-easy": {
    hiddenChecks: [
      count("label[for]", "Two joined labels", 2),
      count("img", "Both pictures are kept", 2, 2),
      attr("img.photo", "src", "The photo is kept", "topper.jpg"),
    ],
    solution: only(
      "Toppers",
      '<img class="photo" src="topper.jpg" alt="Asha holding the gold medal" />\n<img class="divider" src="swirl.svg" alt="" />\n\n<form>\n  <label for="name">Name</label>\n  <input id="name" name="name" />\n  <label for="phone">Mobile number</label>\n  <input id="phone" name="phone" type="tel" />\n</form>',
    ),
    commonMistakes: ["A placeholder instead of a label", "Leaving the divider without alt"],
  },
  "html-9-medium": {
    hiddenChecks: [
      count("a", "Both links are kept", 2, 2),
      attr("a[href='fees.html']", "href", "The fees link is kept", "fees.html"),
      count("button", "One button", 1, 1),
    ],
    solution: only(
      "Hostel",
      '<button type="button">Save</button>\n\n<p>Find out about the <a href="fees.html">hostel fee structure</a>.</p>\n<p>Please follow the <a href="rules.html">hostel rules</a>.</p>',
    ),
    commonMistakes: ["A button without type", "Link text that is still vague"],
  },
  "html-9-hard": {
    hiddenChecks: [
      order(["body > a[href='#content']", "nav"], "The skip link comes before the navigation"),
      count("td", "The numbers stay as cells", 6, 6),
      contains("table > caption", "The caption says what the table is", "marks"),
    ],
    solution: only(
      "Marks",
      '<a href="#content">Skip to the content</a>\n<nav><a href="index.html">Home</a><a href="marks.html">Marks</a></nav>\n<main id="content">\n  <h1>Marks</h1>\n  <table>\n    <caption>Marks of three students</caption>\n    <thead>\n      <tr><th scope="col">Student</th><th scope="col">Maths</th><th scope="col">Physics</th></tr>\n    </thead>\n    <tbody>\n      <tr><th scope="row">Asha</th><td>82</td><td>75</td></tr>\n      <tr><th scope="row">Ravi</th><td>67</td><td>71</td></tr>\n      <tr><th scope="row">Meena</th><td>91</td><td>88</td></tr>\n    </tbody>\n  </table>\n</main>',
    ),
    commonMistakes: ["The skip link after the nav", "scope on the wrong cells"],
  },
  "html-10-easy": {
    hiddenChecks: [
      exists("head > title", "The title is in the head"),
      exists("head > meta[name='description']", "The description is in the head"),
      exists("head > link[rel='canonical']", "The canonical link is in the head"),
    ],
    solution: only(
      "Learn HTML free | Witness",
      "<h1>Learn HTML</h1>\n<p>Short lessons and practice.</p>",
      '<meta name="description" content="Short lessons and practice that teach HTML to Indian students." />\n    <link rel="canonical" href="https://witness.example/html/" />',
    ),
    commonMistakes: ["The description in the body", "A canonical link with no rel"],
  },
  "html-10-medium": {
    hiddenChecks: [
      exists("head > meta[property='og:title']", "The title tag is in the head"),
      exists("head > meta[property='og:image']", "The picture tag is in the head"),
      exists("head > meta[name='twitter:card']", "The card type is in the head"),
    ],
    solution: only(
      "Learn HTML free",
      "<h1>Learn HTML</h1>",
      '<meta property="og:title" content="Learn HTML free" />\n    <meta property="og:description" content="Short lessons and practice for Indian students." />\n    <meta property="og:image" content="https://witness.example/cover.png" />\n    <meta property="og:url" content="https://witness.example/html/" />\n    <meta name="twitter:card" content="summary_large_image" />',
    ),
    commonMistakes: [
      "name instead of property for the og tags",
      "A picture address with no domain",
    ],
  },
  "html-10-hard": {
    hiddenChecks: [
      exists("head > script[type='application/ld+json']", "The data is in the head"),
      contains("script[type='application/ld+json']", "It says @type", "@type"),
      contains("script[type='application/ld+json']", "It has a context", "@context"),
      exists("head > meta[name='description']", "The description is in the head"),
    ],
    solution: only(
      "HTML for beginners",
      "<h1>HTML for beginners</h1>",
      '<meta name="description" content="A free course that teaches HTML to beginners." />\n    <script type="application/ld+json">\n      {\n        "@context": "https://schema.org",\n        "@type": "Course",\n        "name": "HTML for beginners"\n      }\n    </script>',
    ),
    commonMistakes: ["type=text/javascript on the data", "The script in the body"],
  },
  "html-11-easy": {
    hiddenChecks: [
      attr("img.hero", "width", "The hero has a width"),
      count("img.hero[loading]", "The hero is not lazy", 0, 0),
      attr("img.hero", "height", "The hero has a height"),
      count("img", "Three images", 3, 3),
      count(".gallery img[loading='lazy']", "The gallery is lazy", 2, 2),
    ],
    solution: only(
      "Campus",
      '<img class="hero" src="gate.jpg" alt="The college gate" width="1200" height="600" fetchpriority="high" />\n<div class="gallery">\n  <img src="lab.jpg" alt="The computer lab" width="600" height="400" loading="lazy" />\n  <img src="library.jpg" alt="The library" width="600" height="400" loading="lazy" />\n</div>',
    ),
    commonMistakes: ["Lazy loading the hero", "A size on the gallery only"],
  },
  "html-11-medium": {
    hiddenChecks: [
      attr("img", "alt", "The alt is kept"),
      attr("img", "width", "The size is kept"),
      attr("img", "src", "The fallback src is kept"),
    ],
    solution: only(
      "Hackathon",
      '<img\n  src="photo-800.jpg"\n  srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"\n  sizes="(min-width: 800px) 800px, 100vw"\n  alt="Students at the hackathon"\n  width="800"\n  height="533"\n/>',
    ),
    commonMistakes: ["Writing the sizes as 400px instead of 400w", "No sizes attribute"],
  },
  "html-11-hard": {
    hiddenChecks: [
      order(["picture > source", "picture > img"], "The source comes before the img"),
      attr("picture > img", "src", "The fallback is the JPEG", "photo.jpg"),
      attr("picture > img", "width", "The img has a width"),
    ],
    solution: only(
      "Hackathon",
      '<picture>\n  <source srcset="photo.webp" type="image/webp" />\n  <img src="photo.jpg" alt="Students at the hackathon" width="800" height="533" />\n</picture>\n<script src="app.js" defer></script>',
    ),
    commonMistakes: ["The img before the source", "alt on the source"],
  },
  "html-12-easy": {
    hiddenChecks: [
      count("button", "Both buttons are kept", 2, 2),
      count("button[aria-label]", "Both are named", 2, 2),
    ],
    solution: only(
      "Icons",
      '<button type="button" class="close" aria-label="Close">✕</button>\n<button type="button" class="menu" aria-label="Open the menu">☰</button>',
    ),
    commonMistakes: ["alt on a button", "A title on the wrong element"],
  },
  "html-12-medium": {
    hiddenChecks: [
      attr("button", "type", "The button is a plain button", "button"),
      exists("#answer p", "The answer text is kept"),
      count("[hidden]", "Only the answer is hidden", 1, 1),
    ],
    solution: only(
      "Fees",
      '<button type="button" aria-expanded="false" aria-controls="answer">What is the fee?</button>\n<div id="answer" hidden>\n  <p>The fee is due on the first of the month.</p>\n</div>',
    ),
    commonMistakes: ["aria-expanded true on a hidden answer", "aria-controls with the wrong id"],
  },
  "html-12-hard": {
    hiddenChecks: [
      exists("nav a[href='index.html'][aria-current='page']", "Home is the current page"),
      count("main button", "The button is kept", 1, 1),
      count("[tabindex='5']", "No tabindex above 0", 0, 0),
      exists("main .card", "The card is kept"),
    ],
    solution: only(
      "Notes",
      '<nav aria-label="Main">\n  <a href="index.html" aria-current="page">Home</a>\n  <a href="notes.html">Notes</a>\n</nav>\n<main>\n  <div class="card">Today\'s notice</div>\n  <button type="button">Save</button>\n  <p id="status" role="status" aria-live="polite"></p>\n</main>',
    ),
    commonMistakes: ["aria-current on every link", "aria-live assertive for a quiet message"],
  },
  "html-13-easy": {
    hiddenChecks: [
      onPage("about.html", exists("head > title", "About has a title")),
      exists("head > title", "Home has a title"),
      onPage("about.html", count("h1", "About has one heading", 1, 1)),
    ],
    solution: {
      "index.html": page("Home", '<h1>Home</h1>\n<a href="about.html">About</a>'),
      "about.html": page("About", '<h1>About</h1>\n<a href="index.html">Home</a>'),
    },
    commonMistakes: ["Linking with a folder that does not exist", "A link to the wrong file"],
  },
  "html-13-medium": {
    hiddenChecks: [
      onPage("contact.html", text("h1", "Contact's heading", "Contact")),
      onPage(
        "contact.html",
        exists("nav a[href='contact.html'][aria-current='page']", "Contact marks itself"),
      ),
      onPage("courses.html", count("[aria-current='page']", "One current link on courses", 1, 1)),
      onPage("courses.html", text("h1", "Courses' heading", "Courses")),
      count("[aria-current='page']", "One current link on home", 1, 1),
    ],
    solution: {
      "index.html": page("Home", `${navOf("index.html", SITE)}\n<h1>Home</h1>`),
      "courses.html": page("Courses", `${navOf("courses.html", SITE)}\n<h1>Courses</h1>`),
      "contact.html": page("Contact", `${navOf("contact.html", SITE)}\n<h1>Contact</h1>`),
    },
    commonMistakes: ["aria-current on every link", "A different order of links on each page"],
  },
  "html-13-hard": {
    hiddenChecks: [
      onPage("courses/html.html", text("h1", "The HTML page's heading", "HTML")),
      onPage("courses/css.html", text("h1", "The CSS page's heading", "CSS")),
      onPage("contact.html", text("h1", "Contact's heading", "Contact")),
      text("h1", "Home's heading", "Witness"),
      onPage(
        "courses/css.html",
        attr("nav a[href='../contact.html']", "href", "The contact link goes up a folder"),
      ),
      onPage("contact.html", exists("form label[for='email']", "The email has a label")),
      onPage("contact.html", count("form button", "A button", 1, 1)),
    ],
    solution: {
      "index.html": page("Witness", `${fourNav("index.html", false)}\n<h1>Witness</h1>`),
      "contact.html": page(
        "Contact",
        `${fourNav("contact.html", false)}\n<h1>Contact</h1>\n<form>\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required />\n  <button type="submit">Send</button>\n</form>`,
      ),
      "courses/html.html": page("HTML", `${fourNav("courses/html.html", true)}\n<h1>HTML</h1>`),
      "courses/css.html": page("CSS", `${fourNav("courses/css.html", true)}\n<h1>CSS</h1>`),
    },
    commonMistakes: ["A link without ../ from inside courses", "An email field with no label"],
  },
  "html-it-1": {
    hiddenChecks: [
      count("main", "One main", 1, 1),
      count("article h2", "Each article has an h2", 2, 2),
      order(["header", "main", "footer"], "The parts are in order"),
    ],
    solution: only(
      "Notice board",
      "<header>\n  <h1>Notice board</h1>\n</header>\n<main>\n  <article>\n    <h2>Exam dates</h2>\n    <p>Exams begin on the 5th.</p>\n  </article>\n  <article>\n    <h2>Sports day</h2>\n    <p>Sports day is on Friday.</p>\n  </article>\n</main>\n<footer>\n  <p>Principal's office</p>\n</footer>",
    ),
    commonMistakes: [],
  },
  "html-it-2": {
    hiddenChecks: [
      exists("input[type='password'][required]", "The password is required"),
      exists("form button", "There is a button"),
      text("form button", "The button says Log in", "Log in"),
    ],
    solution: only(
      "Log in",
      '<form>\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required />\n  <label for="password">Password</label>\n  <input id="password" name="password" type="password" minlength="6" required />\n  <button type="submit">Log in</button>\n</form>',
    ),
    commonMistakes: [],
  },
  "html-it-3": {
    hiddenChecks: [
      attr("iframe", "src", "The frame address", "https://example.com"),
      has("track", "default", "The captions are on"),
      attr("track", "label", "The track is labelled"),
    ],
    solution: only(
      "Talk",
      '<video controls width="480">\n  <source src="talk.mp4" type="video/mp4" />\n  <track kind="captions" src="talk.en.vtt" srclang="en" label="English" default />\n</video>\n<iframe src="https://example.com" title="An example page" loading="lazy"></iframe>',
    ),
    commonMistakes: [],
  },
  "html-it-4": {
    hiddenChecks: [
      exists("button", "The control is a button"),
      count("div", "The div is gone", 0, 0),
      count("img", "The picture is kept", 1, 1),
    ],
    solution: only(
      "Search",
      '<img src="map.png" alt="A map of the campus" />\n<label for="city">City</label>\n<input id="city" name="city" />\n<button type="button">Search</button>',
    ),
    commonMistakes: [],
  },
  "html-at-1": {
    hiddenChecks: [
      exists("head > meta[name='description']", "The description is in the head"),
      exists("head > link[rel='canonical']", "The canonical link is in the head"),
      exists("head > meta[property='og:title']", "The card title is in the head"),
    ],
    solution: only(
      "Hostel rules",
      "<h1>Hostel rules</h1>",
      '<meta name="description" content="The rules every hostel resident follows." />\n    <link rel="canonical" href="https://example.com/rules/" />\n    <meta property="og:title" content="Hostel rules" />',
    ),
    commonMistakes: [],
  },
  "html-at-2": {
    hiddenChecks: [
      attr("img", "alt", "The alt is kept"),
      attr("img", "src", "The src is kept"),
      exists("img[srcset*='400w'][srcset*='800w'][srcset*='1200w']", "All three sizes are listed"),
    ],
    solution: only(
      "Campus",
      '<img class="hero" src="hero-1200.jpg" srcset="hero-400.jpg 400w, hero-800.jpg 800w, hero-1200.jpg 1200w" sizes="100vw" alt="The campus" width="1200" height="600" fetchpriority="high" />',
    ),
    commonMistakes: [],
  },
  "html-at-3": {
    hiddenChecks: [
      attr("button", "type", "The button is a plain button", "button"),
      count("#links li", "The list is kept", 1, 1),
      has("#message", "aria-live", "The message is a live region"),
    ],
    solution: only(
      "Menu",
      '<button type="button" aria-expanded="false" aria-controls="links">Menu</button>\n<ul id="links" hidden>\n  <li><a href="index.html">Home</a></li>\n</ul>\n<p id="message" aria-live="polite"></p>',
    ),
    commonMistakes: [],
  },
  "html-at-4": {
    hiddenChecks: [
      text("h1", "Home's heading", "Home"),
      onPage("about.html", text("h1", "About's heading", "About")),
      onPage("about.html", attr("main", "id", "About's main has the id content", "content")),
      count("nav a", "Two links on home", 2, 2),
    ],
    solution: {
      "index.html": page(
        "Home",
        `<a href="#content">Skip to the content</a>\n${navOf("index.html", [
          ["index.html", "Home"],
          ["about.html", "About"],
        ])}\n<main id="content">\n  <h1>Home</h1>\n</main>`,
      ),
      "about.html": page(
        "About",
        `<a href="#content">Skip to the content</a>\n${navOf("about.html", [
          ["index.html", "Home"],
          ["about.html", "About"],
        ])}\n<main id="content">\n  <h1>About</h1>\n</main>`,
      ),
    },
    commonMistakes: [],
  },
};
