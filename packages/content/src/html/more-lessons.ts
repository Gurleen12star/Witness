import type { Lesson } from "@witness/shared";
import { check, html, list, p, tip, warn } from "../helpers.js";

/** HTML, Intermediate and Advanced: the lessons of modules 6 to 13. */
export const htmlMoreLessons: Lesson[] = [
  /* ------------------------------------------------------- Module 6: semantic layout */
  {
    id: "html-6-1",
    title: "Landmarks: header, nav, main and footer",
    minutes: 10,
    blocks: [
      p(
        "You can build a whole page from `div` elements, and it will look right. But a `div` says nothing about what it holds. A screen reader, a search engine and the next developer all see the same thing: boxes.",
      ),
      p(
        "**Semantic** elements say what a part of the page is. Four of them mark out almost every page, and they are called **landmarks** because a screen-reader user can jump straight to them.",
      ),
      html(
        '<header>\n  <h1>Campus Notes</h1>\n  <nav>\n    <a href="index.html">Home</a>\n    <a href="about.html">About</a>\n  </nav>\n</header>\n<main>\n  <p>The one thing this page is about.</p>\n</main>\n<footer>\n  <p>Made at a college in Pune.</p>\n</footer>',
        "The four landmarks of a page",
      ),
      list([
        "`header`: the introduction at the top: a logo, the site name, often the navigation.",
        "`nav`: a block of links that moves around the site.",
        "`main`: the heart of the page. There is **one** `main` on a page, and it is not inside a `header` or `footer`.",
        "`footer`: the end: copyright, contact, small links.",
      ]),
      tip(
        "Ask what the content *is*, not how it should look. Looks come from CSS. A `nav` can be a row, a column or a hamburger menu.",
      ),
      {
        type: "tryit",
        language: "html",
        code: "<header><h1>My site</h1></header>\n<main><p>Welcome.</p></main>\n<footer><p>Thanks for visiting.</p></footer>",
        prompt: "Add a `nav` with two links inside the header.",
      },
      check(
        "html-6-1-a",
        "How many `main` elements should a page have?",
        ["None", "Exactly one", "One per section", "As many as you like"],
        1,
        "`main` marks the one central area of the page, so a page has just one.",
      ),
      check(
        "html-6-1-b",
        "Which element groups the links that move around the site?",
        ["header", "main", "nav", "footer"],
        2,
        "`nav` is for the main navigation links.",
      ),
    ],
    practice: {
      goal: "Build a page with a header, a nav with two links, a main with one paragraph, and a footer.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-6-2",
    title: "section, article and aside",
    minutes: 10,
    blocks: [
      p(
        "Inside `main` you group content. Three elements cover most cases, and the difference between them is about **meaning**.",
      ),
      list([
        "`article` is a piece that makes sense on its own, if you copied it somewhere else: a blog post, a news story, a product card, a comment.",
        "`section` is a themed part of a larger whole, and it almost always starts with a heading: *Syllabus*, *Fees*, *Contact*.",
        "`aside` is related to the content but not part of the main flow: a side note, a related link, an advert.",
      ]),
      html(
        "<main>\n  <article>\n    <h2>Hostel food survey</h2>\n    <section>\n      <h3>What we asked</h3>\n      <p>Forty students rated the mess.</p>\n    </section>\n    <section>\n      <h3>What we found</h3>\n      <p>Breakfast is rated best.</p>\n    </section>\n  </article>\n  <aside>\n    <h2>Related</h2>\n    <p>Read last year's survey.</p>\n  </aside>\n</main>",
        "An article with sections, and an aside beside it",
      ),
      warn(
        "Do not use `section` just to get a box to style. If there is no heading for it, a `div` is the honest element.",
      ),
      p(
        'When these elements do not fit, `div` is still right. It means "a box for styling, with no meaning". The aim is not to remove every `div`, only to stop using it where a better word exists.',
      ),
      check(
        "html-6-2-a",
        "A blog post that would make sense on another site belongs in:",
        ["section", "article", "aside", "nav"],
        1,
        "An `article` stands on its own and could be shared or syndicated.",
      ),
      check(
        "html-6-2-b",
        "What should a `section` almost always have?",
        ["A class", "An id", "A heading", "A link"],
        2,
        "A section is a themed group, and its heading says what the theme is.",
      ),
    ],
    practice: {
      goal: "Put an article with a heading and two sections inside main, and an aside next to it.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 7: forms that check */
  {
    id: "html-7-1",
    title: "Let the browser check the input",
    minutes: 12,
    blocks: [
      p(
        "A form that accepts anything gives you messy data. Browsers can check input **before** it is sent, with no JavaScript, if you describe what is allowed. When a value is not allowed, the browser stops the submit and shows a message.",
      ),
      html(
        '<form>\n  <label for="email">Email</label>\n  <input id="email" name="email" type="email" required />\n\n  <label for="password">Password</label>\n  <input id="password" name="password" type="password" minlength="8" required />\n\n  <button type="submit">Sign up</button>\n</form>',
        "A form that checks two fields",
      ),
      list([
        "`required`: the field cannot be empty.",
        '`type="email"`, `type="url"`, `type="number"`: the value must look like one.',
        "`minlength` and `maxlength`: the least and most characters in text.",
        "`min` and `max`: the smallest and biggest allowed number or date.",
      ]),
      warn(
        "Browser checks are for **helping the visitor**. Anyone can skip them, so a server must check the same things again. You will do that in the Node course.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<form>\n  <label for="name">Name</label>\n  <input id="name" name="name" required />\n  <button>Send</button>\n</form>',
        prompt: 'Press Send with the box empty, then add minlength="3" and try "Al".',
      },
      check(
        "html-7-1-a",
        "Which attribute stops a form being sent with an empty field?",
        ["needed", "required", "notempty", "minlength"],
        1,
        "`required` makes the browser refuse an empty value.",
      ),
      check(
        "html-7-1-b",
        "Why must a server check the data again?",
        [
          "Browsers cannot check anything",
          "Anyone can skip the browser's checks",
          "Servers are faster",
          "It is a rule of HTML",
        ],
        1,
        "The browser's checks run on the visitor's machine, where they can be bypassed.",
      ),
    ],
    practice: {
      goal: "Make a sign-up form with a required email and a password of at least 8 characters.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-7-2",
    title: "Patterns, ranges and choices",
    minutes: 12,
    blocks: [
      p(
        'Some rules are more particular than "an email". `pattern` takes a **regular expression**, a short description of the allowed shape, and the value must match all of it.',
      ),
      html(
        '<label for="pin">Pincode</label>\n<input id="pin" name="pin" inputmode="numeric" pattern="[0-9]{6}"\n  title="Six digits, like 411001" required />',
        "Exactly six digits",
      ),
      p(
        "`[0-9]` means one digit and `{6}` means six of them. The `title` is shown inside the browser's message, so use it to say what is expected in words a person would use.",
      ),
      html(
        '<label for="age">Age</label>\n<input id="age" name="age" type="number" min="16" max="60" step="1" />\n\n<label for="course">Course</label>\n<select id="course" name="course" required>\n  <option value="">Choose one</option>\n  <option value="cs">Computer science</option>\n  <option value="ee">Electronics</option>\n</select>',
        "A number in a range, and a choice that must be made",
      ),
      list([
        'A `select` that must be answered needs its first option to have `value=""`. Otherwise "Choose one" counts as an answer.',
        "A group of radio buttons shares one `name`, and goes in a `fieldset` with a `legend` that asks the question.",
        'A checkbox with `required` must be ticked: right for "I agree".',
      ]),
      check(
        "html-7-2-a",
        'What does `pattern="[0-9]{6}"` allow?',
        ["Any six characters", "Exactly six digits", "Up to six digits", "A number below 6"],
        1,
        "`[0-9]` is a digit and `{6}` is exactly six of them.",
      ),
      check(
        "html-7-2-b",
        'A required `select` has a first option "Choose one". What should its value be?',
        ["choose", "0", "An empty string", "It needs no value"],
        2,
        "An empty value counts as no answer, so `required` makes the visitor choose.",
      ),
    ],
    practice: {
      goal: "Add a six-digit pincode field, an age from 16 to 60, and a required course choice.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 8: media */
  {
    id: "html-8-1",
    title: "Audio and video",
    minutes: 10,
    blocks: [
      p(
        "`video` and `audio` play media with no plug-in. Without the `controls` attribute the player has no buttons, and the visitor cannot start it.",
      ),
      html(
        '<video controls width="480" poster="lecture.jpg" preload="metadata">\n  <source src="lecture.webm" type="video/webm" />\n  <source src="lecture.mp4" type="video/mp4" />\n  <track kind="captions" src="lecture.en.vtt" srclang="en" label="English" default />\n  Your browser cannot play this video.\n</video>',
        "A video with two formats and captions",
      ),
      list([
        "`source` elements list formats. The browser plays the first one it understands, and `type` lets it skip the rest without downloading.",
        '`poster` is the picture shown before play. `preload="metadata"` fetches only the length and size.',
        '`track` adds captions. Many people watch with sound off, and deaf people need them: add `kind="captions"`, `srclang` and a `label`.',
        "Text inside the element is the fallback for a browser that cannot play it.",
      ]),
      warn(
        "Avoid `autoplay`. Sound that starts by itself surprises people, and browsers block it anyway unless the video is muted.",
      ),
      check(
        "html-8-1-a",
        "What does a visitor miss if a `video` has no `controls`?",
        ["The sound", "The buttons to play and pause", "The poster", "The captions"],
        1,
        "`controls` adds the play, pause and volume buttons.",
      ),
      check(
        "html-8-1-b",
        "Which element adds captions?",
        ["caption", "subtitle", "track", "source"],
        2,
        '`track` with `kind="captions"` points to a captions file.',
      ),
    ],
    practice: {
      goal: "Add a video with controls, an mp4 source, and an English captions track.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-8-2",
    title: "Embeds with iframe",
    minutes: 10,
    blocks: [
      p(
        "An `iframe` shows another page inside yours: a map, a video from a streaming site, a form. It is powerful, because you are placing someone else's page on your own.",
      ),
      html(
        '<iframe\n  src="https://www.openstreetmap.org/export/embed.html"\n  title="Map of the campus"\n  width="600"\n  height="400"\n  loading="lazy"\n  sandbox="allow-scripts allow-same-origin"\n></iframe>',
        "An embedded map, with the attributes that matter",
      ),
      list([
        "`title` is **required** in practice: it is the only thing a screen reader announces for the frame.",
        '`loading="lazy"` waits until the frame is near the screen, so it does not slow the first view.',
        "`sandbox` takes away powers the embedded page does not need: forms, pop-ups, scripts. Then you add back only what it needs.",
        "`width` and `height` reserve the space, so the page does not jump when it loads.",
      ]),
      tip(
        "Many sites forbid being embedded and will show an error in the frame. That is their choice. A plain link to the page always works.",
      ),
      check(
        "html-8-2-a",
        "What does a screen reader announce for an `iframe`?",
        ["Its src", "Its title", "Its width", "Nothing"],
        1,
        "The `title` is how a frame is named, so every `iframe` needs one.",
      ),
      check(
        "html-8-2-b",
        "What does `sandbox` do?",
        [
          "Makes it load faster",
          "Limits what the embedded page may do",
          "Hides the frame",
          "Allows any script",
        ],
        1,
        "`sandbox` restricts the embedded page, and you allow back only what it needs.",
      ),
    ],
    practice: {
      goal: "Embed a page with a title, lazy loading, and a sandbox.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 9: accessible pages */
  {
    id: "html-9-1",
    title: "Text for images, labels for fields",
    minutes: 10,
    blocks: [
      p(
        "About one in ten people use the web in a way you might not: a screen reader, a keyboard only, a big font, or a slow phone. Good HTML works for all of them without extra effort, if you use the right elements.",
      ),
      p(
        '**Images.** Every `img` needs an `alt`. If the picture carries meaning, describe what it shows. If it is only decoration, write `alt=""` (empty), so a screen reader skips it.',
      ),
      html(
        '<img src="topper.jpg" alt="Asha holding the gold medal" />\n<img src="swirl.svg" alt="" />',
        "A meaningful picture, and a decorative one",
      ),
      p(
        "**Fields.** Every input needs a `label` joined to it, by matching `for` with the field's `id`. Placeholder text is not a label: it vanishes as soon as the visitor types.",
      ),
      html(
        '<label for="phone">Mobile number</label>\n<input id="phone" name="phone" type="tel" />',
        "A label that goes with its field",
      ),
      tip(
        "A good label also makes the click area bigger: clicking the words focuses the field. That helps everyone, especially on a phone.",
      ),
      check(
        "html-9-1-a",
        "What alt text should a purely decorative image have?",
        ["The file name", "decoration", "An empty alt", "No alt attribute"],
        2,
        'An empty `alt=""` tells assistive technology to skip it. Leaving `alt` off is different: some readers announce the file name.',
      ),
      check(
        "html-9-1-b",
        "How is a label joined to an input?",
        [
          "They are next to each other",
          "The label's for matches the input's id",
          "Both have the same class",
          "The label has a name",
        ],
        1,
        "`for` on the label must match the `id` on the input.",
      ),
    ],
    practice: {
      goal: "Add alt text to a picture and a joined label to a mobile number field.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-9-2",
    title: "Use the right element",
    minutes: 10,
    blocks: [
      p(
        "A `div` with a click handler looks like a button, but it cannot be reached with the Tab key, and it does not answer Enter or Space. A real `button` does all of that for free.",
      ),
      html(
        '<!-- Avoid -->\n<div class="btn">Save</div>\n\n<!-- Better -->\n<button type="button">Save</button>',
        "A button should be a button",
      ),
      list([
        "**Links go places, buttons do things.** `a` with an `href` for moving to another page, `button` for an action on this one.",
        '**Link text must make sense alone.** Screen readers list all the links on a page. "Click here" ×6 is useless; "Download the fee receipt" is not.',
        "**Tables need headers.** Use `th` for headings, a `caption` to say what the table is, and `scope` to say whether a heading is for its column or its row.",
        "**Add a skip link.** The first link on a page can jump past the navigation to `main`, so keyboard users do not Tab through twenty links every time.",
      ]),
      html(
        '<body>\n  <a href="#content">Skip to the content</a>\n  <nav>…</nav>\n  <main id="content">…</main>\n</body>',
        "A skip link",
      ),
      check(
        "html-9-2-a",
        "Which is the better text for a link?",
        ["Click here", "Read more", "Read the hostel rules", "Link"],
        2,
        "Link text should make sense when read on its own.",
      ),
      check(
        "html-9-2-b",
        "Why use `button` and not a clickable `div`?",
        [
          "It is shorter",
          "It works with the keyboard and is announced as a button",
          "It looks better",
          "A div cannot be clicked",
        ],
        1,
        "A `button` is focusable, answers Enter and Space, and tells assistive tools what it is.",
      ),
    ],
    practice: {
      goal: "Turn a clickable div into a button, and add a skip link to the main content.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 10: meta and search */
  {
    id: "html-10-1",
    title: "Title, description and canonical",
    minutes: 10,
    blocks: [
      p(
        "A search engine reads your page's `head` to decide how to show it in results. Three lines do most of the work.",
      ),
      html(
        '<title>Learn HTML free | Witness</title>\n<meta name="description" content="Short lessons and practice that teach HTML to Indian students." />\n<link rel="canonical" href="https://example.com/html/" />',
        "What a result is made from",
      ),
      list([
        "`title` is the blue link in the results. Keep it under about 60 characters, put the page's own subject first, and make it different on every page.",
        "The `description` is the grey text under it. Around 150 characters, written for a person deciding whether to click. It is not a ranking trick.",
        'The `canonical` link says "this is the main address of this page", when the same page can be reached by several addresses (with and without `www`, with tracking codes).',
      ]),
      html(
        '<meta name="robots" content="noindex" />',
        "Ask search engines not to list this page, for a thank-you or admin page",
      ),
      warn(
        "`noindex` on a page you want found is the most common way to vanish from search. Check it before you publish.",
      ),
      check(
        "html-10-1-a",
        "Where does a page's meta description appear?",
        [
          "On the page",
          "As the text under the title in search results",
          "In the browser tab",
          "In the address bar",
        ],
        1,
        "Search results often show the description under the title.",
      ),
      check(
        "html-10-1-b",
        'What does `rel="canonical"` do?',
        [
          "Hides the page",
          "Names the main address when there are several",
          "Speeds the page up",
          "Sets the language",
        ],
        1,
        "It points search engines to the preferred address of the page.",
      ),
    ],
    practice: {
      goal: "Give a page a title, a description of about 150 characters, and a canonical link.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-10-2",
    title: "Sharing cards and structured data",
    minutes: 12,
    blocks: [
      p(
        "When someone pastes your link in WhatsApp, LinkedIn or X, the app fetches your page and looks for **Open Graph** tags to build a preview card: a title, a line of text and a picture.",
      ),
      html(
        '<meta property="og:title" content="Learn HTML free" />\n<meta property="og:description" content="Short lessons and practice for Indian students." />\n<meta property="og:image" content="https://example.com/cover.png" />\n<meta property="og:url" content="https://example.com/html/" />\n<meta property="og:type" content="website" />\n<meta name="twitter:card" content="summary_large_image" />',
        "The tags that make a preview card",
      ),
      p(
        "The image should be a full address (not `cover.png`), because the app fetching it is not on your site. About 1200 by 630 pixels suits most apps.",
      ),
      p(
        "**Structured data** helps search engines understand *what* a page is, in a format they read exactly. It goes in a `script` of type `application/ld+json`, and it is JSON, not code that runs.",
      ),
      html(
        '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Course",\n  "name": "HTML for beginners",\n  "provider": { "@type": "Organization", "name": "Witness" }\n}\n</script>',
        "A course, described for search engines",
      ),
      check(
        "html-10-2-a",
        "Which tag sets the picture of a shared link's preview?",
        ["og:image", "og:picture", "meta:image", "twitter:photo"],
        0,
        "`og:image` is the Open Graph picture, and it needs a full address.",
      ),
      check(
        "html-10-2-b",
        "What type does a structured-data script use?",
        ["text/javascript", "application/ld+json", "text/json", "module"],
        1,
        "Structured data is JSON-LD, so the type is `application/ld+json`.",
      ),
    ],
    practice: {
      goal: "Add Open Graph title, description and image tags to a page.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 11: fast pages */
  {
    id: "html-11-1",
    title: "Images that do not slow the page",
    minutes: 10,
    blocks: [
      p(
        "Images are usually most of a page's weight, and many students open it on a phone with a slow connection. Four habits fix most of it.",
      ),
      html(
        '<img src="cover.jpg" alt="The college gate" width="800" height="450" loading="lazy" decoding="async" />',
        "A well-behaved image",
      ),
      list([
        "**Say the size.** `width` and `height` let the browser keep room for the image before it loads, so the text does not jump down. That jump is called layout shift.",
        '**Load late what is far away.** `loading="lazy"` waits until the picture is near the screen. Do **not** use it on the first big picture the visitor sees: that one should load at once.',
        '**Prioritise the main picture.** `fetchpriority="high"` on the first large image tells the browser it matters most.',
        "**Send the right size.** A phone does not need a 3000-pixel photo (see the next lesson).",
      ]),
      html(
        '<script src="app.js" defer></script>',
        "`defer` downloads the script without blocking the page, and runs it when the page is read",
      ),
      check(
        "html-11-1-a",
        "Why give an image `width` and `height`?",
        [
          "It makes it sharper",
          "The browser can reserve room, so nothing jumps",
          "It loads faster by itself",
          "It is required",
        ],
        1,
        "The reserved space stops the content shifting down when the image arrives.",
      ),
      check(
        "html-11-1-b",
        "Which image should not be lazy-loaded?",
        [
          "The ones at the bottom",
          "The big picture at the top, in view at once",
          "Pictures in a gallery",
          "Pictures in a footer",
        ],
        1,
        "Lazy loading delays an image, which is wrong for the one the visitor sees first.",
      ),
    ],
    practice: {
      goal: "Add width, height and lazy loading to the lower images, and fetchpriority to the first.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-11-2",
    title: "Responsive images: srcset and picture",
    minutes: 12,
    blocks: [
      p(
        "A visitor on a 360-pixel phone should not download the file made for a 1920-pixel monitor. `srcset` lists several files, and `sizes` tells the browser how wide the image will be shown, so it can pick the smallest file that is sharp enough.",
      ),
      html(
        '<img\n  src="photo-800.jpg"\n  srcset="photo-400.jpg 400w, photo-800.jpg 800w, photo-1600.jpg 1600w"\n  sizes="(min-width: 800px) 800px, 100vw"\n  alt="Students at the hackathon"\n  width="800"\n  height="533"\n/>',
        "Three sizes, and the width it will be shown at",
      ),
      p(
        'Each `400w` is the **file\'s own width** in pixels. `sizes` reads "at least 800px wide screens show it 800px wide; otherwise it fills the screen". The `src` stays as the fallback for old browsers.',
      ),
      p(
        "To offer a **different format**, such as the smaller WebP, wrap the image in `picture`. The browser takes the first `source` it can use, and an `img` goes last as the fallback. The `alt` belongs on that `img`.",
      ),
      html(
        '<picture>\n  <source srcset="photo.webp" type="image/webp" />\n  <img src="photo.jpg" alt="Students at the hackathon" width="800" height="533" />\n</picture>',
        "WebP where it works, JPEG where not",
      ),
      check(
        "html-11-2-a",
        "In `srcset`, what does `400w` mean?",
        [
          "The image is shown 400px wide",
          "That file is 400 pixels wide",
          "400 widgets",
          "Wait 400 ms",
        ],
        1,
        "The `w` number is the width of that file in pixels.",
      ),
      check(
        "html-11-2-b",
        "Inside a `picture`, where does the `alt` go?",
        ["On the picture", "On each source", "On the img", "Nowhere"],
        2,
        "The `img` is the real element and the one that needs `alt`.",
      ),
    ],
    practice: {
      goal: "Give an image three sizes with srcset and sizes.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 12: ARIA and keyboard */
  {
    id: "html-12-1",
    title: "The first rule of ARIA",
    minutes: 10,
    blocks: [
      p(
        "**ARIA** is a set of attributes that tell assistive technology things plain HTML cannot say. It does not change how a page looks or behaves. It only changes what is announced.",
      ),
      p(
        "The first rule of ARIA is: **if a native element does the job, use it.** A `button` already has the right role, focus and keys. ARIA on a `div` only promises those things; you would have to build all of them yourself.",
      ),
      html(
        '<!-- An icon with no words has no name -->\n<button type="button" aria-label="Close the menu">✕</button>',
        "`aria-label` gives a name where there is no visible text",
      ),
      list([
        "`aria-label` names an element when its content is only an icon. If there is visible text, do not add it.",
        '`aria-labelledby="id"` names it from another element\'s text, such as a heading.',
        '`aria-current="page"` marks the link to the page you are on, in a navigation.',
        '`aria-hidden="true"` hides something from assistive tools. Never put it on something focusable.',
      ]),
      html(
        '<nav aria-label="Main">\n  <a href="index.html" aria-current="page">Home</a>\n  <a href="about.html">About</a>\n</nav>',
        "A named navigation, with the current page marked",
      ),
      warn(
        "Wrong ARIA is worse than none. A page with no ARIA is more accessible than one with bad ARIA.",
      ),
      check(
        "html-12-1-a",
        "A button shows only a ✕ icon. What gives it a name?",
        ["alt", "aria-label", "title-case", "aria-hidden"],
        1,
        "`aria-label` provides the accessible name when there is no text.",
      ),
      check(
        "html-12-1-b",
        "What is the first rule of ARIA?",
        [
          "Add it everywhere",
          "Use a native element if one does the job",
          "Use it only on divs",
          "Use it for colour",
        ],
        1,
        "Native elements bring the right behaviour for free.",
      ),
    ],
    practice: {
      goal: "Name an icon button, label a nav, and mark the current page.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-12-2",
    title: "Disclosures, live messages and the keyboard",
    minutes: 12,
    blocks: [
      p(
        'A button that shows and hides something needs to say whether it is open. `aria-expanded` is `"true"` or `"false"`, and `aria-controls` names the region it opens. Your script keeps `aria-expanded` up to date.',
      ),
      html(
        '<button type="button" aria-expanded="false" aria-controls="answer">What is the fee?</button>\n<div id="answer" hidden>\n  <p>The fee is due on the first of the month.</p>\n</div>',
        "A disclosure: a button and what it reveals",
      ),
      p(
        'When something changes without the visitor moving to it, such as "Saved" or an error, a screen-reader user hears nothing, unless the area is a **live region**.',
      ),
      html(
        '<p id="status" role="status" aria-live="polite"></p>',
        "Text put here is read out when it changes",
      ),
      list([
        '`aria-live="polite"` waits for a pause. `assertive` interrupts, so keep it for real emergencies.',
        '`tabindex="0"` puts an element in the Tab order; `tabindex="-1"` lets a script focus it but keeps it out of the Tab order.',
        "Never use a `tabindex` above 0. It makes the order confusing.",
        "Keep a visible focus outline. Removing it leaves keyboard users lost.",
      ]),
      check(
        "html-12-2-a",
        "Which attribute says whether a disclosure is open?",
        ["aria-open", "aria-expanded", "aria-live", "aria-current"],
        1,
        "`aria-expanded` is `true` when the region is shown and `false` when hidden.",
      ),
      check(
        "html-12-2-b",
        "What makes a message read out when it changes?",
        ["A bigger font", "A live region", "tabindex 5", "aria-hidden"],
        1,
        'A live region such as `role="status"` is announced when its text changes.',
      ),
    ],
    practice: {
      goal: "Build a button that opens a hidden answer, and a status area that is read out.",
      files: { "index.html": "" },
    },
  },

  /* ------------------------------------------------------- Module 13: multi-page site */
  {
    id: "html-13-1",
    title: "Planning a site of several pages",
    minutes: 10,
    blocks: [
      p(
        "A site is a set of pages that share a purpose, a look and a way to move around. Before you write any HTML, write down the pages and how they connect.",
      ),
      list([
        "**Pages.** Home, About, Courses, Contact: each answers one question for a visitor.",
        "**Names.** File names are part of your address: `about.html`, in lower case, with hyphens, not spaces.",
        "**Navigation.** The same `nav` on every page, in the same order, so visitors learn it once.",
        '**The current page.** Mark it with `aria-current="page"`, so people (and screen readers) know where they are.',
      ]),
      html(
        "witness-site/\n  index.html\n  about.html\n  courses/\n    html.html\n    css.html\n  contact.html",
        "A folder plan for a small site",
      ),
      p(
        "Links between files use **paths**. From `index.html`, the HTML course is `courses/html.html`. From inside `courses/`, home is one folder up: `../index.html`.",
      ),
      warn(
        "Spaces and capitals in file names cause broken links when a site moves to a server that cares about case. Use lower case and hyphens from the start.",
      ),
      check(
        "html-13-1-a",
        "From `courses/html.html`, which path reaches `index.html`?",
        ["index.html", "../index.html", "courses/index.html", "/courses/../"],
        1,
        "`../` goes up one folder, to where `index.html` lives.",
      ),
      check(
        "html-13-1-b",
        "What marks the link to the page you are on?",
        ['class="here"', 'aria-current="page"', 'id="current"', 'rel="self"'],
        1,
        '`aria-current="page"` is announced by screen readers and can be styled.',
      ),
    ],
    practice: {
      goal: "Plan three pages and make the first, with a navigation to all of them.",
      files: { "index.html": "" },
    },
  },
  {
    id: "html-13-2",
    title: "Checking a site before it goes live",
    minutes: 10,
    blocks: [
      p(
        "A page that works for you can still fail for someone else. Before you share a site, check it the way a visitor would.",
      ),
      list([
        "**Click every link.** Follow each one from every page. A broken link is the most common bug on a small site.",
        "**Look at every page's head.** Each page has its own title and description, and a language on `html`.",
        "**Tab through it.** Use only the keyboard. Can you reach everything, and see where you are?",
        "**Make the window small.** Does it fit a phone? Does anything scroll sideways?",
        "**Check headings.** One `h1` per page, and the others in order, with no jumps from `h2` to `h4`.",
        "**Run a validator.** The W3C validator finds unclosed tags and wrong nesting in seconds.",
      ]),
      tip(
        "Keep the checks in a list and run them every time you change the site. A good habit is better than a perfect launch.",
      ),
      p(
        "In the project that follows, you build the pages yourself. Each page needs its own title, one heading, the shared navigation with the current page marked, and links that work in both directions.",
      ),
      check(
        "html-13-2-a",
        "How many `h1` should a page have?",
        ["None", "One", "One per section", "Three"],
        1,
        "One `h1` names the page. Sections below use `h2` and lower.",
      ),
      check(
        "html-13-2-b",
        "What is the quickest way to find an unclosed tag?",
        [
          "Read every line",
          "Run the page through a validator",
          "Make the font bigger",
          "Delete the page",
        ],
        1,
        "A validator reports markup mistakes with their line numbers.",
      ),
    ],
    practice: {
      goal: "Check a page against the list: links, head, keyboard, headings.",
      files: { "index.html": "" },
    },
  },
];
