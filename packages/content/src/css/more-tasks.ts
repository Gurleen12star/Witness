import type { Check, Task } from "@witness/shared";
import { p, page, sheet, style, styleAt } from "../helpers.js";

const LINK = '<link rel="stylesheet" href="style.css" />';

/** A page that links style.css, with the stylesheet to start from. */
export const styledPage = (
  title: string,
  body: string,
  css = "/* Your CSS here */\n",
  htmlTag = "",
) => ({
  "index.html": htmlTag
    ? page(title, body, LINK).replace('<html lang="en">', htmlTag)
    : page(title, body, LINK),
  "style.css": css,
});

type Spec = {
  id: string;
  title: string;
  statement: string[];
  starter: Task["starter"];
  checks: Check[];
  hints: [string, string, string];
};

const make = (spec: Spec): Task => {
  const isTest = /^css-(it|at)-/.test(spec.id);
  const parts = /^css-(\d+)-(easy|medium|hard)$/.exec(spec.id);
  return {
    id: spec.id,
    moduleId: isTest ? "css-test" : `css-${parts?.[1]}`,
    difficulty: isTest ? "medium" : (parts?.[2] as Task["difficulty"]),
    title: spec.title,
    language: "html",
    statement: spec.statement.map(p),
    examples: [{ input: "", output: spec.title }],
    starter: spec.starter,
    visibleChecks: spec.checks,
    hints: isTest ? ["", "", ""] : spec.hints,
    flowchartRequired: false,
  };
};

const PHONE = "@media (max-width: 600px)";

