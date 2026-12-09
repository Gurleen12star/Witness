import type { Lesson } from "@witness/shared";
import { check, css, html, list, p, page, tip, warn } from "../helpers.js";

const LINK = '<link rel="stylesheet" href="style.css" />';

/** A page that links style.css, for a practice with a stylesheet to write. */
const styled = (body: string, sheet = "/* Your CSS here */\n") => ({
  "index.html": page("Practice", body, LINK),
  "style.css": sheet,
});

/** A small page with its own style tag, for the "try it" boxes. */
const tryPage = (body: string, style: string) => `<style>\n${style}\n</style>\n${body}`;

/** CSS, Intermediate and Advanced: the lessons of modules 5 to 11. */
export const cssMoreLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 5: flexbox */
  {
    id: "css-5-1",
    title: "A row of things: display: flex",
    minutes: 10,
    blocks: [
      p(
        "Until now every element has stacked below the one before. **Flexbox** lays the children of one element out in a line, a row or a column, and shares the space between them.",
      ),
      p(
        "You turn it on with one declaration on the **parent**, called the **flex container**. Its children become **flex items**, and they sit side by side.",
      ),
      css(".menu {\n  display: flex;\n  gap: 16px;\n}", "A container with a gap between its items"),
      html(
        '<ul class="menu">\n  <li>Home</li>\n  <li>Courses</li>\n  <li>Contact</li>\n</ul>',
        "The markup does not change",
      ),
      list([
        "`flex-direction` sets the main axis: `row` (the default) or `column`.",
        "`justify-content` places items **along** the main axis: `flex-start`, `center`, `flex-end`, `space-between`, `space-around`.",
        "`align-items` places them **across** it: `stretch` (the default), `center`, `flex-start`, `flex-end`.",
        "`gap` puts space **between** items, and none at the edges. It replaces most margin tricks.",
      ]),
      tip(
        "Think of two axes. `justify-content` is the one the items run along; `align-items` is the other one. With `flex-direction: column` the two swap.",
      ),
      {
        type: "tryit",
        language: "html",
        code: tryPage(
          '<div class="bar"><span>One</span><span>Two</span><span>Three</span></div>',
          ".bar { display: flex; gap: 12px; justify-content: space-between; padding: 12px; background: #e2e8f0; }",
        ),
        prompt: "Try justify-content: center, then flex-direction: column.",
      },
      check(
        "css-5-1-a",
        "Which element gets `display: flex`?",
        ["The items", "The parent of the items", "The body", "Every element"],
        1,
        "The container is the parent. Its children become the flex items.",
      ),
      check(
        "css-5-1-b",
        "In a row, which property spreads items along the row?",
        ["align-items", "justify-content", "gap", "flex-wrap"],
        1,
        "`justify-content` works along the main axis, which is the row here.",
      ),
    ],
    practice: {
      goal: "Make the menu a row with a 16px gap, and spread its items with space-between.",
      files: styled(
        '<ul class="menu">\n  <li>Home</li>\n  <li>Courses</li>\n  <li>Contact</li>\n</ul>',
      ),
    },
  },
  {
    id: "css-5-2",
    title: "Growing, shrinking and wrapping",
    minutes: 12,
    blocks: [
      p(
        "Items do not have to keep their natural size. The `flex` property says how an item **grows** into spare space and **shrinks** when there is too little.",
      ),
      css(
        ".sidebar {\n  flex: 0 0 200px; /* do not grow, do not shrink, start at 200px */\n}\n\n.content {\n  flex: 1; /* take all the space that is left */\n}",
        "A fixed sidebar and a content area that fills the rest",
      ),
      p(
        '`flex` is a short form of three values: `flex-grow`, `flex-shrink` and `flex-basis` (the starting size). `flex: 1` means "grow to share the free space equally".',
      ),
      p(
        "By default items squeeze onto one line. `flex-wrap: wrap` lets them drop to a new line when they run out of room, which is the start of a responsive layout:",
      ),
      css(
        ".cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 16px;\n}\n\n.card {\n  flex: 1 1 200px; /* at least about 200px, then share the line */\n}",
        "Cards that wrap",
      ),
      list([
        "`align-self` overrides `align-items` for one item.",
        "`margin-left: auto` on an item pushes it, and everything after it, to the far end.",
        "`order` changes the visual order, but not the order of keyboard and screen-reader use, so use it rarely.",
      ]),
      warn(
        "Centring in both directions is just `display: flex; justify-content: center; align-items: center;` on the parent, with a height on it.",
      ),
      check(
        "css-5-2-a",
        "What does `flex: 1` on an item mean?",
        [
          "It is one pixel wide",
          "It grows to share the free space",
          "It never wraps",
          "It comes first",
        ],
        1,
        "`flex: 1` sets flex-grow to 1, so the item takes its share of spare room.",
      ),
      check(
        "css-5-2-b",
        "Which property lets items drop to a new line?",
        ["flex-flow: none", "flex-wrap: wrap", "gap: wrap", "order: 2"],
        1,
        "`flex-wrap: wrap` allows more than one line.",
      ),
    ],
    practice: {
      goal: "Make cards that wrap, each at least 200px wide and sharing the line.",
      files: styled(
        '<div class="cards">\n  <div class="card">One</div>\n  <div class="card">Two</div>\n  <div class="card">Three</div>\n  <div class="card">Four</div>\n</div>',
      ),
    },
  },

  /* ------------------------------------------------------------ Module 6: grid */
  {
    id: "css-6-1",
    title: "Rows and columns: display: grid",
    minutes: 12,
    blocks: [
      p(
        "Flexbox lays things in **one** direction. **Grid** lays them out in rows **and** columns at once, so it is the right tool for a page layout, a gallery or a dashboard.",
      ),
      css(
        ".gallery {\n  display: grid;\n  grid-template-columns: 1fr 1fr 1fr;\n  gap: 16px;\n}",
        "Three equal columns",
      ),
      p(
        "`fr` is a **fraction** of the free space. `1fr 1fr 1fr` is three equal columns. You can mix units: `200px 1fr` is a fixed column and one that takes the rest. `repeat(3, 1fr)` is a shorter way to say three equal ones.",
      ),
      css(
        ".layout {\n  display: grid;\n  grid-template-columns: 200px 1fr;\n  gap: 24px;\n}\n.layout > header {\n  grid-column: 1 / -1; /* from the first line to the last: the full width */\n}",
        "A sidebar, a main area, and a header across the top",
      ),
      list([
        "Grid lines are numbered from 1. `grid-column: 1 / 3` runs from line 1 to line 3. `-1` is the last line.",
        "`span 2` takes two cells: `grid-column: span 2`.",
        "Children are put in cells automatically, in order, so you rarely place each one.",
        "`gap` works the same as in flexbox.",
      ]),
      tip(
        "Use flex for a row of buttons or a menu, and grid for the shape of the whole page. They also work together: a grid cell can be a flex container.",
      ),
      {
        type: "tryit",
        language: "html",
        code: tryPage(
          '<div class="g"><div>1</div><div>2</div><div>3</div><div>4</div><div>5</div></div>',
          ".g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }\n.g div { background: #bfdbfe; padding: 16px; text-align: center; }",
        ),
        prompt: "Make the first item span two columns with grid-column: span 2.",
      },
      check(
        "css-6-1-a",
        "What does `grid-template-columns: 1fr 2fr` make?",
        ["Two equal columns", "Two columns, the second twice as wide", "Three columns", "Two rows"],
        1,
        "The free space is shared in the ratio 1 to 2.",
      ),
      check(
        "css-6-1-b",
        "Which value makes an item span the whole width of a grid?",
        ["grid-column: 1 / -1", "grid-column: 0", "width: grid", "grid-row: 1"],
        0,
        "Line 1 to the last line (-1) covers every column.",
      ),
    ],
    practice: {
      goal: "Make a grid with a 200px sidebar and a flexible main, with the header across both.",
      files: styled(
        '<div class="layout">\n  <header>Header</header>\n  <nav>Menu</nav>\n  <main>Content</main>\n</div>',
      ),
    },
  },
  {
    id: "css-6-2",
    title: "Galleries that fit themselves",
    minutes: 12,
    blocks: [
      p(
        "A fixed number of columns is wrong on a phone and on a wide monitor. Grid can work out how many columns fit, with two functions.",
      ),
      css(
        ".gallery {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));\n  gap: 16px;\n}",
        "As many columns as fit, each at least 160px",
      ),
      list([
        "`minmax(160px, 1fr)` means a column is at least 160px and at most an equal share.",
        "`auto-fit` makes as many columns as fit in the width, and stretches them to fill the row.",
        "On a 400px screen you get two columns, on 1000px six, and no media query is needed.",
      ]),
      p(
        "For page layouts you can **name** areas, which makes the CSS read like a drawing of the page:",
      ),
      css(
        '.page {\n  display: grid;\n  grid-template-columns: 200px 1fr;\n  grid-template-areas:\n    "head head"\n    "nav  main"\n    "foot foot";\n}\nheader { grid-area: head; }\nnav    { grid-area: nav; }\nmain   { grid-area: main; }\nfooter { grid-area: foot; }',
        "Areas: the layout is visible in the CSS",
      ),
      tip(
        "Rearranging the layout for a phone is then just a new `grid-template-areas`, with one column.",
      ),
      check(
        "css-6-2-a",
        "What does `repeat(auto-fit, minmax(160px, 1fr))` do?",
        [
          "Makes exactly 160 columns",
          "Fits as many columns of at least 160px as there is room for",
          "Makes the grid 160px wide",
          "Repeats the page",
        ],
        1,
        "Columns are at least 160px, and as many as fit are made.",
      ),
      check(
        "css-6-2-b",
        "What does `grid-area: main` do?",
        [
          "Sets the main colour",
          "Puts the element in the area named main",
          "Makes the element main",
          "Nothing, it needs a number",
        ],
        1,
        "The names in `grid-template-areas` are matched by `grid-area`.",
      ),
    ],
    practice: {
      goal: "Make a gallery that fits as many 160px columns as it can, with a 16px gap.",
      files: styled(
        '<div class="gallery">\n  <div>1</div><div>2</div><div>3</div><div>4</div><div>5</div><div>6</div>\n</div>',
      ),
    },
  },

  /* ------------------------------------------------------------ Module 7: responsive */
  {
    id: "css-7-1",
    title: "Fluid by default",
    minutes: 10,
    blocks: [
      p(
        "More than half of the people who visit most Indian sites are on a phone. A page must fit any width without sideways scrolling. Start with the simple things, and add media queries only when you need to.",
      ),
      html(
        '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        "Without this, a phone pretends to be 980px wide and shrinks the page",
      ),
      css(
        "img {\n  max-width: 100%;\n  height: auto;\n}\n\n.container {\n  max-width: 800px;\n  margin: 0 auto;\n  padding: 0 16px;\n}",
        "Images never overflow; content has a limit, and is centred",
      ),
      list([
        "**Use `max-width`, not `width`,** for containers. It lets the box shrink on a small screen.",
        "**Use `rem` and `%`** instead of fixed pixels for text and widths, so they scale.",
        "**Let things wrap.** Flex and grid with `auto-fit` adapt with no extra rules.",
        "**Never fix a height** on a box with text. Let the text decide.",
      ]),
      warn(
        "A `width: 900px` on an element makes a phone scroll sideways. It is the commonest responsive bug.",
      ),
      check(
        "css-7-1-a",
        "How do you keep an image from overflowing its box?",
        ["width: 100px", "max-width: 100%", "overflow: none", "float: left"],
        1,
        "`max-width: 100%` stops it being wider than its container, and `height: auto` keeps its shape.",
      ),
      check(
        "css-7-1-b",
        "Why is `max-width: 800px` better than `width: 800px` on a container?",
        [
          "It is shorter",
          "It can shrink below 800px on a small screen",
          "It is faster",
          "There is no difference",
        ],
        1,
        "A max-width is a limit, not a demand, so the box can be narrower.",
      ),
    ],
    practice: {
      goal: "Make the image fit its box, and the container at most 800px wide and centred.",
      files: styled(
        '<div class="container">\n  <img src="photo.jpg" alt="Campus" />\n  <p>Welcome.</p>\n</div>',
      ),
    },
  },
  {
    id: "css-7-2",
    title: "Media queries, mobile first",
    minutes: 12,
    blocks: [
      p(
        "Sometimes a layout needs to change shape, not just shrink: three columns on a laptop, one on a phone. A **media query** applies rules only when a condition is true.",
      ),
      css(
        ".columns {\n  display: flex;\n  gap: 16px;\n}\n\n@media (max-width: 600px) {\n  .columns {\n    flex-direction: column;\n  }\n}",
        "At 600px wide or less, stack the columns",
      ),
      p(
        "The best habit is **mobile first**: write the small-screen layout as the plain rules, and add `min-width` queries that improve it as the screen grows. Small phones then load the simplest CSS.",
      ),
      css(
        ".grid {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 16px;\n}\n\n@media (min-width: 700px) {\n  .grid { grid-template-columns: repeat(2, 1fr); }\n}\n\n@media (min-width: 1000px) {\n  .grid { grid-template-columns: repeat(3, 1fr); }\n}",
        "One column, then two, then three",
      ),
      list([
        "Choose breakpoints where **your content** breaks, not for particular devices.",
        "Test by dragging the browser window narrower and wider, and with the browser's device mode.",
        "`@media (prefers-color-scheme: dark)` and `(prefers-reduced-motion: reduce)` ask about the visitor's settings, not the screen.",
      ]),
      check(
        "css-7-2-a",
        "What does mobile first mean?",
        [
          "Only phones are supported",
          "The small-screen layout is the base, and queries add to it as the screen grows",
          "Phones are tested last",
          "The page is built with an app",
        ],
        1,
        "Plain rules are for small screens and `min-width` queries enlarge the layout.",
      ),
      check(
        "css-7-2-b",
        "Which query applies at 700px wide **and above**?",
        ["(max-width: 700px)", "(min-width: 700px)", "(width: 700px)", "(screen: 700px)"],
        1,
        "`min-width: 700px` is true when the screen is at least 700px wide.",
      ),
    ],
    practice: {
      goal: "Start with one column, make it two from 700px, and three from 1000px.",
      files: styled(
        '<div class="grid">\n  <div>1</div><div>2</div><div>3</div><div>4</div>\n</div>',
      ),
    },
  },

  /* ------------------------------------------------------------ Module 8: motion */
  {
    id: "css-8-1",
    title: "Transitions: change that is not abrupt",
    minutes: 10,
    blocks: [
      p(
        "Without a transition, a hover colour changes in a single frame. A **transition** tells the browser to move from the old value to the new one over a short time, which makes an interface feel connected.",
      ),
      css(
        "button {\n  background-color: #1d4ed8;\n  transition: background-color 200ms ease;\n}\n\nbutton:hover,\nbutton:focus-visible {\n  background-color: #1e40af;\n}",
        "The colour fades over 200 milliseconds",
      ),
      list([
        "Put the transition on the **normal** state, not the `:hover` one, so it also eases back.",
        "It has up to four parts: the property, the duration, the easing (`ease`, `linear`, `ease-in-out`) and a delay.",
        "Animate `transform` and `opacity` where you can. They are cheap for the browser; animating `width` or `top` makes it redo the layout.",
        "Keep UI motion between about 150ms and 300ms. Longer feels slow.",
      ]),
      css(
        ".card {\n  transition: transform 150ms ease-out;\n}\n.card:hover {\n  transform: translateY(-4px);\n}",
        "A card that lifts a little",
      ),
      tip("Also style `:focus-visible`, so keyboard users get the same feedback as mouse users."),
      {
        type: "tryit",
        language: "html",
        code: tryPage(
          "<button>Hover me</button>",
          "button { padding: 12px 20px; border: 0; color: white; background: #1d4ed8; transition: background-color 400ms ease; }\nbutton:hover { background: #be123c; }",
        ),
        prompt: "Change the duration to 2s and watch it, then change it to 150ms.",
      },
      check(
        "css-8-1-a",
        "Where should `transition` be written?",
        ["On the :hover rule only", "On the normal state", "In the HTML", "On the body"],
        1,
        "On the normal state, so it applies both when the state changes and when it changes back.",
      ),
      check(
        "css-8-1-b",
        "Which two properties are cheapest to animate?",
        ["width and height", "top and left", "transform and opacity", "margin and padding"],
        2,
        "They do not force the page layout to be recalculated.",
      ),
    ],
    practice: {
      goal: "Make the button's background colour fade in 200ms when it is hovered.",
      files: styled("<button>Enrol</button>"),
    },
  },
  {
    id: "css-8-2",
    title: "Keyframes, and respecting reduced motion",
    minutes: 12,
    blocks: [
      p(
        "A transition goes from one state to another when something changes. For motion that runs by itself, such as a spinner, you describe the steps with **keyframes**, and run them with `animation`.",
      ),
      css(
        "@keyframes spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n.spinner {\n  animation: spin 1s linear infinite;\n}",
        "A spinner",
      ),
      p(
        "`animation: spin 1s linear infinite` names the keyframes, the time for one run, the easing, and how many times (`infinite` repeats forever).",
      ),
      p(
        "Motion can make some people ill: vestibular disorders are common. Operating systems have a setting, **reduce motion**, and CSS can read it. Respect it:",
      ),
      css(
        "@media (prefers-reduced-motion: reduce) {\n  .spinner {\n    animation: none;\n  }\n  * {\n    transition-duration: 0.01ms;\n  }\n}",
        "Turn the motion off for those who ask",
      ),
      warn(
        "Never use flashing more than three times a second. It can trigger seizures. And keep animations that carry information, such as a progress bar, available in another form.",
      ),
      check(
        "css-8-2-a",
        "What does `infinite` do in `animation: spin 1s linear infinite`?",
        ["Runs for infinite seconds in one go", "Repeats it forever", "Makes it slower", "Nothing"],
        1,
        "The animation count is infinite, so it loops.",
      ),
      check(
        "css-8-2-b",
        "Which query reads the visitor's reduce-motion setting?",
        [
          "(prefers-reduced-motion: reduce)",
          "(motion: off)",
          "(max-motion: 0)",
          "(prefers-color-scheme: dark)",
        ],
        0,
        "`prefers-reduced-motion: reduce` is true when they have asked for less motion.",
      ),
    ],
    practice: {
      goal: "Make the spinner turn forever, and stop it when reduced motion is asked for.",
      files: styled(
        '<div class="spinner"></div>',
        ".spinner {\n  width: 40px;\n  height: 40px;\n  border: 4px solid #cbd5e1;\n  border-top-color: #1d4ed8;\n  border-radius: 50%;\n}\n",
      ),
    },
  },

  /* ------------------------------------------------------------ Module 9: custom properties */
  {
    id: "css-9-1",
    title: "Variables: custom properties",
    minutes: 10,
    blocks: [
      p(
        "A site uses the same blue in forty places. If the brand changes, you do not want to find forty places. A **custom property** stores a value once, with a name that starts with two hyphens, and you use it with `var()`.",
      ),
      css(
        ":root {\n  --brand: #0b5fff;\n  --space: 8px;\n}\n\nh1 {\n  color: var(--brand);\n}\n\n.btn {\n  background-color: var(--brand);\n  padding: var(--space) calc(var(--space) * 2);\n}",
        "Define once on :root, use anywhere",
      ),
      list([
        "`:root` is the top of the page (the `html` element), so everything inherits the property.",
        "Unlike a Sass variable, a custom property is live: it follows the cascade, and can change at run time, even from JavaScript.",
        "`var(--brand, blue)` gives a **fallback** for when the property is not defined.",
        "`calc()` can do sums with them: `calc(var(--space) * 2)`.",
      ]),
      tip(
        "Name by purpose, not by value: `--brand` and `--danger`, not `--blue` and `--red`. Then you can change the colour without lying in the name.",
      ),
      check(
        "css-9-1-a",
        "How does a custom property's name start?",
        ["One hyphen", "Two hyphens", "A dollar sign", "A hash"],
        1,
        "Custom properties are written `--name`.",
      ),
      check(
        "css-9-1-b",
        "Where is the best place to define values the whole page uses?",
        [".body", ":root", "p", "@media"],
        1,
        "`:root` is the page's top element, so every element inherits them.",
      ),
    ],
    practice: {
      goal: "Define --brand on :root, and use it for the heading colour and the button background.",
      files: styled('<h1>Witness</h1>\n<button class="btn">Start</button>'),
    },
  },
  {
    id: "css-9-2",
    title: "Light and dark themes",
    minutes: 12,
    blocks: [
      p(
        "Custom properties make a dark theme short. Write every colour as a property, and a theme is a different set of values.",
      ),
      css(
        ':root {\n  --bg: #ffffff;\n  --text: #111827;\n}\n\n[data-theme="dark"] {\n  --bg: #0f172a;\n  --text: #e2e8f0;\n}\n\nbody {\n  background-color: var(--bg);\n  color: var(--text);\n}',
        "The rules never change: only the values do",
      ),
      p(
        "A script sets `data-theme` on `html` when the visitor picks a theme. To follow their system setting with no script, use a media query:",
      ),
      css(
        "@media (prefers-color-scheme: dark) {\n  :root {\n    --bg: #0f172a;\n    --text: #e2e8f0;\n  }\n}",
        "Follow the system",
      ),
      list([
        "Check **contrast** in both themes: body text needs at least 4.5 to 1.",
        "Do not use pure black on pure white for long text; slightly softer is easier to read.",
        "Store the visitor's choice (in `localStorage`) and apply it before the page paints, so it does not flash.",
      ]),
      check(
        "css-9-2-a",
        "What changes between a light theme and a dark one?",
        ["Every rule", "The values of the custom properties", "The HTML", "The fonts"],
        1,
        "The rules use `var()`, so only the values behind the names change.",
      ),
      check(
        "css-9-2-b",
        "Which query follows the visitor's system setting?",
        [
          "(prefers-color-scheme: dark)",
          "(dark-mode: on)",
          "(theme: dark)",
          "(prefers-contrast: dark)",
        ],
        0,
        "`prefers-color-scheme: dark` is true when the system is in dark mode.",
      ),
    ],
    practice: {
      goal: "Define --bg and --text for light, override them for [data-theme=dark], and use them on body.",
      files: styled("<h1>Witness</h1>\n<p>Learn to code.</p>"),
    },
  },

  /* ------------------------------------------------------------ Module 10: architecture */
  {
    id: "css-10-1",
    title: "Names and low specificity",
    minutes: 10,
    blocks: [
      p(
        "Small CSS is easy. Large CSS goes wrong in a typical way: a rule does not apply, so someone adds `!important`, and then a different rule needs a stronger one. Keep CSS maintainable by keeping specificity **low and flat**.",
      ),
      list([
        "**Style with classes.** Not with ids (too strong, and cannot be reused) and not with long selector chains like `div.content ul li a`.",
        "**Avoid `!important`.** It is a sign that the cascade is out of order. Fix the order, not the weight.",
        "**Name by what a thing is, not how it looks.** `.card` and not `.blue-box`.",
      ]),
      p(
        "**BEM** (Block, Element, Modifier) is a naming habit that keeps selectors flat. A **block** is a component, an **element** is a part of it (`__`), and a **modifier** is a variation (`--`).",
      ),
      css(
        ".card { border: 1px solid #cbd5e1; padding: 16px; }\n.card__title { font-size: 1.25rem; }\n.card__body { color: #475569; }\n.card--featured { border-color: #f59e0b; }",
        "A card, its parts, and a featured variation",
      ),
      html(
        '<article class="card card--featured">\n  <h2 class="card__title">Course</h2>\n  <p class="card__body">Details.</p>\n</article>',
        "Every selector is one class: the same weight, so order decides",
      ),
      warn(
        "A modifier must come **after** its block in the stylesheet. With the same specificity, the later rule wins.",
      ),
      check(
        "css-10-1-a",
        "Why avoid styling with ids?",
        [
          "Ids are slower",
          "Their specificity is high, so they are hard to override",
          "Ids are not allowed in CSS",
          "They need JavaScript",
        ],
        1,
        "An id beats a class, so later changes need an even stronger selector.",
      ),
      check(
        "css-10-1-b",
        "In BEM, what is `card__title`?",
        ["A block", "An element of the card block", "A modifier", "An id"],
        1,
        "Two underscores mark an element, a part of the block.",
      ),
    ],
    practice: {
      goal: "Style a card with BEM names, and make the featured card's border amber.",
      files: styled(
        '<article class="card card--featured">\n  <h2 class="card__title">Course</h2>\n  <p class="card__body">Details.</p>\n</article>',
      ),
    },
  },
  {
    id: "css-10-2",
    title: "Cascade layers",
    minutes: 12,
    blocks: [
      p(
        "Even with low specificity, the order of rules across many files is easy to get wrong. **Cascade layers** let you state the order once, so that a later layer beats an earlier one **whatever the specificity**.",
      ),
      css(
        "@layer reset, base, components, utilities;\n\n@layer reset {\n  * { box-sizing: border-box; margin: 0; }\n}\n\n@layer base {\n  body { font-family: system-ui, sans-serif; line-height: 1.5; }\n}\n\n@layer components {\n  .btn { padding: 8px 16px; border-radius: 6px; }\n}\n\n@layer utilities {\n  .hidden { display: none; }\n}",
        "One line decides the order of everything below it",
      ),
      list([
        "The first line lists the layers, from weakest to strongest.",
        "A rule in a later layer wins over one in an earlier layer, even with a weaker selector.",
        "Rules **outside** any layer beat every layer. So library CSS in a layer cannot defeat your own.",
        "A typical order: reset, base, components, utilities.",
      ]),
      tip(
        "Splitting CSS into files (reset, base, components) and importing each into a layer gives a project a clear shape that new people can follow.",
      ),
      check(
        "css-10-2-a",
        "In `@layer reset, base, components;`, which layer wins?",
        ["reset", "base", "components", "They tie"],
        2,
        "Later layers beat earlier ones, so components is strongest of these three.",
      ),
      check(
        "css-10-2-b",
        "Does selector specificity decide between two layers?",
        ["Yes, always", "No, the layer order decides first", "Only for ids", "Only in dark mode"],
        1,
        "Layer order is checked before specificity.",
      ),
    ],
    practice: {
      goal: "Declare the layers reset, base and components, and put a .btn rule in components.",
      files: styled('<button class="btn">Enrol</button>'),
    },
  },

  /* ------------------------------------------------------------ Module 11: modern CSS */
  {
    id: "css-11-1",
    title: "Fluid type, aspect ratios and :has()",
    minutes: 12,
    blocks: [
      p(
        "CSS has gained features that used to need JavaScript or tricks. Three are worth knowing first.",
      ),
      css(
        "h1 {\n  font-size: clamp(1.5rem, 4vw, 3rem);\n}",
        "`clamp(min, preferred, max)`: grows with the screen, between two limits",
      ),
      css(
        ".thumb {\n  aspect-ratio: 16 / 9;\n  width: 100%;\n  object-fit: cover;\n}",
        "A box that keeps its shape, and a picture that fills it",
      ),
      css(
        ".field:has(input:invalid) {\n  border-color: #dc2626;\n}",
        ":has() styles a parent from what is inside it",
      ),
      list([
        "`clamp()` is a one-line replacement for a handful of media queries on font sizes.",
        "`aspect-ratio` stops the layout jumping while an image loads.",
        "`:has()` selects an element **that has** a given child or state: a form field with an invalid input, a card with an image. Before it, this needed JavaScript.",
        "`:is()` shortens lists: `:is(h1, h2, h3) a` instead of three selectors.",
      ]),
      warn(
        "`:has()` is supported in all current browsers, but test it before relying on it for something essential.",
      ),
      check(
        "css-11-1-a",
        "In `clamp(1.5rem, 4vw, 3rem)`, what is `1.5rem`?",
        ["The preferred size", "The smallest allowed size", "The largest size", "The step"],
        1,
        "The first value is the minimum; the last is the maximum.",
      ),
      check(
        "css-11-1-b",
        "What does `.field:has(input:invalid)` select?",
        [
          "Every invalid input",
          "A .field that contains an invalid input",
          "The input's label",
          "Nothing",
        ],
        1,
        "`:has()` selects the element that has a matching descendant.",
      ),
    ],
    practice: {
      goal: "Make the heading fluid with clamp, and the thumbnail a 16 / 9 box.",
      files: styled('<h1>Witness</h1>\n<img class="thumb" src="cover.jpg" alt="Cover" />'),
    },
  },
  {
    id: "css-11-2",
    title: "Container queries and nesting",
    minutes: 12,
    blocks: [
      p(
        "A media query asks about the **screen**. But a card might sit in a wide main column on one page and a narrow sidebar on another, with the same screen. A **container query** asks about the card's **container** instead, so a component can adapt wherever it is placed.",
      ),
      css(
        ".card-list {\n  container-type: inline-size;\n}\n\n.card {\n  display: flex;\n  flex-direction: column;\n}\n\n@container (min-width: 400px) {\n  .card {\n    flex-direction: row;\n  }\n}",
        "The card goes sideways when its container is at least 400px wide",
      ),
      p(
        "**Nesting** lets you write a component's rules inside it, as a preprocessor like Sass did, in plain CSS:",
      ),
      css(
        ".card {\n  padding: 16px;\n\n  & h2 {\n    font-size: 1.25rem;\n  }\n\n  &:hover {\n    box-shadow: 0 2px 8px rgb(0 0 0 / 0.15);\n  }\n}",
        "`&` stands for the parent selector",
      ),
      list([
        "`container-type: inline-size` makes an element a container for width queries.",
        "Nested rules keep a component's styles together, but keep the nesting shallow (two levels at most), or specificity creeps back.",
      ]),
      check(
        "css-11-2-a",
        "What does a container query ask about?",
        ["The screen width", "The width of a parent container", "The device type", "The font size"],
        1,
        "It responds to the size of the container, not the screen.",
      ),
      check(
        "css-11-2-b",
        "What does `&` mean in a nested rule?",
        ["And", "The parent selector", "Any element", "A comment"],
        1,
        "`&` refers to the selector of the rule it is inside.",
      ),
    ],
    practice: {
      goal: "Make .card-list a container, and turn the card into a row when it is at least 400px wide.",
      files: styled(
        '<div class="card-list">\n  <div class="card">\n    <h2>Course</h2>\n    <p>Details.</p>\n  </div>\n</div>',
      ),
    },
  },
];
