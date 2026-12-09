import type { Lesson, Task } from "@witness/shared";
import { attr, check, css, html, list, p, page, style, tip, warn } from "../helpers.js";

const LINK = '<link rel="stylesheet" href="style.css" />';

/** A page that already links style.css, with an empty stylesheet: the work is the CSS. */
const styled = (title: string, body: string, sheet = "/* Your CSS here */\n") => ({
  "index.html": page(title, body, LINK),
  "style.css": sheet,
});

const linked = () =>
  attr('link[rel="stylesheet"]', "href", "The page links style.css", "style.css");

/** CSS, Foundation: the lessons of modules 1 to 4. */
export const cssLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 1: selectors, cascade */
  {
    id: "css-1-1",
    title: "Rules, selectors and where CSS goes",
    minutes: 9,
    blocks: [
      p(
        "HTML says what each piece of a page **is**. **CSS** says how it **looks**: colours, fonts, spacing, layout. Keeping them apart means you can restyle a whole site by changing one file.",
      ),
      p(
        "CSS is a list of **rules**. Each rule has a **selector**, which chooses elements, and **declarations** in braces, which style them. A declaration is a property, a colon, a value and a semicolon.",
      ),
      { type: "figure", figure: "css-rule", caption: "A rule: a selector, then declarations" },
      p(
        "The stylesheet lives in its own file, **style.css**, and the page links to it from the head:",
      ),
      html(LINK, "In the head of index.html"),
      p("Three selectors do most of the work:"),
      list([
        "`p` chooses every paragraph: a **type** selector.",
        '`.note` chooses every element with `class="note"`: a **class** selector. Many elements can share a class.',
        '`#signup` chooses the one element with `id="signup"`: an **id** selector. An id is used once per page.',
      ]),
      css(
        "p {\n  color: #333333;\n}\n\n.note {\n  background-color: lightyellow;\n}\n\n#signup {\n  font-weight: bold;\n}",
        "A type, a class and an id selector",
      ),
      p(
        "Put selectors together to be precise. `nav a` (with a space) means links **inside** a nav. `h1, h2` (with a comma) styles both with one rule.",
      ),
      tip(
        "Prefer classes for styling. They say what something is for (`.price`, `.warning`) and can be reused anywhere.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<style>\n  h1 { color: teal; }\n  .note { background-color: lightyellow; }\n</style>\n<h1>Exam timetable</h1>\n<p class="note">Bring your ID card.</p>\n<p>Hall 3, second floor.</p>',
        prompt: "Change the colour of the heading, then give the second paragraph the note class.",
      },
      check(
        "css-1-1-a",
        'Which selector chooses every element with class="price"?',
        ["price", "#price", ".price", "<price>"],
        2,
        "A dot means a class. A hash means an id; a bare word means a tag.",
      ),
      check(
        "css-1-1-b",
        "What does `nav a { color: white; }` style?",
        [
          "Every nav and every link",
          "Links inside a nav",
          "Navs inside links",
          "Only the first link",
        ],
        1,
        "A space between selectors means 'inside': links that sit somewhere inside a nav.",
      ),
    ],
    practice: {
      goal: "Make the heading teal and the paragraph with the class note pale yellow.",
      files: styled(
        "Practice",
        '<h1>Exam timetable</h1>\n<p class="note">Bring your ID card.</p>\n<p>Hall 3, second floor.</p>',
      ),
    },
  },
  {
    id: "css-1-2",
    title: "Which rule wins",
    minutes: 9,
    blocks: [
      p(
        "Often two rules style the same element. The browser decides between them with the **cascade**, in this order:",
      ),
      list(
        [
          "**Importance**: a declaration marked `!important` beats normal ones. Avoid it; it makes later changes hard.",
          "**Specificity**: the more precise selector wins. An id beats a class, and a class beats a tag.",
          "**Order**: if they are equally specific, the rule written later wins.",
        ],
        true,
      ),
      css(
        "p { color: gray; }\n.lead { color: black; }  /* wins: a class beats a tag */\n\nh2 { color: navy; }\nh2 { color: teal; }     /* wins: same specificity, later */",
        "Specificity first, then order",
      ),
      p(
        "Count specificity as three numbers: **ids, classes, tags**. `#menu a` is 1, 0, 1. `.menu .item a` is 0, 2, 1. Compare from the left: the first is more specific, because one id beats any number of classes.",
      ),
      p(
        "A `style` attribute on the element itself beats every rule in a stylesheet. It is hard to override and mixes looks into the HTML, so keep it for quick tests.",
      ),
      p(
        "Some properties are **inherited**: set them on a parent and every child has them, unless it says otherwise. Text properties (`color`, `font-family`, `font-size`, `line-height`, `text-align`) are inherited; boxes (`margin`, `padding`, `border`, `width`) are not.",
      ),
      css(
        "body {\n  color: #222222;\n  font-family: Georgia, serif;\n}\n/* Every paragraph, list and heading now uses this colour and font */",
        "Set text styles once, on body",
      ),
      warn("Boxes don't inherit: a border or a margin on body doesn't appear on every paragraph."),
      check(
        "css-1-2-a",
        "`.card p { color: red }` and `p { color: blue }` both match a paragraph in a card. What colour is it?",
        [
          "Red: the selector is more specific",
          "Blue: it comes later",
          "Purple",
          "Whichever loads first",
        ],
        0,
        "`.card p` has a class and a tag (0, 1, 1); `p` has only a tag (0, 0, 1). Specificity is compared before order.",
      ),
      check(
        "css-1-2-b",
        "You set `color: navy` on body. What colour is a paragraph with no colour of its own?",
        [
          "Black, the browser's default",
          "Navy: text styles are inherited",
          "Nothing: it's invisible",
          "It depends on the font",
        ],
        1,
        "Text properties like color and font-family are inherited from the parent.",
      ),
    ],
    practice: {
      goal: "Make body text dark grey in Georgia, then make the paragraph with class lead black.",
      files: styled(
        "Practice",
        '<h1>Library rules</h1>\n<p class="lead">Silence, please.</p>\n<p>Return books within two weeks.</p>',
      ),
    },
  },

  /* ---------------------------------------------------------------- Module 2: colours and text */
  {
    id: "css-2-1",
    title: "Colour",
    minutes: 8,
    blocks: [
      p(
        "Two properties do most of the colouring: `color` for text and `background-color` for the box behind it.",
      ),
      p("CSS understands colour written in several ways. These are all the same red:"),
      css(
        "color: red;               /* a name */\ncolor: #ff0000;           /* hex: red, green, blue from 00 to ff */\ncolor: #f00;              /* short hex */\ncolor: rgb(255, 0, 0);    /* red, green, blue from 0 to 255 */",
      ),
      p(
        "Hex is the one you'll see most. Each pair is one channel: `#c2410c` has a lot of red (`c2`), some green (`41`) and little blue (`0c`), so it's a deep orange.",
      ),
      p(
        "`rgba()` adds a fourth number, the **opacity**, from 0 (see-through) to 1 (solid): `rgba(0, 0, 0, 0.5)` is half-transparent black.",
      ),
      warn(
        "Text must stand out from its background. Light grey on white is hard to read for everyone and impossible for some. Aim for dark text on light backgrounds, or the reverse.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<style>\n  .banner {\n    background-color: #1e3a8a;\n    color: white;\n  }\n</style>\n<p class="banner">Admissions open till 30 June</p>',
        prompt: "Try your own hex colours. Is the text still easy to read?",
      },
      check(
        "css-2-1-a",
        "Which colour is `#000000`?",
        ["White", "Black", "Red", "Transparent"],
        1,
        "No red, no green, no blue: black. `#ffffff` is all three at full: white.",
      ),
      check(
        "css-2-1-b",
        "Which property colours the space behind a paragraph's text?",
        ["color", "background-color", "border-color", "fill"],
        1,
        "`color` is the text itself; `background-color` fills the element's box behind it.",
      ),
    ],
    practice: {
      goal: "Give the banner a dark blue background with white text.",
      files: styled("Practice", '<p class="banner">Admissions open till 30 June</p>'),
    },
  },
  {
    id: "css-2-2",
    title: "Fonts and readable text",
    minutes: 9,
    blocks: [
      p("Good text is mostly about four properties:"),
      list([
        "`font-family`: the typeface, with fallbacks: `font-family: Arial, Helvetica, sans-serif;`. The browser uses the first one it has; the last is a generic family that always exists.",
        "`font-size`: how big. Use `rem`, a multiple of the reader's chosen size: `1rem` is their normal text, `2rem` twice that.",
        "`line-height`: the space between lines. Around `1.5` (no unit) makes paragraphs easy to follow.",
        "`font-weight`: `normal` (400) or `bold` (700), and numbers in between for some fonts.",
      ]),
      css(
        "body {\n  font-family: Arial, Helvetica, sans-serif;\n  font-size: 1rem;\n  line-height: 1.5;\n}\n\nh1 {\n  font-size: 2rem;\n  text-align: center;\n}",
      ),
      p(
        "`text-align` lines text up `left`, `right` or `center`. Centre headings and short lines; long paragraphs read best aligned left.",
      ),
      tip(
        "Avoid sizes in px for text. A reader who sets their browser to larger text gets it with rem; with px they don't.",
      ),
      check(
        "css-2-2-a",
        "Why end `font-family` with `sans-serif`?",
        [
          "It's required",
          "It's a fallback every browser has",
          "It makes text bold",
          "It sets the size",
        ],
        1,
        "If none of the named fonts is installed, the browser still has a generic sans-serif font.",
      ),
      check(
        "css-2-2-b",
        "Which value makes a paragraph's lines comfortably spaced?",
        ["line-height: 0", "line-height: 1.5", "font-size: 1.5", "letter-spacing: 1.5"],
        1,
        "A line-height of about 1.5 times the font size leaves room between lines.",
      ),
    ],
    practice: {
      goal: "Set body text in Arial at 1rem with line-height 1.5, and centre the heading.",
      files: styled(
        "Practice",
        "<h1>Annual day</h1>\n<p>Dance, drama and music from every class, followed by dinner on the lawn.</p>",
      ),
    },
  },

  /* ------------------------------------------------------------------- Module 3: the box model */
  {
    id: "css-3-1",
    title: "Every element is a box",
    minutes: 9,
    blocks: [
      p(
        "The browser draws every element as a rectangle, and every rectangle has four layers, from the inside out:",
      ),
      { type: "figure", figure: "box-model", caption: "Content, padding, border, margin" },
      list(
        [
          "**Content**: the text or image itself.",
          "**Padding**: space inside the box, between the content and the border. It takes the background colour.",
          "**Border**: a line around the padding.",
          "**Margin**: space outside the border, pushing other boxes away. It's always transparent.",
        ],
        true,
      ),
      css(".card {\n  padding: 16px;\n  border: 1px solid #cccccc;\n  margin: 24px;\n}"),
      p(
        "Padding and margin take one to four values, going clockwise from the top: `padding: 8px 16px` is 8px top and bottom, 16px left and right. You can also set one side: `margin-top: 0`.",
      ),
      p(
        "`border` takes a width, a style and a colour in one go: `border: 2px solid teal`. Without a style (`solid`, `dashed`, `dotted`) there's no border at all.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<style>\n  .card {\n    background-color: #f1f5f9;\n    padding: 16px;\n    border: 2px solid #94a3b8;\n    margin: 24px;\n  }\n</style>\n<div class="card">Roll no. 42 · Asha Verma</div>',
        prompt:
          "Change the padding and watch the background grow; change the margin and watch the space outside.",
      },
      check(
        "css-3-1-a",
        "Which layer takes the element's background colour?",
        ["Margin", "Padding", "Neither", "Only the border"],
        1,
        "The background fills the content and the padding. Margin is always see-through.",
      ),
      check(
        "css-3-1-b",
        "What does `margin: 10px 20px` set?",
        [
          "10px everywhere",
          "10px top and bottom, 20px left and right",
          "10px left, 20px right",
          "Only the top",
        ],
        1,
        "Two values: the first for top and bottom, the second for left and right.",
      ),
    ],
    practice: {
      goal: "Give the card 16px padding, a 1px solid grey border and 24px margin.",
      files: styled("Practice", '<div class="card">Roll no. 42 · Asha Verma</div>'),
    },
  },
  {
    id: "css-3-2",
    title: "Sizing boxes",
    minutes: 9,
    blocks: [
      p(
        "`width` and `height` set the size of a box's **content**. By default, padding and border are added on top, so a box with `width: 300px`, `padding: 20px` and a 5px border is 350px wide on the screen.",
      ),
      p(
        "That surprises everyone, so most stylesheets start by changing it. With `box-sizing: border-box`, `width` includes the padding and the border:",
      ),
      css(
        "* {\n  box-sizing: border-box;  /* every element */\n}\n\n.card {\n  width: 300px;\n  padding: 20px;  /* the card is still 300px wide */\n}",
      ),
      p(
        "On phones a fixed width overflows the screen. `max-width` lets a box shrink but never grow past a size, which is usually what you want:",
      ),
      css(
        ".page {\n  max-width: 640px;\n  margin: 0 auto;  /* centred */\n}",
        "A column that fits any screen, centred",
      ),
      p(
        "`margin: 0 auto` centres a block that has a width: no margin top and bottom, and equal automatic margins left and right.",
      ),
      tip(
        "Let height follow the content. A fixed height cuts off text when it wraps on small screens.",
      ),
      check(
        "css-3-2-a",
        "With `box-sizing: border-box`, how wide is `width: 200px; padding: 10px`?",
        ["200px", "210px", "220px", "180px"],
        0,
        "border-box makes width include the padding and border: the box is 200px.",
      ),
      check(
        "css-3-2-b",
        "Which centres a block with a max-width?",
        ["text-align: center", "margin: 0 auto", "padding: auto", "align: middle"],
        1,
        "Automatic left and right margins share the leftover space equally. text-align centres the text inside, not the box.",
      ),
    ],
    practice: {
      goal: "Use border-box sizing everywhere, and make .page at most 640px wide and centred.",
      files: styled(
        "Practice",
        '<main class="page">\n  <h1>Hostel notice</h1>\n  <p>Mess timings change from Monday.</p>\n</main>',
      ),
    },
  },

  /* ----------------------------------------------------------- Module 4: display and position */
  {
    id: "css-4-1",
    title: "Block and inline",
    minutes: 8,
    blocks: [
      p("Every element has a `display` value that decides how it sits next to others:"),
      list([
        "**block** (`div`, `p`, `h1`, `ul`): starts on a new line and takes the full width.",
        "**inline** (`a`, `strong`, `span`): sits in the line of text, only as wide as its words. Width, height and top and bottom margins don't apply.",
        "**inline-block**: sits in the line like inline, but takes width, height and padding like a block. Good for buttons and badges.",
        "**none**: not shown at all, and takes no space.",
      ]),
      css(
        "nav a {\n  display: inline-block;\n  padding: 8px 12px;\n}\n\n.hidden {\n  display: none;\n}",
      ),
      p(
        "Changing `display` changes only how a thing is laid out, not what it is. A link made `display: block` is still a link.",
      ),
      {
        type: "tryit",
        language: "html",
        code: '<style>\n  .tag {\n    display: inline-block;\n    padding: 4px 10px;\n    background-color: #e0e7ff;\n  }\n</style>\n<p>Topics: <span class="tag">HTML</span> <span class="tag">CSS</span></p>',
        prompt: "Change inline-block to inline, then to block, and run it each time.",
      },
      check(
        "css-4-1-a",
        "Which display value hides an element and the space it took?",
        ["hidden", "none", "inline", "block"],
        1,
        "`display: none` removes it from the layout entirely.",
      ),
      check(
        "css-4-1-b",
        "You give a `span` a width, and nothing changes. Why?",
        [
          "Spans can't have CSS",
          "It's inline: width doesn't apply",
          "Width needs !important",
          "The browser is old",
        ],
        1,
        "Inline elements are as wide as their content. Make it inline-block or block to give it a width.",
      ),
    ],
    practice: {
      goal: "Make the links in the nav inline-block with padding, and hide the element with class hidden.",
      files: styled(
        "Practice",
        '<nav>\n  <a href="index.html">Home</a>\n  <a href="results.html">Results</a>\n</nav>\n<p class="hidden">Draft: not ready</p>',
      ),
    },
  },
  {
    id: "css-4-2",
    title: "Position",
    minutes: 9,
    blocks: [
      p(
        "Normally boxes follow each other down the page: the **normal flow**. `position` lets you move a box, with `top`, `right`, `bottom` and `left`:",
      ),
      list([
        "`static`: the default, in the flow.",
        "`relative`: in the flow, then nudged from where it would be. Its old space stays.",
        "`absolute`: taken out of the flow and placed inside its nearest positioned ancestor (one that isn't static).",
        "`fixed`: placed on the screen, staying put while you scroll.",
        "`sticky`: in the flow until you scroll past it, then it sticks, like a table header.",
      ]),
      css(
        ".card {\n  position: relative;   /* the badge is placed inside this */\n}\n\n.badge {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n}",
        "A badge in a card's corner",
      ),
      p(
        "That pair, a `relative` parent and an `absolute` child, is the one you'll use most: a badge on a card, an icon in a field, a close button in a corner.",
      ),
      warn(
        "Don't build whole layouts with position: boxes taken out of the flow overlap when the screen is smaller. Flexbox and grid, in the next level, are made for layout.",
      ),
      check(
        "css-4-2-a",
        "An absolute badge flies to the corner of the page instead of its card. What's missing?",
        ["position: relative on the card", "display: block on the badge", "A z-index", "A width"],
        0,
        "An absolute box is placed inside its nearest positioned ancestor. Without one, that's the page.",
      ),
      check(
        "css-4-2-b",
        "Which position keeps a header on screen while the page scrolls?",
        ["relative", "static", "fixed", "absolute"],
        2,
        "`fixed` positions against the screen, so scrolling doesn't move it.",
      ),
    ],
    practice: {
      goal: "Put the New badge in the top right corner of the card.",
      files: styled(
        "Practice",
        '<div class="card">\n  <span class="badge">New</span>\n  <h2>Robotics club</h2>\n  <p>Meets on Saturdays.</p>\n</div>',
      ),
    },
  },
];