/** CSS, Intermediate and Advanced: three tasks per module (5 to 11), then test questions. */
export const cssMoreTasks: Task[] = [
  /* ------------------------------------------------------------ Module 5: flexbox */
  make({
    id: "css-5-easy",
    title: "A menu in a row",
    statement: [
      "The menu stacks its items. Make `.menu` a **flex** container: items in a row, **16px** apart, spread from the start to the end of the row with `space-between`.",
    ],
    starter: styledPage(
      "Menu",
      '<nav>\n  <ul class="menu">\n    <li>Home</li>\n    <li>Courses</li>\n    <li>Contact</li>\n  </ul>\n</nav>',
      ".menu {\n  list-style: none;\n  padding: 0;\n}\n",
    ),
    checks: [
      style(".menu", "display", "The menu is a flex container", "flex"),
      style(".menu", "justify-content", "The items are spread out", "space-between"),
      style(".menu", "gap", "There is a 16px gap", "16px"),
    ],
    hints: [
      "The container is the parent of the items. Which element is that?",
      "display: flex goes on the ul, and so do justify-content and gap.",
      ".menu { display: flex; justify-content: space-between; gap: 16px; }",
    ],
  }),
  make({
    id: "css-5-medium",
    title: "Centre it both ways",
    statement: [
      "Centre the heading and the paragraph in the middle of `.hero`, both ways, with the heading above the paragraph. Use flex on `.hero`: a **column**, centred along both axes. Keep its `min-height`.",
    ],
    starter: styledPage(
      "Welcome",
      '<div class="hero">\n  <h1>Welcome</h1>\n  <p>Learn to code, in your own words.</p>\n</div>',
      ".hero {\n  min-height: 300px;\n  background-color: #e0f2fe;\n}\n",
    ),
    checks: [
      style(".hero", "display", "The hero is a flex container", "flex"),
      style(".hero", "flex-direction", "The items are in a column", "column"),
      style(".hero", "justify-content", "They are centred down the column", "center"),
      style(".hero", "align-items", "They are centred across it", "center"),
    ],
    hints: [
      "Two axes: with a column, the main axis is vertical.",
      "justify-content works along the main axis, align-items across it.",
      ".hero { display: flex; flex-direction: column; justify-content: center; align-items: center; }",
    ],
  }),
  make({
    id: "css-5-hard",
    title: "Cards that share the row",
    statement: [
      "Make `.cards` a flex container that **wraps**, with a **16px** gap. Each `.card` should be able to grow to share the line, shrink if it has to, and start at **200px** (`flex: 1 1 200px`).",
    ],
    starter: styledPage(
      "Cards",
      '<div class="cards">\n  <div class="card">Maths</div>\n  <div class="card">Physics</div>\n  <div class="card">Chemistry</div>\n  <div class="card">Biology</div>\n  <div class="card">English</div>\n</div>',
      ".card {\n  padding: 16px;\n  background-color: #f1f5f9;\n}\n",
    ),
    checks: [
      style(".cards", "display", "The cards are in a flex container", "flex"),
      style(".cards", "flex-wrap", "They wrap", "wrap"),
      style(".cards", "gap", "There is a 16px gap", "16px"),
      style(".card", "flex-grow", "A card grows", "1"),
      style(".card", "flex-basis", "A card starts at 200px", "200px"),
    ],
    hints: [
      "The container needs three things: flex, wrapping, and a gap.",
      "flex has three parts: grow, shrink and basis.",
      ".cards { display: flex; flex-wrap: wrap; gap: 16px; } .card { flex: 1 1 200px; }",
    ],
  }),

  /* ------------------------------------------------------------ Module 6: grid */
  make({
    id: "css-6-easy",
    title: "Three equal columns",
    statement: ["Lay the six boxes out in a **grid** of three equal columns, **16px** apart."],
    starter: styledPage(
      "Gallery",
      '<div class="gallery">\n  <div>1</div>\n  <div>2</div>\n  <div>3</div>\n  <div>4</div>\n  <div>5</div>\n  <div>6</div>\n</div>',
      ".gallery div {\n  padding: 24px;\n  background-color: #bfdbfe;\n}\n",
    ),
    checks: [
      style(".gallery", "display", "The gallery is a grid", "grid"),
      style(
        ".gallery",
        "grid-template-columns",
        "Three equal columns",
        "repeat(3,1fr)",
        "1fr 1fr 1fr",
      ),
      style(".gallery", "gap", "There is a 16px gap", "16px"),
    ],
    hints: [
      "Which property turns an element into a grid?",
      "The columns are described by grid-template-columns, with fr units.",
      ".gallery { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }",
    ],
  }),
  make({
    id: "css-6-medium",
    title: "A page layout",
    statement: [
      "Make `.layout` a grid with a **200px** menu column and a main column that takes the rest, with a **24px** gap. The `header` and the `footer` each run across **both** columns.",
    ],
    starter: styledPage(
      "Layout",
      '<div class="layout">\n  <header>Header</header>\n  <nav>Menu</nav>\n  <main>Content</main>\n  <footer>Footer</footer>\n</div>',
      "header,\nnav,\nmain,\nfooter {\n  padding: 12px;\n  background-color: #e2e8f0;\n}\n",
    ),
    checks: [
      style(".layout", "display", "The layout is a grid", "grid"),
      style(".layout", "grid-template-columns", "A 200px column and the rest", "200px 1fr"),
      style("header", "grid-column", "The header spans both columns", "1 / -1", "1/-1", "span 2"),
      style("footer", "grid-column", "The footer spans both columns", "1 / -1", "1/-1", "span 2"),
    ],
    hints: [
      "Two columns: a fixed one, and one that takes what is left.",
      "grid-column: 1 / -1 runs from the first grid line to the last.",
      ".layout { display: grid; grid-template-columns: 200px 1fr; gap: 24px; } header, footer { grid-column: 1 / -1; }",
    ],
  }),
  make({
    id: "css-6-hard",
    title: "A gallery that fits itself",
    statement: [
      "Make `.gallery` a grid that fits **as many columns as it can**, each at least **160px** and sharing the leftover room: `repeat(auto-fit, minmax(160px, 1fr))`. Keep a **16px** gap, and let the box with the class `item--wide` span **two** columns.",
    ],
    starter: styledPage(
      "Gallery",
      '<div class="gallery">\n  <div class="item item--wide">Wide</div>\n  <div class="item">2</div>\n  <div class="item">3</div>\n  <div class="item">4</div>\n  <div class="item">5</div>\n</div>',
      ".item {\n  padding: 24px;\n  background-color: #bfdbfe;\n}\n",
    ),
    checks: [
      style(".gallery", "display", "The gallery is a grid", "grid"),
      sheet(
        "repeat\\(\\s*auto-(fit|fill)\\s*,\\s*minmax\\(\\s*160px\\s*,\\s*1fr\\s*\\)\\s*\\)",
        "As many columns of at least 160px as fit",
      ),
      style(".gallery", "gap", "There is a 16px gap", "16px"),
      style(
        ".item--wide",
        "grid-column",
        "The wide item spans two columns",
        "span 2",
        "1 / 3",
        "1/3",
      ),
    ],
    hints: [
      "Two functions work together: repeat and minmax.",
      "auto-fit goes where the number of columns would be.",
      "grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); and .item--wide { grid-column: span 2; }",
    ],
  }),

  /* ------------------------------------------------------------ Module 7: responsive */
  make({
    id: "css-7-easy",
    title: "Fit any screen",
    statement: [
      "On a phone this page scrolls sideways, because the box and the picture have fixed widths. Replace them: the container is **at most 800px** wide and **centred** (`margin: 0 auto`), and the image is never wider than its box (`max-width: 100%`) and keeps its shape (`height: auto`).",
    ],
    starter: styledPage(
      "Campus",
      '<div class="container">\n  <img src="campus.jpg" alt="The campus" />\n  <p>Welcome to the campus.</p>\n</div>',
      ".container {\n  width: 900px;\n}\n\nimg {\n  width: 1200px;\n}\n",
    ),
    checks: [
      style(".container", "max-width", "The container has a limit of 800px", "800px"),
      style(".container", "margin-left", "It is centred", "auto"),
      style("img", "max-width", "The image never overflows", "100%"),
      style("img", "height", "It keeps its shape", "auto"),
    ],
    hints: [
      "A width is a demand. Which property is a limit instead?",
      "margin: 0 auto centres a box that has a width limit.",
      ".container { max-width: 800px; margin: 0 auto; } img { max-width: 100%; height: auto; }",
    ],
  }),
  make({
    id: "css-7-medium",
    title: "Stack on a phone",
    statement: [
      "The two columns are side by side, which is too tight on a phone. At **600px wide or less**, stack them (`flex-direction: column`) and tighten the gap to **8px**. Do not change the wide layout.",
    ],
    starter: styledPage(
      "Columns",
      '<div class="columns">\n  <div class="col">Notes</div>\n  <div class="col">Practice</div>\n</div>',
      ".columns {\n  display: flex;\n  gap: 16px;\n}\n\n.col {\n  flex: 1;\n}\n",
    ),
    checks: [
      styleAt(PHONE, ".columns", "flex-direction", "On a phone the columns stack", "column"),
      styleAt(PHONE, ".columns", "gap", "On a phone the gap is 8px", "8px"),
    ],
    hints: [
      "Which rule applies only when the screen is narrow?",
      "A media query with max-width wraps the rules for small screens.",
      "@media (max-width: 600px) { .columns { flex-direction: column; gap: 8px; } }",
    ],
  }),
  make({
    id: "css-7-hard",
    title: "Mobile first: one, two, three columns",
    statement: [
      "Build the grid **mobile first**. The plain rule is one column (`1fr`). From **700px** wide it has two equal columns, and from **1000px** wide, three. Use `min-width` queries, and no `max-width`.",
    ],
    starter: styledPage(
      "Courses",
      '<div class="grid">\n  <div>HTML</div>\n  <div>CSS</div>\n  <div>JavaScript</div>\n  <div>React</div>\n  <div>Node</div>\n  <div>SQL</div>\n</div>',
      ".grid {\n  display: grid;\n  gap: 16px;\n}\n",
    ),
    checks: [
      style(".grid", "grid-template-columns", "The plain rule is one column", "1fr"),
      styleAt(
        "@media (min-width: 700px)",
        ".grid",
        "grid-template-columns",
        "From 700px, two columns",
        "repeat(2,1fr)",
        "1fr 1fr",
      ),
      styleAt(
        "@media (min-width: 1000px)",
        ".grid",
        "grid-template-columns",
        "From 1000px, three columns",
        "repeat(3,1fr)",
        "1fr 1fr 1fr",
      ),
    ],
    hints: [
      "The plain rule is for the smallest screen.",
      "Each query adds to the layout, so write the 700px one before the 1000px one.",
      ".grid { grid-template-columns: 1fr; } @media (min-width: 700px) { ... repeat(2, 1fr) } @media (min-width: 1000px) { ... repeat(3, 1fr) }",
    ],
  }),

  /* ------------------------------------------------------------ Module 8: motion */
  make({
    id: "css-8-easy",
    title: "Fade the button",
    statement: [
      "The button's colour changes in a single jump. Make it fade: transition the **background-color** over **200ms**, and on hover (and `:focus-visible`) change the background to **#1e40af**.",
    ],
    starter: styledPage(
      "Enrol",
      "<button>Enrol now</button>",
      "button {\n  padding: 12px 24px;\n  border: 0;\n  color: #ffffff;\n  background-color: #1d4ed8;\n}\n",
    ),
    checks: [
      style(
        "button",
        "transition-property",
        "The background colour is what changes",
        "background-color",
      ),
      style("button", "transition-duration", "It takes 200ms", "200ms", "0.2s", ".2s"),
      sheet(
        "button:hover[^{]*\\{[^}]*background(-color)?:\\s*#1e40af",
        "Hovering darkens the button",
      ),
    ],
    hints: [
      "A transition goes on the normal state, so it also eases back.",
      "transition names the property and the time.",
      "button { transition: background-color 200ms ease; } button:hover, button:focus-visible { background-color: #1e40af; }",
    ],
  }),
  make({
    id: "css-8-medium",
    title: "A spinner",
    statement: [
      "Make the circle spin. Write **@keyframes spin** that rotates to **360deg**, and give `.spinner` the animation: **1 second**, **linear**, repeating **forever**.",
    ],
    starter: styledPage(
      "Loading",
      '<div class="spinner"></div>',
      ".spinner {\n  width: 40px;\n  height: 40px;\n  border: 4px solid #cbd5e1;\n  border-top-color: #1d4ed8;\n  border-radius: 50%;\n}\n",
    ),
    checks: [
      sheet("@keyframes\\s+spin\\b", "There are keyframes called spin"),
      sheet("rotate\\(\\s*360deg\\s*\\)", "They rotate a full turn"),
      style(".spinner", "animation-name", "The spinner uses them", "spin"),
      style(".spinner", "animation-duration", "A turn takes one second", "1s"),
      sheet("animation:[^;}]*infinite", "It repeats forever"),
    ],
    hints: [
      "Two parts: the keyframes, and the animation that uses them.",
      "In the keyframes, to { transform: rotate(360deg); } is enough.",
      "@keyframes spin { to { transform: rotate(360deg); } } .spinner { animation: spin 1s linear infinite; }",
    ],
  }),
  make({
    id: "css-8-hard",
    title: "Respect reduced motion",
    statement: [
      "The badge pulses forever and the card lifts with a transition. Some visitors have asked their device for less motion. Add a `prefers-reduced-motion: reduce` query that sets `.badge` to `animation: none` and `.card` to `transition: none`. The normal rules stay as they are.",
    ],
    starter: styledPage(
      "Offers",
      '<span class="badge">New</span>\n<div class="card">Course</div>',
      "@keyframes pulse {\n  50% {\n    opacity: 0.4;\n  }\n}\n\n.badge {\n  animation: pulse 2s ease-in-out infinite;\n}\n\n.card {\n  transition: transform 200ms ease;\n}\n",
    ),
    checks: [
      styleAt(
        "@media (prefers-reduced-motion: reduce)",
        ".badge",
        "animation",
        "The badge stops pulsing",
        "none",
      ),
      styleAt(
        "@media (prefers-reduced-motion: reduce)",
        ".card",
        "transition",
        "The card has no transition",
        "none",
      ),
    ],
    hints: [
      "The query is about the visitor's settings, not the screen.",
      "Put it after the normal rules so it wins.",
      "@media (prefers-reduced-motion: reduce) { .badge { animation: none; } .card { transition: none; } }",
    ],
  }),

  /* ------------------------------------------------------------ Module 9: custom properties */
  make({
    id: "css-9-easy",
    title: "One brand colour",
    statement: [
      "The same blue is typed twice. Store it once: define `--brand` as **#0b5fff** on `:root`, and use `var(--brand)` for the heading's colour and the button's background.",
    ],
    starter: styledPage(
      "Witness",
      '<h1>Witness</h1>\n<button class="btn">Start learning</button>',
      "h1 {\n  color: #0b5fff;\n}\n\n.btn {\n  background-color: #0b5fff;\n  color: #ffffff;\n}\n",
    ),
    checks: [
      style(":root", "--brand", "--brand is defined on :root", "#0b5fff"),
      style("h1", "color", "The heading uses it", "var(--brand)"),
      style(".btn", "background-color", "The button uses it", "var(--brand)"),
    ],
    hints: [
      "A custom property name starts with two hyphens.",
      ":root is where values for the whole page are defined.",
      ":root { --brand: #0b5fff; } h1 { color: var(--brand); } .btn { background-color: var(--brand); }",
    ],
  }),
  make({
    id: "css-9-medium",
    title: "A spacing scale",
    statement: [
      "Make spacing consistent. Define `--space: 8px` on `:root`. The card's padding is **twice** the space and its bottom margin is **four times** it, using `calc(var(--space) * 2)` and `calc(var(--space) * 4)`.",
    ],
    starter: styledPage(
      "Cards",
      '<div class="card">First</div>\n<div class="card">Second</div>',
      ".card {\n  padding: 16px;\n  margin-bottom: 32px;\n  background-color: #f1f5f9;\n}\n",
    ),
    checks: [
      style(":root", "--space", "--space is 8px", "8px"),
      style(
        ".card",
        "padding",
        "The padding is twice the space",
        "calc(var(--space) * 2)",
        "calc(var(--space)*2)",
      ),
      style(
        ".card",
        "margin-bottom",
        "The margin is four times the space",
        "calc(var(--space) * 4)",
        "calc(var(--space)*4)",
      ),
    ],
    hints: [
      "calc() can use a custom property, with var().",
      "Write the number after a *: calc(var(--space) * 2).",
      ":root { --space: 8px; } .card { padding: calc(var(--space) * 2); margin-bottom: calc(var(--space) * 4); }",
    ],
  }),
  make({
    id: "css-9-hard",
    title: "A dark theme",
    statement: [
      'This page is set to the dark theme (`data-theme="dark"` on `html`). Write both themes with custom properties. On `:root`: `--bg` **#ffffff** and `--text` **#111827**. Then `[data-theme="dark"]` changes them to **#0f172a** and **#e2e8f0**. The body uses `var(--bg)` and `var(--text)`.',
      "Write the dark rule **after** the light one: both have the same specificity, so the later one wins.",
    ],
    starter: styledPage(
      "Theme",
      "<h1>Witness</h1>\n<p>Learn to code.</p>",
      "body {\n  background-color: #ffffff;\n  color: #111827;\n}\n",
      '<html lang="en" data-theme="dark">',
    ),
    checks: [
      style("body", "background-color", "The body uses --bg", "var(--bg)"),
      style("body", "color", "The body uses --text", "var(--text)"),
      style("body", "--bg", "The dark background is #0f172a", "#0f172a"),
      style("body", "--text", "The dark text is #e2e8f0", "#e2e8f0"),
    ],
    hints: [
      "The body's rules never mention a colour: only variables.",
      ':root has the light values; [data-theme="dark"] has the dark ones.',
      ':root { --bg: #ffffff; --text: #111827; } [data-theme="dark"] { --bg: #0f172a; --text: #e2e8f0; } body { background-color: var(--bg); color: var(--text); }',
    ],
  }),

  /* ------------------------------------------------------------ Module 10: architecture */
  make({
    id: "css-10-easy",
    title: "Remove the !important",
    statement: [
      "The Pay button should be **green** (`.btn--primary` says so), but it is red, because an id rule with `!important` beats it. Fix the cascade the right way: **delete the id rule**. The stylesheet should have no id selectors and no `!important`.",
    ],
    starter: styledPage(
      "Pay",
      '<button id="submit" class="btn btn--primary">Pay now</button>',
      ".btn {\n  padding: 8px 16px;\n  border: 0;\n}\n\n.btn--primary {\n  background-color: #16a34a;\n  color: #ffffff;\n}\n\n#submit {\n  background-color: #dc2626 !important;\n}\n",
    ),
    checks: [
      style("button", "background-color", "The button is green", "#16a34a"),
      sheet("^(?!.*!\\s*important)", "There is no !important"),
      sheet("^(?!.*#submit)", "There is no id selector"),
    ],
    hints: [
      "Which rule is making the button red?",
      "Do not fight it with another !important: remove it.",
      "Delete the #submit rule. The .btn--primary rule then wins.",
    ],
  }),
  make({
    id: "css-10-medium",
    title: "A BEM card",
    statement: [
      "Style the cards using their BEM names. `.card` has a **1px solid #cbd5e1** border and **16px** padding. `.card__title` is **1.25rem**. The featured card (`.card--featured`) has an **#f59e0b** border colour. Write the modifier **after** the block.",
    ],
    starter: styledPage(
      "Courses",
      '<article class="card">\n  <h2 class="card__title">HTML</h2>\n  <p class="card__body">Pages.</p>\n</article>\n<article class="card card--featured">\n  <h2 class="card__title">CSS</h2>\n  <p class="card__body">Style.</p>\n</article>',
    ),
    checks: [
      style(".card", "border-top-width", "The card has a 1px border", "1px"),
      style(".card__title", "font-size", "The title is 1.25rem", "1.25rem"),
      style(".card--featured", "border-top-color", "The featured card is amber", "#f59e0b"),
    ],
    hints: [
      "Each selector is one class.",
      "border-color changes only the colour of an existing border.",
      ".card { border: 1px solid #cbd5e1; padding: 16px; } .card__title { font-size: 1.25rem; } .card--featured { border-color: #f59e0b; }",
    ],
  }),
  make({
    id: "css-10-hard",
    title: "Cascade layers",
    statement: [
      "Organise this stylesheet into layers. First declare the order: `@layer reset, base, components;`. Then put the `*` rule in **reset**, the `body` rule in **base**, and the `.btn` rule in **components**.",
    ],
    starter: styledPage(
      "Layers",
      '<button class="btn">Enrol</button>',
      "* {\n  margin: 0;\n  box-sizing: border-box;\n}\n\nbody {\n  font-family: system-ui, sans-serif;\n}\n\n.btn {\n  padding: 8px 16px;\n  border-radius: 6px;\n}\n",
    ),
    checks: [
      sheet("@layer\\s+reset\\s*,\\s*base\\s*,\\s*components\\s*;", "The order is declared"),
      sheet("@layer\\s+reset\\s*\\{[^}]*\\{[^}]*margin:\\s*0", "The reset rule is in reset"),
      sheet("@layer\\s+base\\s*\\{[^}]*\\{[^}]*font-family", "The body rule is in base"),
      sheet("@layer\\s+components\\s*\\{[^}]*\\{[^}]*padding", "The button rule is in components"),
    ],
    hints: [
      "The first line lists the layers from weakest to strongest.",
      "A layer is @layer name { ...your rules... }.",
      "@layer reset, base, components; then @layer reset { * { ... } } and so on.",
    ],
  }),

  /* ------------------------------------------------------------ Module 11: modern CSS */
  make({
    id: "css-11-easy",
    title: "A fluid heading and a 16 by 9 picture",
    statement: [
      "Make the heading grow with the screen, between **1.5rem** and **3rem**, preferring **4vw** (`clamp(1.5rem, 4vw, 3rem)`). The thumbnail is a **16 / 9** box that fills its width, and the picture covers it (`object-fit: cover`).",
    ],
    starter: styledPage(
      "Witness",
      '<h1>Witness</h1>\n<img class="thumb" src="cover.jpg" alt="The cover" />',
      "h1 {\n  font-size: 2rem;\n}\n",
    ),
    checks: [
      style("h1", "font-size", "The heading is fluid", "clamp(1.5rem,4vw,3rem)"),
      style(".thumb", "aspect-ratio", "The thumbnail is 16 / 9", "16 / 9", "16/9"),
      style(".thumb", "object-fit", "The picture covers the box", "cover"),
    ],
    hints: [
      "clamp takes three values: smallest, preferred and largest.",
      "aspect-ratio takes two numbers with a slash.",
      "h1 { font-size: clamp(1.5rem, 4vw, 3rem); } .thumb { aspect-ratio: 16 / 9; width: 100%; object-fit: cover; }",
    ],
  }),
  make({
    id: "css-11-medium",
    title: "Style the field that is wrong",
    statement: [
      "Use `:has()` to give a `.field` a **#dc2626** border colour when it contains an invalid input (`.field:has(input:invalid)`). Write the label rule **nested** inside `.field`: `& label` is **600** weight. `.field` has **8px** padding.",
    ],
    starter: styledPage(
      "Sign up",
      '<div class="field">\n  <label for="email">Email</label>\n  <input id="email" type="email" required />\n</div>',
      ".field {\n  margin-bottom: 12px;\n  border: 1px solid #cbd5e1;\n}\n",
    ),
    checks: [
      style(".field", "padding", "The field has 8px padding", "8px"),
      sheet(
        "\\.field:has\\(\\s*input:invalid\\s*\\)\\s*\\{[^}]*border-color:\\s*#dc2626",
        "An invalid field has a red border",
      ),
      sheet(
        "\\.field\\s*\\{[^}]*&\\s*label\\s*\\{[^}]*font-weight:\\s*600",
        "The label rule is nested",
      ),
    ],
    hints: [
      ":has() takes a selector for what the element contains.",
      "Inside a rule, & stands for the parent selector.",
      ".field:has(input:invalid) { border-color: #dc2626; } .field { padding: 8px; & label { font-weight: 600; } }",
    ],
  }),
  make({
    id: "css-11-hard",
    title: "A card that adapts to its container",
    statement: [
      "Make the card respond to **its container**, not the screen. `.card-list` is a container for width (`container-type: inline-size`). When the container is at least **400px** wide, `.card` becomes a **row** with a **16px** gap.",
    ],
    starter: styledPage(
      "Courses",
      '<div class="card-list">\n  <div class="card">\n    <h2>HTML</h2>\n    <p>Pages for everyone.</p>\n  </div>\n</div>',
      ".card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n",
    ),
    checks: [
      style(".card-list", "container-type", "The list is a container", "inline-size"),
      styleAt(
        "@container (min-width: 400px)",
        ".card",
        "flex-direction",
        "A wide container makes a row",
        "row",
      ),
      styleAt("@container (min-width: 400px)", ".card", "gap", "…with a 16px gap", "16px"),
    ],
    hints: [
      "The container is the parent of the card, not the card.",
      "@container works like @media, but asks about the container.",
      ".card-list { container-type: inline-size; } @container (min-width: 400px) { .card { flex-direction: row; gap: 16px; } }",
    ],
  }),

  /* ------------------------------------------------------------ Test questions */
  make({
    id: "css-it-1",
    title: "Centre a badge",
    statement: [
      "Centre the text of `.badge` both ways with flex, in a box that is **120px** tall.",
    ],
    starter: styledPage(
      "Badge",
      '<div class="badge">New</div>',
      ".badge {\n  background-color: #fde68a;\n}\n",
    ),
    checks: [
      style(".badge", "display", "It is a flex container", "flex"),
      style(".badge", "justify-content", "Centred along the row", "center"),
      style(".badge", "align-items", "Centred across it", "center"),
      style(".badge", "height", "It is 120px tall", "120px"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-it-2",
    title: "A main column and a sidebar",
    statement: [
      "Lay `.page` out as a grid: a main column twice as wide as a sidebar column (`2fr 1fr`), with a **20px** gap.",
    ],
    starter: styledPage(
      "Page",
      '<div class="page">\n  <main>Main</main>\n  <aside>Side</aside>\n</div>',
    ),
    checks: [
      style(".page", "display", "A grid", "grid"),
      style(".page", "grid-template-columns", "The main is twice the sidebar", "2fr 1fr"),
      style(".page", "gap", "A 20px gap", "20px"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-it-3",
    title: "Smaller text on phones",
    statement: ["`h1` is **2.5rem**. At **600px wide or less** make it **1.75rem**."],
    starter: styledPage("Title", "<h1>Welcome</h1>", "h1 {\n  font-size: 2.5rem;\n}\n"),
    checks: [styleAt(PHONE, "h1", "font-size", "On a phone it is 1.75rem", "1.75rem")],
    hints: ["", "", ""],
  }),
  make({
    id: "css-it-4",
    title: "A link that eases",
    statement: [
      "Make the link's colour change take **150ms** (`transition`), and be **#be123c** on hover.",
    ],
    starter: styledPage("Link", '<a href="#">Read more</a>', "a {\n  color: #1d4ed8;\n}\n"),
    checks: [
      style("a", "transition-property", "The colour is what changes", "color"),
      style("a", "transition-duration", "It takes 150ms", "150ms", "0.15s"),
      sheet("a:hover[^{]*\\{[^}]*color:\\s*#be123c", "The hover colour"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-at-1",
    title: "A themeable button",
    statement: [
      "Define `--accent` as **#7c3aed** on `:root`, and make the button's background `var(--accent)`.",
    ],
    starter: styledPage(
      "Button",
      '<button class="btn">Go</button>',
      ".btn {\n  background-color: #7c3aed;\n}\n",
    ),
    checks: [
      style(":root", "--accent", "--accent is defined", "#7c3aed"),
      style(".btn", "background-color", "The button uses it", "var(--accent)"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-at-2",
    title: "A modifier that wins",
    statement: [
      "`.alert` has a **#e2e8f0** background. `.alert--danger` makes it **#fecaca**. Write both so the modifier wins.",
    ],
    starter: styledPage(
      "Alerts",
      '<p class="alert">Saved</p>\n<p class="alert alert--danger">Failed</p>',
    ),
    checks: [
      style(".alert", "background-color", "An alert is #e2e8f0", "#e2e8f0"),
      style(".alert--danger", "background-color", "A danger alert is #fecaca", "#fecaca"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-at-3",
    title: "A fluid banner",
    statement: [
      "Make `.banner` fluid: font size `clamp(1.25rem, 3vw, 2rem)` and an aspect ratio of **3 / 1**.",
    ],
    starter: styledPage("Banner", '<div class="banner">Welcome</div>'),
    checks: [
      style(".banner", "font-size", "A fluid size", "clamp(1.25rem,3vw,2rem)"),
      style(".banner", "aspect-ratio", "A 3 / 1 box", "3 / 1", "3/1"),
    ],
    hints: ["", "", ""],
  }),
  make({
    id: "css-at-4",
    title: "Layers in order",
    statement: [
      "Declare the layers `base, components` and put `body { margin: 0 }` in **base** and `.btn { padding: 8px }` in **components**.",
    ],
    starter: styledPage("Layers", '<button class="btn">Go</button>'),
    checks: [
      sheet("@layer\\s+base\\s*,\\s*components\\s*;", "The order is declared"),
      sheet("@layer\\s+base\\s*\\{[^}]*\\{[^}]*margin:\\s*0", "The body rule is in base"),
      sheet(
        "@layer\\s+components\\s*\\{[^}]*\\{[^}]*padding:\\s*8px",
        "The button rule is in components",
      ),
    ],
    hints: ["", "", ""],
  }),
];
