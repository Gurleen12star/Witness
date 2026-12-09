import type { Check, Task } from "@witness/shared";
import { attr, contains, count, exists, file, onPage, p, page, text } from "../helpers.js";

const only = (body: string, title = "Practice") => ({ "index.html": page(title, body) });

/** An attribute that must be there, even when its value is empty. */
export const has = (selector: string, name: string, label: string): Check => ({
  kind: "attr",
  selector,
  name,
  label,
  present: true,
});

type Spec = {
  id: string;
  title: string;
  statement: string[];
  starter: Task["starter"];
  checks: Check[];
  hints: [string, string, string];
  project?: string[];
};

const make = (spec: Spec): Task => {
  const parts = /^(html-(?:\d+|it|at))-(easy|medium|hard|\d)$/.exec(spec.id);
  const moduleId = parts?.[1] ?? "html-test";
  const isTest = /-(it|at)-/.test(spec.id);
  return {
    id: spec.id,
    moduleId: isTest ? "html-test" : moduleId,
    difficulty: isTest
      ? "medium"
      : (/-(easy|medium|hard)$/.exec(spec.id)?.[1] as Task["difficulty"]),
    title: spec.title,
    language: "html",
    statement: spec.statement.map(p),
    examples: [{ input: "", output: spec.title }],
    starter: spec.starter,
    visibleChecks: spec.checks,
    hints: isTest ? ["", "", ""] : spec.hints,
    flowchartRequired: false,
    ...(spec.project ? { project: { files: spec.project } } : {}),
  };
};