/** CSS, Foundation: three tasks per module, then the test questions. */
export const cssTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 1 */
  {
    id: "css-1-easy",
    moduleId: "css-1",
    difficulty: "easy",
    title: "Colour the heading",
    language: "html",
    statement: [
      p("In **style.css**, make the heading **navy** and the paragraphs dark grey, **#555555**."),
    ],
    examples: [
      { input: "A heading and two paragraphs", output: "A navy heading, grey paragraphs" },
    ],
    starter: styled(
      "Class notes",
      "<h1>Class notes</h1>\n<p>Chapter 3: photosynthesis.</p>\n<p>Test on Friday.</p>",
    ),
    visibleChecks: [
      linked(),
      style("h1", "color", "The heading is navy", "navy"),
      style("p", "color", "The paragraphs are #555555", "#555555"),
    ],
    hints: [
      "A rule starts with a selector that chooses the elements: here, h1 and p.",
      "The property for text colour is color.",
      "h1 { color: navy; } and the same shape for p, with #555555.",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-1-medium",
    moduleId: "css-1",
    difficulty: "medium",
    title: "Classes and ids",
    language: "html",
    statement: [
      p(
        "The page has two warnings and one total. Using **class** and **id** selectors, make every element with class **warning** red (`#b91c1c`), and the element with id **total** bold.",
      ),
      p("Don't change the HTML."),
    ],
    examples: [{ input: "The fee page", output: "Warnings in red, the total in bold" }],
    starter: styled(
      "Fees",
      '<h1>Semester fees</h1>\n<p class="warning">Last date: 15 July.</p>\n<p>Tuition: ₹42,000</p>\n<p>Hostel: ₹28,000</p>\n<p id="total">Total: ₹70,000</p>\n<p class="warning">A late fee applies after the last date.</p>',
    ),
    visibleChecks: [
      linked(),
      style("p.warning", "color", "Warnings are #b91c1c", "#b91c1c"),
      style("#total", "font-weight", "The total is bold", "700"),
    ],
    hints: [
      "A class selector starts with a dot; an id selector with a hash.",
      "Bold is a font-weight.",
      ".warning { color: #b91c1c; } and #total { font-weight: bold; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-1-hard",
    moduleId: "css-1",
    difficulty: "hard",
    title: "Win the cascade",
    language: "html",
    statement: [
      p(
        "style.css already makes every link **gray**. Without deleting or editing that rule, and without `!important`, make the links **inside the nav** white on a **#1e293b** nav background.",
      ),
      p("The link in the footer must stay gray."),
    ],
    examples: [{ input: "A nav and a footer link", output: "White nav links, a gray footer link" }],
    starter: styled(
      "Clubs",
      '<nav>\n  <a href="index.html">Home</a>\n  <a href="clubs.html">Clubs</a>\n</nav>\n<h1>Clubs</h1>\n<footer>\n  <a href="contact.html">Contact</a>\n</footer>',
      "a {\n  color: gray;\n}\n\n/* Your CSS below */\n",
    ),
    visibleChecks: [
      linked(),
      style("nav", "background-color", "The nav is #1e293b", "#1e293b"),
      style("nav a", "color", "Links in the nav are white", "white"),
    ],
    hints: [
      "A more specific selector wins over `a`. What chooses only links inside a nav?",
      "A space between two selectors means 'inside'.",
      "nav { background-color: #1e293b; } and nav a { color: white; }",
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 2 */
  {
    id: "css-2-easy",
    moduleId: "css-2",
    difficulty: "easy",
    title: "A notice banner",
    language: "html",
    statement: [
      p(
        "Make the banner stand out: background **#fef3c7** (pale yellow) and text **#78350f** (dark brown), and centre its text.",
      ),
    ],
    examples: [{ input: "One banner paragraph", output: "Brown text on pale yellow, centred" }],
    starter: styled(
      "Notice",
      '<p class="banner">The library is closed on Sunday.</p>\n<p>Opening hours: 8 am to 8 pm.</p>',
    ),
    visibleChecks: [
      linked(),
      style(".banner", "background-color", "The banner's background is #fef3c7", "#fef3c7"),
      style(".banner", "color", "The banner's text is #78350f", "#78350f"),
      style(".banner", "text-align", "The banner's text is centred", "center"),
    ],
    hints: [
      "Which selector chooses the element with class banner?",
      "Three properties: background-color, color and text-align.",
      ".banner { background-color: #fef3c7; color: #78350f; text-align: center; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-2-medium",
    moduleId: "css-2",
    difficulty: "medium",
    title: "Readable body text",
    language: "html",
    statement: [
      p(
        "Set the text for the whole page in one rule on **body**: the font **Georgia**, falling back to any **serif** font; size **1rem**; line height **1.6**. Then make the heading **2rem**.",
      ),
    ],
    examples: [{ input: "An article", output: "Serif text, comfortably spaced, a big heading" }],
    starter: styled(
      "Article",
      "<h1>Why we sleep</h1>\n<p>Sleep is when the brain sorts the day's memories.</p>\n<p>Students who sleep well before an exam remember more.</p>",
    ),
    visibleChecks: [
      linked(),
      style(
        "p",
        "font-family",
        "Paragraphs use Georgia, then serif",
        "georgia,serif",
        '"georgia",serif',
      ),
      style("p", "line-height", "Lines are 1.6 apart", "1.6"),
      style("h1", "font-size", "The heading is 2rem", "2rem"),
    ],
    hints: [
      "Text properties set on body are inherited by everything inside it.",
      "A font list is separated by commas, with the generic family last.",
      "body { font-family: Georgia, serif; font-size: 1rem; line-height: 1.6; } h1 { font-size: 2rem; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-2-hard",
    moduleId: "css-2",
    difficulty: "hard",
    title: "A dark card",
    language: "html",
    statement: [
      p(
        "Make the **.profile** card dark: background **#111827**, text **#f9fafb**, and the **.role** line a softer **#9ca3af**.",
      ),
      p("The rest of the page keeps its normal colours."),
    ],
    examples: [{ input: "A profile card", output: "Light text on a dark card, a grey role" }],
    starter: styled(
      "Team",
      '<h1>Our mentors</h1>\n<div class="profile">\n  <h2>Priya Nair</h2>\n  <p class="role">Front-end mentor</p>\n  <p>Ten years building websites for banks.</p>\n</div>',
    ),
    visibleChecks: [
      linked(),
      style(".profile", "background-color", "The card is #111827", "#111827"),
      style(".profile p:not(.role)", "color", "Text in the card is #f9fafb", "#f9fafb"),
      style(".role", "color", "The role is #9ca3af", "#9ca3af"),
    ],
    hints: [
      "Colour set on the card is inherited by everything inside it.",
      "The role needs a more specific rule, or one written later, to be different.",
      ".profile { background-color: #111827; color: #f9fafb; } .role { color: #9ca3af; }",
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 3 */
  {
    id: "css-3-easy",
    moduleId: "css-3",
    difficulty: "easy",
    title: "Pad the card",
    language: "html",
    statement: [
      p(
        "Give **.card** **16px** of padding, a **1px solid #cbd5e1** border, and **24px** of margin below it (margin-bottom).",
      ),
    ],
    examples: [{ input: "Two cards", output: "Bordered cards with space inside and between" }],
    starter: styled(
      "Cards",
      '<div class="card">Maths: 92</div>\n<div class="card">Physics: 88</div>',
    ),
    visibleChecks: [
      linked(),
      style(".card", "padding-left", "The card has 16px padding", "16px"),
      style(".card", "border-top-style", "The card has a solid border", "solid"),
      style(".card", "margin-bottom", "There's 24px below each card", "24px"),
    ],
    hints: [
      "Padding is inside the border; margin is outside it.",
      "border takes a width, a style and a colour in one declaration.",
      ".card { padding: 16px; border: 1px solid #cbd5e1; margin-bottom: 24px; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-3-medium",
    moduleId: "css-3",
    difficulty: "medium",
    title: "A centred column",
    language: "html",
    statement: [
      p(
        "Make **main** a column at most **720px** wide, centred on the page, with **0 16px** padding so text never touches the screen's edges on a phone.",
      ),
      p("Make every element use **border-box** sizing."),
    ],
    examples: [{ input: "A long page", output: "A centred column that fits phones" }],
    starter: styled(
      "Blog",
      "<main>\n  <h1>My first hackathon</h1>\n  <p>We had 24 hours to build an app for farmers.</p>\n</main>",
    ),
    visibleChecks: [
      linked(),
      style("main", "max-width", "main is at most 720px wide", "720px"),
      style("main", "margin-left", "main is centred", "auto"),
      style("main", "padding-left", "main has 16px padding at the sides", "16px"),
    ],
    hints: [
      "A box with a width is centred by equal automatic margins on the left and right.",
      "The universal selector * chooses every element.",
      "* { box-sizing: border-box; } main { max-width: 720px; margin: 0 auto; padding: 0 16px; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-3-hard",
    moduleId: "css-3",
    difficulty: "hard",
    title: "A button from a link",
    language: "html",
    statement: [
      p(
        "Turn the link with class **button** into a button: background **#2563eb**, white text, **12px 20px** padding, a **2px solid #1d4ed8** border, and no underline (**text-decoration: none**).",
      ),
      p(
        "A link is inline, and inline boxes ignore top and bottom padding in the layout, so make it **inline-block** too.",
      ),
    ],
    examples: [{ input: "A link", output: "A blue button that still works as a link" }],
    starter: styled(
      "Register",
      '<h1>Register for the fest</h1>\n<a class="button" href="register.html">Register now</a>',
    ),
    visibleChecks: [
      linked(),
      style(".button", "background-color", "The button is #2563eb", "#2563eb"),
      style(".button", "padding-top", "It has 12px padding top and bottom", "12px"),
      style(".button", "padding-left", "It has 20px padding at the sides", "20px"),
      style(".button", "text-decoration", "It has no underline", "none"),
    ],
    hints: [
      "padding with two values: top and bottom first, then left and right.",
      "inline-block lets a link take padding and size like a box.",
      ".button { display: inline-block; background-color: #2563eb; color: white; padding: 12px 20px; border: 2px solid #1d4ed8; text-decoration: none; }",
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 4 */
  {
    id: "css-4-easy",
    moduleId: "css-4",
    difficulty: "easy",
    title: "Hide the draft",
    language: "html",
    statement: [
      p(
        "Hide everything with class **draft** so it takes no space, and make the **.tag** spans **inline-block**.",
      ),
    ],
    examples: [
      { input: "A post with a draft note", output: "The note is gone; tags sit in the line" },
    ],
    starter: styled(
      "Post",
      '<h1>Results are out</h1>\n<p class="draft">Check numbers before publishing!</p>\n<p><span class="tag">Exams</span> <span class="tag">Notices</span></p>',
    ),
    visibleChecks: [
      linked(),
      style(".draft", "display", "Drafts are hidden", "none"),
      style(".tag", "display", "Tags are inline-block", "inline-block"),
    ],
    hints: [
      "display decides how an element is laid out, or whether it is at all.",
      "Hidden and taking no space: none.",
      ".draft { display: none; } .tag { display: inline-block; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-4-medium",
    moduleId: "css-4",
    difficulty: "medium",
    title: "A menu in a row",
    language: "html",
    statement: [
      p(
        "The menu's items are list items, so they stack. Put them in a row by making the **li** elements **inline-block**, remove the bullets from the list (**list-style: none**), and give each link **8px** padding all round.",
      ),
    ],
    examples: [{ input: "A list of links", output: "A row of padded links, no bullets" }],
    starter: styled(
      "Menu",
      '<nav>\n  <ul class="menu">\n    <li><a href="index.html">Home</a></li>\n    <li><a href="events.html">Events</a></li>\n    <li><a href="contact.html">Contact</a></li>\n  </ul>\n</nav>',
    ),
    visibleChecks: [
      linked(),
      style(".menu li", "display", "Items sit in a row", "inline-block"),
      style(".menu", "list-style-type", "No bullets", "none"),
      style(".menu a", "padding-top", "Links have 8px padding", "8px"),
    ],
    hints: [
      "Bullets belong to the list: set list-style on the ul.",
      "Block items stack; inline-block items sit side by side.",
      ".menu { list-style: none; } .menu li { display: inline-block; } .menu a { padding: 8px; }",
    ],
    flowchartRequired: false,
  },
  {
    id: "css-4-hard",
    moduleId: "css-4",
    difficulty: "hard",
    title: "A badge in the corner",
    language: "html",
    statement: [
      p(
        "Place the **.badge** in the **top right** corner of its **.card**, **8px** from the top and **8px** from the right, using position.",
      ),
      p("The badge must stay in the card, not the page, wherever the card is."),
    ],
    examples: [{ input: "A card with a badge", output: "The badge sits in the card's corner" }],
    starter: styled(
      "Offer",
      '<h1>Offers</h1>\n<div class="card">\n  <span class="badge">50% off</span>\n  <h2>Coding bootcamp</h2>\n  <p>Six weekends, one project.</p>\n</div>',
    ),
    visibleChecks: [
      linked(),
      style(".card", "position", "The card is positioned", "relative"),
      style(".badge", "position", "The badge is absolute", "absolute"),
      style(".badge", "top", "8px from the top", "8px"),
      style(".badge", "right", "8px from the right", "8px"),
    ],
    hints: [
      "An absolute box is placed inside its nearest positioned ancestor.",
      "Make the card relative, then the badge absolute with top and right.",
      ".card { position: relative; } .badge { position: absolute; top: 8px; right: 8px; }",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------- Foundation test questions */
  {
    id: "css-ft-1",
    moduleId: "css-test",
    difficulty: "medium",
    title: "A results table",
    language: "html",
    statement: [
      p(
        "Style the results: the table's header cells (**th**) get a **#e2e8f0** background, every cell **8px** padding, and the row with class **top** is **bold**.",
      ),
    ],
    examples: [
      { input: "A table of marks", output: "Shaded headers, padded cells, the top row bold" },
    ],
    starter: styled(
      "Results",
      '<table>\n  <tr><th>Name</th><th>Marks</th></tr>\n  <tr class="top"><td>Meera</td><td>91</td></tr>\n  <tr><td>Asha</td><td>88</td></tr>\n</table>',
    ),
    visibleChecks: [linked(), style("th", "background-color", "Headers are #e2e8f0", "#e2e8f0")],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "css-ft-2",
    moduleId: "css-test",
    difficulty: "medium",
    title: "A pricing card",
    language: "html",
    statement: [
      p(
        "Make **.plan** a card: **max-width 320px**, **24px** padding, a **1px solid #d1d5db** border, centred on the page. Its **.price** is **2rem** and **#15803d**.",
      ),
    ],
    examples: [{ input: "One plan", output: "A centred card with a big green price" }],
    starter: styled(
      "Pricing",
      '<div class="plan">\n  <h2>Student</h2>\n  <p class="price">₹199 a month</p>\n  <p>Every course, every test.</p>\n</div>',
    ),
    visibleChecks: [linked(), style(".plan", "max-width", "The card is at most 320px", "320px")],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "css-ft-3",
    moduleId: "css-test",
    difficulty: "medium",
    title: "A quote",
    language: "html",
    statement: [
      p(
        "Style the **blockquote**: a **4px solid #f59e0b** border on the **left** only, **0 16px** padding, **italic** text in **#374151**.",
      ),
    ],
    examples: [{ input: "A quote", output: "An amber bar beside grey italic text" }],
    starter: styled(
      "Quote",
      "<h1>Words to code by</h1>\n<blockquote>First, solve the problem. Then, write the code.</blockquote>",
    ),
    visibleChecks: [
      linked(),
      style("blockquote", "border-left-style", "A solid bar on the left", "solid"),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "css-ft-4",
    moduleId: "css-test",
    difficulty: "medium",
    title: "A sticky header",
    language: "html",
    statement: [
      p(
        "Keep the **header** at the top while the page scrolls (**position: sticky**, **top: 0**), with a **white** background. Hide the **.ad** box completely.",
      ),
    ],
    examples: [{ input: "A long page", output: "A header that stays; no ad" }],
    starter: styled(
      "Timetable",
      '<header><h1>Timetable</h1></header>\n<div class="ad">Buy notes!</div>\n<p>Monday: Maths, Physics.</p>\n<p>Tuesday: Chemistry, English.</p>',
    ),
    visibleChecks: [linked(), style("header", "position", "The header sticks", "sticky")],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