/** HTML, Intermediate and Advanced: three tasks per module (6 to 13), then test questions. */
export const htmlMoreTasks: Task[] = [
  /* ------------------------------------------------------------ Module 6 */
  make({
    id: "html-6-easy",
    title: "Name the landmarks",
    statement: [
      "This page is built from `div` elements, so a screen reader sees only boxes. Replace them so each part says what it is: `header` for the top, `nav` for the links (inside the header), `main` for the content and `footer` for the end.",
      "Keep all of the words and links.",
    ],
    starter: only(
      '<div class="top">\n  <h1>Campus Notes</h1>\n  <div class="links">\n    <a href="index.html">Home</a>\n    <a href="notes.html">Notes</a>\n  </div>\n</div>\n<div class="content">\n  <p>Notes from every lecture, written by students.</p>\n</div>\n<div class="bottom">\n  <p>Made at a college in Pune.</p>\n</div>',
      "Campus Notes",
    ),
    checks: [
      exists("body > header", "There is a header"),
      exists("header > nav", "The navigation is inside the header"),
      count("main", "One main", 1, 1),
      exists("body > footer", "There is a footer"),
    ],
    hints: [
      "Each div has a better word. Which element means the top of the page?",
      "The links go in a nav, and the nav goes inside the header.",
      "header (h1 and nav), main (the paragraph), footer (the last paragraph).",
    ],
  }),
  make({
    id: "html-6-medium",
    title: "A news page",
    statement: [
      "Write the body of a news page. It has a `header` with an `h1`, a `main` that holds **two** `article` elements (each with an `h2` and a paragraph) and an `aside` with an `h2` that says **Notices**, and a `footer`.",
    ],
    starter: only("<!-- Your code here -->", "Campus News"),
    checks: [
      count("main > article", "Two articles in main", 2, 2),
      count("article > h2", "Each article has an h2", 2, 2),
      exists("main > aside", "An aside inside main"),
      text("aside h2", "The aside says Notices", "Notices"),
      exists("body > footer", "A footer"),
    ],
    hints: [
      "Which element is a story that makes sense on its own?",
      "The aside sits next to the articles, inside main.",
      "header, then main with two articles and an aside, then footer.",
    ],
  }),
  make({
    id: "html-6-hard",
    title: "A course page",
    statement: [
      "Mark up a course page. Inside `main`, one `article` has a `header` with an `h2` (the course name), then two `section` elements, each with an `h3` (for example **Syllabus** and **Fees**) and a paragraph, then a `footer` with a paragraph.",
      "Next to the article, inside `main`, put an `aside` with a link to another course. The page also needs the usual `header` with the `h1` and the page `footer`.",
    ],
    starter: only("<!-- Your code here -->", "Course"),
    checks: [
      exists("main > article", "An article in main"),
      exists("article > header > h2", "The article's header holds its h2"),
      count("article > section", "Two sections in the article", 2, 2),
      count("section > h3", "Each section has an h3", 2, 2),
      exists("main > aside a[href]", "The aside has a link"),
    ],
    hints: [
      "The article is one thing; its sections are parts of it.",
      "A header and a footer can live inside an article, as well as on the page.",
      "article > header (h2), section × 2 (h3, p), footer. aside beside the article.",
    ],
  }),

  /* ------------------------------------------------------------ Module 7 */
  make({
    id: "html-7-easy",
    title: "A sign-up form that checks",
    statement: [
      "This form sends whatever is typed. Make the browser check it: the email must be an **email** and **required**; the password is **required** and needs at least **8** characters.",
    ],
    starter: only(
      '<form action="/signup" method="post">\n  <label for="email">Email</label>\n  <input id="email" name="email" />\n\n  <label for="password">Password</label>\n  <input id="password" name="password" type="password" />\n\n  <button type="submit">Sign up</button>\n</form>',
      "Sign up",
    ),
    checks: [
      exists("input#email[type='email']", "The email field is of type email"),
      exists("input#email[required]", "The email is required"),
      exists("input#password[required]", "The password is required"),
      attr("#password", "minlength", "The password needs 8 characters", "8"),
    ],
    hints: [
      "Two attributes on the email, and two on the password.",
      'type="email" and required; required and minlength.',
      'The password keeps type="password" and gets minlength="8" as well as required.',
    ],
  }),
  make({
    id: "html-7-medium",
    title: "Mobile number and age",
    statement: [
      'Add rules to the two fields. The mobile number is **required**, has `type="tel"`, the pattern `[0-9]{10}` and a `title` saying what is expected. The age is a **required** number from **16** to **60**.',
    ],
    starter: only(
      '<form>\n  <label for="phone">Mobile number</label>\n  <input id="phone" name="phone" />\n\n  <label for="age">Age</label>\n  <input id="age" name="age" />\n\n  <button>Send</button>\n</form>',
      "Details",
    ),
    checks: [
      attr("#phone", "pattern", "The number has the ten-digit pattern", "[0-9]{10}"),
      exists("#phone[required]", "The number is required"),
      exists("#age[type='number']", "The age is a number field"),
      attr("#age", "min", "The smallest age is 16", "16"),
      attr("#age", "max", "The largest age is 60", "60"),
    ],
    hints: [
      "pattern takes the description of the allowed shape.",
      'type="tel" for the phone, type="number" with min and max for the age.',
      'Phone: type="tel" pattern="[0-9]{10}" title="Ten digits" required. Age: type="number" min="16" max="60" required.',
    ],
  }),
  make({
    id: "html-7-hard",
    title: "A registration form",
    statement: [
      "Make this form refuse incomplete answers. The **pincode** is required and matches `[0-9]{6}` (with a `title`). The **course** list is required, so its first option must have an empty `value`. The three **year** radio buttons go in a `fieldset` with a `legend`, and one of them is required. The **terms** checkbox must be ticked.",
    ],
    starter: only(
      '<form>\n  <label for="pin">Pincode</label>\n  <input id="pin" name="pin" />\n\n  <label for="course">Course</label>\n  <select id="course" name="course">\n    <option>Choose a course</option>\n    <option value="cs">Computer science</option>\n    <option value="ee">Electronics</option>\n  </select>\n\n  <p>Year</p>\n  <label><input type="radio" name="year" value="1" /> First</label>\n  <label><input type="radio" name="year" value="2" /> Second</label>\n  <label><input type="radio" name="year" value="3" /> Third</label>\n\n  <label><input type="checkbox" name="terms" /> I agree to the rules</label>\n\n  <button>Register</button>\n</form>',
      "Register",
    ),
    checks: [
      attr("#pin", "pattern", "The pincode is six digits", "[0-9]{6}"),
      exists("#pin[required]", "The pincode is required"),
      exists("select#course[required] > option[value='']", "The first course option is empty"),
      exists("fieldset > legend", "The years are in a fieldset with a legend"),
      count("fieldset input[type='radio'][name='year']", "All three years are inside it", 3, 3),
      exists("input[type='checkbox'][required]", "The terms must be ticked"),
    ],
    hints: [
      "Each requirement is one attribute or one wrapper element.",
      'A required select needs value="" on the first option. Wrap the radios in fieldset, with a legend.',
      "required on #pin, #course, one radio and the checkbox; fieldset > legend Year around the radios.",
    ],
  }),

  /* ------------------------------------------------------------ Module 8 */
  make({
    id: "html-8-easy",
    title: "A lecture video",
    statement: [
      "Add a video to the page. It needs **controls** so the visitor can play it, a width of **480**, and one `source` for `lecture.mp4` with the type `video/mp4`.",
    ],
    starter: only("<!-- Your code here -->", "Lecture"),
    checks: [
      exists("video[controls]", "The video has controls"),
      exists("video > source[src='lecture.mp4'][type='video/mp4']", "The mp4 source has its type"),
    ],
    hints: [
      "Which element plays video, and which attribute adds the buttons?",
      "The file goes in a source inside the video, not in the video's own src.",
      '<video controls width="480"><source src="lecture.mp4" type="video/mp4" /></video>',
    ],
  }),
  make({
    id: "html-8-medium",
    title: "Captions for everyone",
    statement: [
      'This video can be played, but a deaf student cannot follow it. Add captions: a `track` of kind `captions` from `lecture.en.vtt`, with `srclang="en"`, the label **English**, and `default`.',
      'Also add the poster `poster.jpg`, and make it load only the length with `preload="metadata"`.',
    ],
    starter: only(
      '<video controls width="480">\n  <source src="lecture.mp4" type="video/mp4" />\n  Your browser cannot play this video.\n</video>',
      "Lecture",
    ),
    checks: [
      exists("video > track[kind='captions'][srclang='en']", "An English captions track"),
      attr("track", "src", "The captions come from lecture.en.vtt", "lecture.en.vtt"),
      has("track", "default", "The captions are on by default"),
      attr("video", "poster", "The poster is poster.jpg", "poster.jpg"),
      attr("video", "preload", "Only the length is loaded", "metadata"),
    ],
    hints: [
      "Captions go in a track inside the video.",
      "kind, src, srclang, label, and the word default.",
      '<track kind="captions" src="lecture.en.vtt" srclang="en" label="English" default />',
    ],
  }),
  make({
    id: "html-8-hard",
    title: "A page with sound, video and a map",
    statement: [
      "Build a page with three kinds of media. An **audio** player with controls and an mp3 `source` (`talk.mp3`, type `audio/mpeg`). The same lecture **video** with controls and an mp4 source.",
      'A **map** in an `iframe` from `https://www.openstreetmap.org/export/embed.html`: it needs a `title`, lazy loading, a `width` and `height`, and a `sandbox`. Under it, a link to the same address that opens in a new tab safely: `target="_blank"` and `rel="noopener"`.',
    ],
    starter: only("<!-- Your code here -->", "Media"),
    checks: [
      exists(
        "audio[controls] > source[type='audio/mpeg']",
        "Audio with controls and an mp3 source",
      ),
      exists("video[controls] > source[type='video/mp4']", "Video with controls and an mp4 source"),
      attr("iframe", "title", "The map has a title"),
      attr("iframe", "loading", "The map loads lazily", "lazy"),
      has("iframe", "sandbox", "The map is sandboxed"),
      exists("a[target='_blank'][rel~='noopener']", "The link opens a new tab safely"),
    ],
    hints: [
      "Three media elements, each with a source or src.",
      "An iframe without a title cannot be understood by a screen reader. Add sandbox to limit it.",
      'iframe: src, title="Map of the campus", loading="lazy", width, height, sandbox. Link: target="_blank" rel="noopener".',
    ],
  }),

  /* ------------------------------------------------------------ Module 9 */
  make({
    id: "html-9-easy",
    title: "Pictures and fields everyone can use",
    statement: [
      "A screen reader cannot use this page. Give the photo a description in `alt`, make the decorative divider silent with an empty `alt`, and join a `label` to each field (the inputs already have ids).",
    ],
    starter: only(
      '<img class="photo" src="topper.jpg" />\n<img class="divider" src="swirl.svg" />\n\n<form>\n  <input id="name" name="name" placeholder="Name" />\n  <input id="phone" name="phone" type="tel" placeholder="Mobile number" />\n</form>',
      "Toppers",
    ),
    checks: [
      attr("img.photo", "alt", "The photo is described"),
      exists("img.divider[alt='']", "The divider has an empty alt"),
      exists("label[for='name']", "The name has a label"),
      exists("label[for='phone']", "The number has a label"),
    ],
    hints: [
      "One image carries meaning, the other does not.",
      "A label's for must match the input's id.",
      'alt="Asha holding the gold medal" on the photo; alt="" on the divider; two labels.',
    ],
  }),
  make({
    id: "html-9-medium",
    title: "Real buttons, real links",
    statement: [
      'Fix three problems. The **Save** box is a `div`, which a keyboard cannot use: make it a `button` with `type="button"`. The two links say **click here** and **read more**: change their words so each makes sense alone. The first goes to `fees.html` (say the word *fee*), the second to `rules.html` (say the word *rules*).',
    ],
    starter: only(
      '<div class="btn">Save</div>\n\n<p>Find out about the <a href="fees.html">click here</a>.</p>\n<p>Please follow the hostel <a href="rules.html">read more</a>.</p>',
      "Hostel",
    ),
    checks: [
      attr("button", "type", "A real button, set to type button", "button"),
      count("div.btn", "The clickable div is gone", 0, 0),
      contains("a[href='fees.html']", "The first link mentions the fee", "fee"),
      contains("a[href='rules.html']", "The second link mentions the rules", "rules"),
    ],
    hints: [
      "Which element is built for doing something?",
      "Read the link on its own, out of the sentence. Does it say where it goes?",
      'button type="button" Save. Links: "fee structure" and "hostel rules".',
    ],
  }),
  make({
    id: "html-9-hard",
    title: "A table and a skip link",
    statement: [
      "Make this page work for a screen reader and a keyboard. Add a **skip link** as the first thing in the body, pointing to `#content`, and give `main` the id `content`.",
      'Give the table a `caption` (it says what the table is), and make the headings real: each column heading is a `th` with `scope="col"` (in `thead`), and each student\'s name is a `th` with `scope="row"`.',
    ],
    starter: only(
      '<nav><a href="index.html">Home</a><a href="marks.html">Marks</a></nav>\n<main>\n  <h1>Marks</h1>\n  <table>\n    <thead>\n      <tr><td>Student</td><td>Maths</td><td>Physics</td></tr>\n    </thead>\n    <tbody>\n      <tr><td>Asha</td><td>82</td><td>75</td></tr>\n      <tr><td>Ravi</td><td>67</td><td>71</td></tr>\n      <tr><td>Meena</td><td>91</td><td>88</td></tr>\n    </tbody>\n  </table>\n</main>',
      "Marks",
    ),
    checks: [
      exists("body > a[href='#content']", "A skip link in the body"),
      attr("main", "id", "main has the id content", "content"),
      exists("table > caption", "The table has a caption"),
      count("thead th[scope='col']", "Three column headings", 3, 3),
      count("tbody th[scope='row']", "Three row headings", 3, 3),
    ],
    hints: [
      "The skip link must come before the navigation.",
      "Headings in a table are th, not td. scope says whether it heads a column or a row.",
      'a href="#content" first; main id="content"; caption; th scope="col" ×3; th scope="row" for each name.',
    ],
  }),

  /* ------------------------------------------------------------ Module 10 */
  make({
    id: "html-10-easy",
    title: "What a search result shows",
    statement: [
      "Make this page ready for search. The `title` should be **Learn HTML free | Witness**. Add a `meta` description (any helpful sentence) and a canonical link to `https://witness.example/html/`.",
    ],
    starter: only("<h1>Learn HTML</h1>\n<p>Short lessons and practice.</p>", "HTML"),
    checks: [
      text("title", "The title is right", "Learn HTML free | Witness"),
      attr("head > meta[name='description']", "content", "There is a description"),
      attr(
        "head > link[rel='canonical']",
        "href",
        "The canonical link",
        "https://witness.example/html/",
      ),
    ],
    hints: [
      "All three go in the head.",
      'meta needs name="description" and content. The canonical is a link with rel.',
      '<meta name="description" content="..." /> and <link rel="canonical" href="https://witness.example/html/" />',
    ],
  }),
  make({
    id: "html-10-medium",
    title: "A preview card for sharing",
    statement: [
      "When this page is shared, the app should show a card. Add Open Graph tags in the head: `og:title` (**Learn HTML free**), `og:description` (any sentence), `og:image` (`https://witness.example/cover.png`) and `og:url` (`https://witness.example/html/`). Add `twitter:card` with `summary_large_image`.",
    ],
    starter: only("<h1>Learn HTML</h1>", "Learn HTML free"),
    checks: [
      attr("meta[property='og:title']", "content", "The card title", "Learn HTML free"),
      attr("meta[property='og:description']", "content", "The card text"),
      attr(
        "meta[property='og:image']",
        "content",
        "The card picture",
        "https://witness.example/cover.png",
      ),
      attr(
        "meta[property='og:url']",
        "content",
        "The card address",
        "https://witness.example/html/",
      ),
      attr("meta[name='twitter:card']", "content", "A large card", "summary_large_image"),
    ],
    hints: [
      "These use the property attribute, not name (except twitter:card).",
      '<meta property="og:title" content="..." />',
      "Five meta tags in the head. The image address must be the full https address.",
    ],
  }),
  make({
    id: "html-10-hard",
    title: "Describe a course for search engines",
    statement: [
      "Add structured data to the head: a `script` of type `application/ld+json` that holds JSON describing the page. It has `@context` (`https://schema.org`), an `@type` of `Course`, and a `name` of **HTML for beginners**.",
      "Also make the page easy to find: a `title`, and a description that is at most 160 characters long.",
    ],
    starter: only("<h1>HTML for beginners</h1>", "HTML for beginners"),
    checks: [
      exists("script[type='application/ld+json']", "A JSON-LD script"),
      contains("script[type='application/ld+json']", "It says the type is Course", "Course"),
      contains(
        "script[type='application/ld+json']",
        "It has the course name",
        "HTML for beginners",
      ),
      contains("script[type='application/ld+json']", "It has a context", "schema.org"),
      attr("meta[name='description']", "content", "There is a description"),
    ],
    hints: [
      "Structured data is JSON inside a script that has a special type.",
      'The type is "application/ld+json". The text inside is JSON with double quotes.',
      '{ "@context": "https://schema.org", "@type": "Course", "name": "HTML for beginners" }',
    ],
  }),

  /* ------------------------------------------------------------ Module 11 */
  make({
    id: "html-11-easy",
    title: "Images that keep the layout still",
    statement: [
      'Three images, and the page jumps as they load. Give **every** image a `width` and a `height`. The two gallery pictures load late (`loading="lazy"`). The hero is the first thing visitors see: it must **not** be lazy, and it gets `fetchpriority="high"`.',
    ],
    starter: only(
      '<img class="hero" src="gate.jpg" alt="The college gate" />\n<div class="gallery">\n  <img src="lab.jpg" alt="The computer lab" />\n  <img src="library.jpg" alt="The library" />\n</div>',
      "Campus",
    ),
    checks: [
      count("img[width][height]", "Every image has a size", 3, 3),
      count("img[loading='lazy']", "Two lazy images", 2, 2),
      attr("img.hero", "fetchpriority", "The hero is high priority", "high"),
      count("img.hero[loading]", "The hero is not lazy", 0, 0),
    ],
    hints: [
      "One attribute for the size problem, one for the loading problem.",
      "The hero should load at once; the others can wait.",
      'Every img: width and height. gallery: loading="lazy". hero: fetchpriority="high".',
    ],
  }),
  make({
    id: "html-11-medium",
    title: "Three sizes of one photo",
    statement: [
      'Phones download the same 1600-pixel photo as monitors. Give the photo three files with `srcset`: `photo-400.jpg` (400w), `photo-800.jpg` (800w) and `photo-1600.jpg` (1600w). Add `sizes="(min-width: 800px) 800px, 100vw"`. Keep the `alt`.',
    ],
    starter: only(
      '<img src="photo-800.jpg" alt="Students at the hackathon" width="800" height="533" />',
      "Hackathon",
    ),
    checks: [
      exists("img[srcset*='photo-400.jpg 400w']", "The 400w file is listed"),
      exists("img[srcset*='photo-800.jpg 800w']", "The 800w file is listed"),
      exists("img[srcset*='photo-1600.jpg 1600w']", "The 1600w file is listed"),
      attr("img", "sizes", "The sizes", "(min-width: 800px) 800px, 100vw"),
    ],
    hints: [
      "srcset is a list, with commas between files.",
      "Each file is its address, a space, then its width with w.",
      'srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"',
    ],
  }),
  make({
    id: "html-11-hard",
    title: "WebP with a fallback",
    statement: [
      'Offer the smaller WebP picture where the browser can use it, and JPEG where it cannot. Wrap the image in a `picture`: first a `source` with `srcset="photo.webp"` and `type="image/webp"`, then the `img` (`photo.jpg`) with its `alt`, `width` and `height`.',
      "Also stop the script blocking the page: make it `defer`.",
    ],
    starter: only(
      '<img src="photo.jpg" alt="Students at the hackathon" width="800" height="533" />\n<script src="app.js"></script>',
      "Hackathon",
    ),
    checks: [
      exists("picture > source[type='image/webp'][srcset='photo.webp']", "A WebP source"),
      exists("picture > img[alt][width][height]", "The img inside has alt, width and height"),
      has("script[src='app.js']", "defer", "The script is deferred"),
    ],
    hints: [
      "The picture holds the choices; the img is the last one and the fallback.",
      "The source comes before the img. Put alt on the img, not the source.",
      '<picture><source srcset="photo.webp" type="image/webp" /><img src="photo.jpg" alt="..." width="800" height="533" /></picture>',
    ],
  }),

  /* ------------------------------------------------------------ Module 12 */
  make({
    id: "html-12-easy",
    title: "Name the icon buttons",
    statement: [
      'Two buttons show only an icon, so a screen reader says just "button". Give each a name with `aria-label`: **Close** for the ✕ and **Open the menu** for the ☰.',
    ],
    starter: only(
      '<button type="button" class="close">✕</button>\n<button type="button" class="menu">☰</button>',
      "Icons",
    ),
    checks: [
      attr("button.close", "aria-label", "The close button is named", "Close"),
      attr("button.menu", "aria-label", "The menu button is named", "Open the menu"),
    ],
    hints: [
      "ARIA attributes start with aria-.",
      "The name goes on the button, not in it.",
      'aria-label="Close" on one, aria-label="Open the menu" on the other.',
    ],
  }),
  make({
    id: "html-12-medium",
    title: "A disclosure button",
    statement: [
      'The answer is shown to everyone, and the button says nothing about it. Hide the answer with `hidden`, and tell assistive technology about the button: `aria-expanded="false"` and `aria-controls="answer"`.',
    ],
    starter: only(
      '<button type="button">What is the fee?</button>\n<div id="answer">\n  <p>The fee is due on the first of the month.</p>\n</div>',
      "Fees",
    ),
    checks: [
      attr("button", "aria-expanded", "The button says it is closed", "false"),
      attr("button", "aria-controls", "The button names what it opens", "answer"),
      has("#answer", "hidden", "The answer is hidden"),
    ],
    hints: [
      "The button needs two attributes, and the answer one.",
      "aria-controls holds the id of the region.",
      '<button type="button" aria-expanded="false" aria-controls="answer"> and <div id="answer" hidden>.',
    ],
  }),
  make({
    id: "html-12-hard",
    title: "A named nav and a status message",
    statement: [
      'Fix four things. The `nav` needs the name **Main** (`aria-label`). The link to the page you are on (**Home**) gets `aria-current="page"`, and no other link has it. The `p` with the id `status` is read out when it changes: it has `role="status"` and `aria-live="polite"`. And remove the `tabindex="5"`, which scrambles the Tab order.',
    ],
    starter: only(
      '<nav>\n  <a href="index.html">Home</a>\n  <a href="notes.html">Notes</a>\n</nav>\n<main>\n  <div class="card" tabindex="5">Today\'s notice</div>\n  <button type="button">Save</button>\n  <p id="status"></p>\n</main>',
      "Notes",
    ),
    checks: [
      attr("nav", "aria-label", "The nav is named Main", "Main"),
      count("[aria-current='page']", "One current page", 1, 1),
      exists("#status[role='status'][aria-live='polite']", "The status is a live region"),
      exists("main .card:not([tabindex])", "The card has no tabindex"),
    ],
    hints: [
      "Four small changes, each an attribute.",
      "aria-current goes on the Home link only.",
      'nav aria-label="Main"; Home aria-current="page"; #status role="status" aria-live="polite"; delete tabindex.',
    ],
  }),

  /* ------------------------------------------------------------ Module 13 */
  make({
    id: "html-13-easy",
    title: "Two pages that link to each other",
    statement: [
      "Make a tiny site yourself. Press **New file** to make each file.",
      "`index.html`: a complete page with the heading **Home** and a link to `about.html`. `about.html`: a complete page with the heading **About** and a link back to `index.html`.",
    ],
    starter: {},
    project: ["index.html", "about.html"],
    checks: [
      file("index.html", "There is a home page"),
      file("about.html", "There is an about page"),
      text("h1", "Home's heading says Home", "Home"),
      onPage("about.html", text("h1", "About's heading says About", "About")),
      attr("a[href='about.html']", "href", "Home links to about"),
      onPage("about.html", attr("a[href='index.html']", "href", "About links home")),
    ],
    hints: [
      "Make index.html first, with the boilerplate, then about.html.",
      "Both pages are in the same folder, so the link is just the file name.",
      '<a href="about.html">About</a> on the home page; <a href="index.html">Home</a> on the about page.',
    ],
  }),
  make({
    id: "html-13-medium",
    title: "A site with a shared navigation",
    statement: [
      "Build three pages: `index.html` (heading **Home**), `courses.html` (**Courses**) and `contact.html` (**Contact**). Each page has a `nav` with the same three links, in the same order: Home, Courses, Contact.",
      'On every page, the link to that page has `aria-current="page"`.',
    ],
    starter: {},
    project: ["index.html", "courses.html", "contact.html"],
    checks: [
      file("index.html", "There is a home page"),
      file("courses.html", "There is a courses page"),
      file("contact.html", "There is a contact page"),
      count("nav a", "Home has three links", 3, 3),
      onPage("courses.html", count("nav a", "Courses has three links", 3, 3)),
      onPage("contact.html", count("nav a", "Contact has three links", 3, 3)),
      attr("nav a[href='index.html']", "aria-current", "Home marks itself", "page"),
      onPage(
        "courses.html",
        attr("nav a[href='courses.html']", "aria-current", "Courses marks itself", "page"),
      ),
    ],
    hints: [
      "Copy the nav from page to page, and change which link is current.",
      "Only one link on each page has aria-current.",
      'index: Home has aria-current="page"; courses: Courses has it; contact: Contact has it.',
    ],
  }),
  make({
    id: "html-13-hard",
    title: "A course site with folders",
    statement: [
      "Build a four-page site. `index.html` (heading **Witness**), `contact.html` (**Contact**, with a form), and a `courses` folder with `html.html` (**HTML**) and `css.html` (**CSS**).",
      'Every page has a `nav` with links to all four pages (mind the `../` from inside `courses`), and the current page\'s link has `aria-current="page"`. The contact form has a labelled, required email field and a **Send** button.',
    ],
    starter: {},
    project: ["index.html", "contact.html", "courses/html.html", "courses/css.html"],
    checks: [
      file("index.html", "There is a home page"),
      file("contact.html", "There is a contact page"),
      file("courses/html.html", "There is courses/html.html"),
      file("courses/css.html", "There is courses/css.html"),
      attr("nav a[href='courses/html.html']", "href", "Home links to the HTML course"),
      onPage(
        "courses/html.html",
        attr("nav a[href='../index.html']", "href", "The course links home"),
      ),
      onPage(
        "courses/css.html",
        exists("nav a[aria-current='page'][href$='css.html']", "The CSS page marks itself"),
      ),
      onPage("contact.html", exists("form input[type='email'][required]", "A required email")),
    ],
    hints: [
      "From inside courses/, the other pages are one folder up, and the sibling course is just its name.",
      "Links from courses/html.html: ../index.html, html.html, css.html, ../contact.html.",
      "Mark the current page in each nav, and give the email an id with a matching label.",
    ],
  }),

  /* ------------------------------------------------------------ Test questions */
  make({
    id: "html-it-1",
    title: "A school notice",
    statement: [
      "Write a page for a school notice with the right landmarks: a `header` with the `h1` **Notice board**, a `main` with two `article` elements (each with an `h2` and a paragraph), and a `footer`.",
    ],
    starter: only("<!-- Your code here -->", "Notice board"),
    checks: [
      text("header h1", "The heading says Notice board", "Notice board"),
      count("main > article", "Two articles", 2, 2),
      exists("body > footer", "A footer"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-it-2",
    title: "A login form",
    statement: [
      "Write a login form with a labelled **email** (required, type email) and a labelled **password** (required, at least 6 characters), and a **Log in** button.",
    ],
    starter: only("<!-- Your code here -->", "Log in"),
    checks: [
      exists("input[type='email'][required]", "A required email"),
      attr("input[type='password']", "minlength", "Six characters at least", "6"),
      count("label[for]", "Both fields have a label", 2, 2),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-it-3",
    title: "A caption for the lecture",
    statement: [
      "Write a page with a `video` that has controls, an mp4 source (`talk.mp4`), and English captions from `talk.en.vtt`. Below it, an `iframe` with the `src` `https://example.com`, a `title`, and lazy loading.",
    ],
    starter: only("<!-- Your code here -->", "Talk"),
    checks: [
      exists("video[controls] > source[src='talk.mp4']", "A video with controls and a source"),
      exists("video > track[kind='captions'][src='talk.en.vtt'][srclang='en']", "English captions"),
      attr("iframe", "title", "The frame has a title"),
      attr("iframe", "loading", "The frame loads lazily", "lazy"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-it-4",
    title: "Fix an inaccessible page",
    statement: [
      "Fix the page: describe the picture, join the label to the field, and make the clickable `div` a real button.",
    ],
    starter: only(
      '<img src="map.png" />\n<input id="city" name="city" />\n<div class="go">Search</div>',
      "Search",
    ),
    checks: [
      attr("img", "alt", "The picture is described"),
      exists("label[for='city']", "The field has a label"),
      exists("button", "A real button"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-at-1",
    title: "Head for search and sharing",
    statement: [
      "Make this page ready to be found and shared: the title **Hostel rules**, a description, a canonical link to `https://example.com/rules/`, and an `og:title` that says **Hostel rules**.",
    ],
    starter: only("<h1>Hostel rules</h1>", "Rules"),
    checks: [
      text("title", "The title says Hostel rules", "Hostel rules"),
      attr("meta[name='description']", "content", "A description"),
      attr("link[rel='canonical']", "href", "The canonical link", "https://example.com/rules/"),
      attr("meta[property='og:title']", "content", "The card title", "Hostel rules"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-at-2",
    title: "A fast hero image",
    statement: [
      "This is the main picture of the page, and it is the first thing seen. Give it a `width` of 1200 and a `height` of 600, make it high priority (`fetchpriority`), keep it from being lazy, and give it three sizes with `srcset` (400w, 800w, 1200w).",
    ],
    starter: only(
      '<img class="hero" src="hero-1200.jpg" alt="The campus" loading="lazy" />',
      "Campus",
    ),
    checks: [
      attr("img", "width", "A width", "1200"),
      attr("img", "height", "A height", "600"),
      attr("img", "fetchpriority", "High priority", "high"),
      count("img[loading='lazy']", "It is not lazy", 0, 0),
      attr("img", "srcset", "Three sizes"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-at-3",
    title: "An open and close button",
    statement: [
      "Make a button, **Menu**, that controls the `ul` with the id `links`. The list is hidden at first, and the button says so for assistive technology. Add a status paragraph with the id `message` that is announced politely.",
    ],
    starter: only(
      '<button type="button">Menu</button>\n<ul id="links">\n  <li><a href="index.html">Home</a></li>\n</ul>\n<p id="message"></p>',
      "Menu",
    ),
    checks: [
      attr("button", "aria-expanded", "The button says it is closed", "false"),
      attr("button", "aria-controls", "It controls the list", "links"),
      has("#links", "hidden", "The list is hidden"),
      attr("#message", "aria-live", "The message is announced", "polite"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "html-at-4",
    title: "Two pages with a skip link",
    statement: [
      "Make two pages. `index.html` (heading **Home**) and `about.html` (heading **About**). Each page starts with a skip link to `#content`, has a `nav` linking to both pages with the current one marked, and a `main` with the id `content`.",
    ],
    starter: {},
    project: ["index.html", "about.html"],
    checks: [
      file("index.html", "There is a home page"),
      file("about.html", "There is an about page"),
      exists("body > a[href='#content']", "Home has a skip link"),
      onPage("about.html", exists("body > a[href='#content']", "About has a skip link")),
      attr("main", "id", "Home's main has the id content", "content"),
      onPage(
        "about.html",
        exists("nav a[aria-current='page'][href$='about.html']", "About marks itself"),
      ),
    ],
    hints: ["", "", ""],
  }),
];
