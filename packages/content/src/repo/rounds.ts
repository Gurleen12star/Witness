import type { Files, Task } from "@witness/shared";
import { h, list, p, request } from "../helpers.js";
import { allGeneratedTasks, generatedRounds, generatedTask } from "./generator.js";

/**
 * Repo rounds: the AI-assisted codebase round that product companies now run before or beside
 * DSA. The student gets a small but real repository they didn't write, a ticket, and Witty in
 * Ask, Plan or Agent mode. They find their way round the code, make the change, and are graded
 * by tests; then a few questions check they understood what they (or the AI) wrote.
 *
 * Every repository and ticket here is Witness's own. They run in the browser (Node and Express),
 * so a round works the same signed in or in the preview.
 */

export type { RepoKind, RepoQuestion, RepoRound } from "./types.js";
import type { RepoRound } from "./types.js";

export const REPO_MODULE = "repo";

/* ------------------------------------------------------------------ 1: coupon codes */

const SHOP_STORE = `// In-memory data for the ShopKart API. A real app would use a database.
const products = [
  { id: 1, name: "Notebook", price: 120 },
  { id: 2, name: "Water bottle", price: 450 },
  { id: 3, name: "Backpack", price: 1300 },
  { id: 4, name: "Earphones", price: 899 },
];

const coupons = [
  { code: "SAVE10", type: "percent", value: 10, minTotal: 500, expires: "2099-12-31" },
  { code: "FLAT100", type: "flat", value: 100, minTotal: 1000, expires: "2099-12-31" },
  { code: "DIWALI", type: "percent", value: 20, minTotal: 0, expires: "2020-11-30" },
];

const orders = [];

module.exports = { products, coupons, orders };
`;

const SHOP_PRICING = `const { products } = require("../data/store");

/**
 * Works out what an order costs.
 * items: [{ productId, quantity }]
 * Returns { subtotal } in whole rupees, or throws an Error with a message for the client.
 */
function priceOrder(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Add at least one item");
  }
  let subtotal = 0;
  for (const item of items) {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product) throw new Error("Unknown product " + item.productId);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Quantity must be 1 or more");
    subtotal += product.price * quantity;
  }
  return { subtotal };
}

module.exports = { priceOrder };
`;

const SHOP_ORDERS = `const express = require("express");
const { orders } = require("../data/store");
const { priceOrder } = require("../services/pricing");

const router = express.Router();

// POST /orders  { items: [{ productId, quantity }] }
router.post("/", (req, res) => {
  let price;
  try {
    price = priceOrder(req.body.items);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  const order = { id: orders.length + 1, items: req.body.items, ...price, total: price.subtotal };
  orders.push(order);
  res.status(201).json(order);
});

// GET /orders/:id
router.get("/:id", (req, res) => {
  const order = orders.find((entry) => entry.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

module.exports = router;
`;

const SHOP_SERVER = `const express = require("express");
const ordersRouter = require("./routes/orders");

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/orders", ordersRouter);

app.listen(3000, () => console.log("ShopKart API on 3000"));
`;

const SHOP_README = `# ShopKart API

A small orders service. Express routes live in \`routes/\`, business rules in \`services/\`,
and data in \`data/store.js\` (in memory for now).

## Ticket SK-142: Coupon codes at checkout

Marketing wants coupon codes on orders. The coupons are already in \`data/store.js\`.

1. \`POST /orders\` takes an optional \`couponCode\`. Codes match whatever the case
   (\`save10\` is \`SAVE10\`).
2. An order answers with \`subtotal\`, \`discount\` and \`total\` (all whole rupees;
   \`total = subtotal - discount\`). With no coupon, \`discount\` is \`0\`.
3. \`percent\` coupons take that percent of the subtotal, rounded down to a whole rupee.
   \`flat\` coupons take their value. The discount is never more than the subtotal.
4. Refuse with \`400\`:
   - an unknown code: \`{ "error": "Invalid coupon" }\`
   - an expired one (its \`expires\` date is before today): \`{ "error": "Coupon has expired" }\`
   - a subtotal under its \`minTotal\`: \`{ "error": "Order total too low for this coupon" }\`
5. Add \`GET /coupons/:code\`: \`200\` with the coupon's \`code\`, \`type\`, \`value\` and
   \`minTotal\` (not \`expires\`), or \`404\` \`{ "error": "Coupon not found" }\`.

Keep the price rules in \`services/\`, not in the route.
`;

const pkg = (name: string) =>
  `${JSON.stringify({ name, version: "1.0.0", private: true, main: "server.js", scripts: { start: "node server.js" }, dependencies: { express: "^4.19.0" } }, null, 2)}\n`;

const SHOP_STARTER: Files = {
  "README.md": SHOP_README,
  "package.json": pkg("shopkart-api"),
  "server.js": SHOP_SERVER,
  "routes/orders.js": SHOP_ORDERS,
  "services/pricing.js": SHOP_PRICING,
  "data/store.js": SHOP_STORE,
};

/* -------------------------------------------------------------- 2: late fines bug */

const LIB_STORE = `// In-memory data for the LibraryHub API.
const books = [
  { id: 1, title: "Clean Code" },
  { id: 2, title: "Operating System Concepts" },
  { id: 3, title: "Computer Networks" },
];

// Dates are "YYYY-MM-DD". A loan is returned when returnedOn is set.
const loans = [
  { id: 1, bookId: 1, student: "Asha", dueOn: "2026-03-10", returnedOn: null },
  { id: 2, bookId: 2, student: "Ravi", dueOn: "2026-03-10", returnedOn: null },
  { id: 3, bookId: 3, student: "Meena", dueOn: "2026-01-01", returnedOn: null },
  { id: 4, bookId: 1, student: "Kabir", dueOn: "2026-02-20", returnedOn: "2026-02-18" },
];

module.exports = { books, loans };
`;

const LIB_DATES = `/** Days from one "YYYY-MM-DD" date to another: positive when \`to\` is later. */
function daysBetween(from, to) {
  const start = new Date(from + "T00:00:00Z");
  const end = new Date(to + "T00:00:00Z");
  return (end - start) / (24 * 60 * 60 * 1000);
}

function isDate(value) {
  return typeof value === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !isNaN(new Date(value));
}

module.exports = { daysBetween, isDate };
`;

const LIB_FINES = `const { daysBetween } = require("../utils/dates");

const FINE_PER_DAY = 5;

/** The late fine for a loan returned on \`returnedOn\`. */
function fineFor(loan, returnedOn) {
  const late = daysBetween(loan.dueOn, returnedOn) + 1;
  return late * FINE_PER_DAY;
}

module.exports = { fineFor, FINE_PER_DAY };
`;

const LIB_LOANS = `const express = require("express");
const { loans } = require("../data/store");
const { fineFor } = require("../services/fines");
const { isDate } = require("../utils/dates");

const router = express.Router();

router.get("/:id", (req, res) => {
  const loan = loans.find((entry) => entry.id === Number(req.params.id));
  if (!loan) return res.status(404).json({ error: "Loan not found" });
  res.json(loan);
});

// POST /loans/:id/return  { returnedOn: "YYYY-MM-DD" }
router.post("/:id/return", (req, res) => {
  const loan = loans.find((entry) => entry.id === Number(req.params.id));
  const { returnedOn } = req.body;
  if (!isDate(returnedOn)) return res.status(400).json({ error: "returnedOn must be YYYY-MM-DD" });
  loan.returnedOn = returnedOn;
  loan.fine = fineFor(loan, returnedOn);
  res.json({ id: loan.id, returnedOn, fine: loan.fine });
});

module.exports = router;
`;

const LIB_SERVER = `const express = require("express");
const loansRouter = require("./routes/loans");

const app = express();
app.use(express.json());
app.use("/loans", loansRouter);

app.listen(3000, () => console.log("LibraryHub API on 3000"));
`;

const LIB_README = `# LibraryHub API

Lends books to students. Routes are in \`routes/\`, rules in \`services/\`, helpers in \`utils/\`.

## Bug LH-77: Late fines are wrong

Reported by the library desk. The rule is **₹5 for each day after the due date, at most ₹200**.

What happens now:

- A book returned **on** its due date is charged ₹5. It should be ₹0.
- A book returned **early** gets a negative fine (₹-5, ₹-10…). It should be ₹0.
- A book three months late is charged over ₹400. The fine should stop at ₹200.
- Returning an unknown loan (\`POST /loans/99/return\`) crashes the server.
  It should answer \`404\` \`{ "error": "Loan not found" }\`.
- Returning a loan twice charges again. A loan already returned should answer \`409\`
  \`{ "error": "Loan already returned" }\` and change nothing.

Fix the bugs where they start; don't patch around them in the route.
`;

const LIB_STARTER: Files = {
  "README.md": LIB_README,
  "package.json": pkg("libraryhub-api"),
  "server.js": LIB_SERVER,
  "routes/loans.js": LIB_LOANS,
  "services/fines.js": LIB_FINES,
  "utils/dates.js": LIB_DATES,
  "data/store.js": LIB_STORE,
};

/* ------------------------------------------------------- 3: pagination and filters */

const EATS_STORE = `// The CampusEats menu, in the order the canteen lists it.
const menu = [
  { id: 1, name: "Masala dosa", category: "meals", veg: true, price: 60 },
  { id: 2, name: "Samosa", category: "snacks", veg: true, price: 15 },
  { id: 3, name: "Chicken roll", category: "snacks", veg: false, price: 70 },
  { id: 4, name: "Veg thali", category: "meals", veg: true, price: 90 },
  { id: 5, name: "Cold coffee", category: "drinks", veg: true, price: 40 },
  { id: 6, name: "Egg puff", category: "snacks", veg: false, price: 25 },
  { id: 7, name: "Paneer roll", category: "snacks", veg: true, price: 65 },
  { id: 8, name: "Masala chai", category: "drinks", veg: true, price: 12 },
  { id: 9, name: "Chicken biryani", category: "meals", veg: false, price: 120 },
  { id: 10, name: "Vada pav", category: "snacks", veg: true, price: 20 },
  { id: 11, name: "Lassi", category: "drinks", veg: true, price: 35 },
];

module.exports = { menu };
`;

const EATS_MENU = `const express = require("express");
const { menu } = require("../data/store");

const router = express.Router();

// GET /menu: the whole menu.
router.get("/", (req, res) => {
  res.json({ items: menu });
});

router.get("/:id", (req, res) => {
  const item = menu.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Item not found" });
  res.json(item);
});

module.exports = router;
`;

const EATS_SERVER = `const express = require("express");
const menuRouter = require("./routes/menu");

const app = express();
app.use(express.json());
app.use("/menu", menuRouter);

app.listen(3000, () => console.log("CampusEats API on 3000"));
`;

const EATS_README = `# CampusEats API

The canteen's menu for the student app.

## Ticket CE-31: Filters and pages for the menu

The app now shows the menu a page at a time, with filters. Change \`GET /menu\`:

- Filters, all optional, combined with AND:
  - \`category\`: \`meals\`, \`snacks\` or \`drinks\`
  - \`veg=true\` (only veg) or \`veg=false\` (only non-veg)
  - \`maxPrice\`: items at or under that price
- Pages: \`page\` (from 1, default 1) and \`limit\` (default 5, at most 20).
- Keep the menu's own order. Answer:
  \`{ "items": [...], "page": 1, "limit": 5, "total": 11, "pages": 3 }\`
  where \`total\` counts every item that matches the filters and \`pages\` is
  \`ceil(total / limit)\` (\`0\` when nothing matches). A page past the end has no items.
- Refuse with \`400\` \`{ "error": "Invalid query" }\` when \`page\` or \`limit\` isn't a whole
  number of 1 or more, \`limit\` is over 20, \`veg\` isn't \`true\` or \`false\`, \`category\` isn't
  one of the three, or \`maxPrice\` isn't a number.

Put the filtering in a function of its own (a \`services/\` file is a good home) so the
route stays short.
`;

const EATS_STARTER: Files = {
  "README.md": EATS_README,
  "package.json": pkg("campuseats-api"),
  "server.js": EATS_SERVER,
  "routes/menu.js": EATS_MENU,
  "data/store.js": EATS_STORE,
};

/* ------------------------------------------------------------------------ Rounds */

const WRITTEN_ROUNDS: RepoRound[] = [
  {
    id: "shopkart-coupons",
    taskId: "r-shopkart-coupons",
    title: "Coupon Codes at Checkout",
    company: "ShopKart",
    kind: "feature",
    stack: "Node.js and Express",
    difficulty: "medium",
    minutes: 60,
    summary:
      "Add coupon codes to an orders service you've never seen: find where prices are worked out, add the rules there, and answer the new route.",
    skills: ["Reading a codebase", "Business rules", "Validation", "REST routes"],
    tour: [
      { path: "README.md", about: "The ticket, and how the repository is laid out." },
      { path: "package.json", about: "The project: Express, and how to start it." },
      { path: "server.js", about: "Makes the Express app and mounts the routers." },
      { path: "routes/orders.js", about: "POST /orders and GET /orders/:id." },
      { path: "services/pricing.js", about: "Works out an order's subtotal. Price rules go here." },
      { path: "data/store.js", about: "Products, coupons and orders, in memory." },
    ],
    plan: [
      "Read the ticket in README.md, then follow a request: server.js mounts routes/orders.js, which calls priceOrder in services/pricing.js.",
      "Decide where the coupon rules live: in services/, next to priceOrder, as a function that takes the subtotal and a code and returns the discount or throws a clear error.",
      "Look up the code without caring about case, then check it in order: does it exist, has it expired, is the subtotal high enough.",
      "Work out the discount: a percent of the subtotal rounded down, or a flat amount, and never more than the subtotal.",
      "Use it in POST /orders: answer subtotal, discount and total, and turn the errors into 400s with the exact messages.",
      "Add a coupons router for GET /coupons/:code that leaves out the expiry date, mount it in server.js, and test every case in the ticket.",
    ],
    questions: [
      {
        prompt: "Why do the coupon rules belong in services/ rather than in the route?",
        options: [
          "Express can't run code that isn't in a route",
          "Rules in one place can be reused and tested without HTTP, and the route stays about requests",
          "It makes the server start faster",
          "The README forbids changing routes",
        ],
        answer: 1,
        why: "A service function can be called from anywhere (another route, a script, a test) and checked without sending requests.",
      },
      {
        prompt: "SAVE10 on a ₹1,349 order. What discount is right?",
        options: ["₹134.9", "₹135", "₹134", "₹100"],
        answer: 2,
        why: "10% is ₹134.90, and the ticket says round down to a whole rupee: ₹134.",
      },
      {
        prompt:
          "A code has expired AND the order is under its minimum. Which error should the client see?",
        options: [
          "Whichever your code happens to check first",
          "Coupon has expired: an expired coupon can't be used at all, so it's the more useful message",
          "Both messages joined together",
          "A 500, because two rules failed",
        ],
        answer: 1,
        why: "Check in a deliberate order. Telling someone to add items to use a coupon that has expired sends them the wrong way.",
      },
    ],
  },
  {
    id: "libraryhub-fines",
    taskId: "r-libraryhub-fines",
    title: "Fix the Late Fine Bug",
    company: "LibraryHub",
    kind: "bug",
    stack: "Node.js and Express",
    difficulty: "medium",
    minutes: 45,
    summary:
      "Five bugs in a library's returns: an off-by-one, negative fines, no cap, a crash and a double charge. Find where each one starts and fix it there.",
    skills: ["Debugging", "Edge cases", "Off-by-one errors", "HTTP status codes"],
    tour: [
      { path: "README.md", about: "The bug report, with every wrong behaviour listed." },
      { path: "server.js", about: "The app; mounts the loans router." },
      { path: "routes/loans.js", about: "GET /loans/:id and POST /loans/:id/return." },
      { path: "services/fines.js", about: "The fine rule: where most of the bugs are." },
      { path: "utils/dates.js", about: "Counts days between dates, and checks a date's format." },
      { path: "data/store.js", about: "Books and loans in memory." },
    ],
    plan: [
      "Reproduce each bug first: work out what the code returns today for a return on the due date, one day early and ninety days late.",
      "Read fineFor: work out why returning on the due date gives one day, and why early returns go negative.",
      "Fix the rule in one place: days late is the days after the due date, never below zero, and the fine is capped at ₹200.",
      "In the route, handle a missing loan before touching it (404), and a loan that already has returnedOn (409), before changing anything.",
      "Check the date before saving, and make sure a refused request changes no data.",
    ],
    questions: [
      {
        prompt: "Why did a book returned on its due date cost ₹5?",
        options: [
          "daysBetween counted the hours wrongly",
          "fineFor added 1 to the days between the dates, so 0 days late became 1",
          "The route charged the fine twice",
          "FINE_PER_DAY was 10",
        ],
        answer: 1,
        why: "daysBetween(due, due) is 0; the + 1 made it 1. That's an off-by-one error.",
      },
      {
        prompt: "Where should the ₹200 cap go?",
        options: [
          "In the route, after fineFor returns",
          "In fineFor, next to the rule it belongs to",
          "In the database",
          "In utils/dates.js",
        ],
        answer: 1,
        why: "The cap is part of the fine rule. Anywhere else, another caller of fineFor would miss it.",
      },
      {
        prompt: "Why answer 409 for a second return, not 400?",
        options: [
          "409 means the request is well-formed but conflicts with the loan's current state",
          "400 is only for login errors",
          "409 is faster",
          "There's no difference",
        ],
        answer: 0,
        why: "400 says the request itself is bad. Here it's fine; it just can't apply to a loan that's already returned.",
      },
    ],
  },
  {
    id: "campuseats-pages",
    taskId: "r-campuseats-pages",
    title: "Filters and Pages for the Menu",
    company: "CampusEats",
    kind: "extend",
    stack: "Node.js and Express",
    difficulty: "hard",
    minutes: 60,
    summary:
      "Extend a menu API with filters, pagination and strict query validation, keeping the route short and the response shape exact.",
    skills: ["Query parameters", "Pagination", "Input validation", "Refactoring"],
    tour: [
      { path: "README.md", about: "The ticket: filters, pages, and what to refuse." },
      { path: "server.js", about: "The app; mounts the menu router." },
      { path: "routes/menu.js", about: "GET /menu (everything, for now) and GET /menu/:id." },
      { path: "data/store.js", about: "The 11 menu items, in the canteen's order." },
    ],
    plan: [
      "List every query parameter and what makes it invalid; write that check first, as one function that returns the clean values or says the query is invalid.",
      "Filter in the menu's order: category, then veg, then maxPrice, each only when given.",
      "Count the matches before cutting a page, so total and pages describe all of them.",
      "Cut the page: skip (page - 1) × limit items and take limit. A page past the end is just empty.",
      "Keep the route short: read the query, call the function, answer. Then try page 0, limit 21, veg=yes and a page past the end.",
    ],
    questions: [
      {
        prompt: "There are 11 items and limit is 5. What is pages, and what does page 4 hold?",
        options: [
          "pages 2; page 4 is a 400",
          "pages 3; page 4 has no items",
          "pages 3; page 4 repeats page 1",
          "pages 2.2; page 4 has 1 item",
        ],
        answer: 1,
        why: "ceil(11 / 5) is 3. The ticket says a page past the end is empty, not an error.",
      },
      {
        prompt: "Why must total be counted before slicing the page?",
        options: [
          "Slicing changes the order",
          "After slicing, you'd only count the items on this page, not all the matches",
          "Counting is slower after slicing",
          "It doesn't matter",
        ],
        answer: 1,
        why: "The app needs the full count to draw page numbers.",
      },
      {
        prompt: "Why cap limit at 20?",
        options: [
          "JSON can't hold more than 20 items",
          "So one request can't ask the server for everything at once, however big the menu grows",
          "Express only reads two-digit numbers",
          "Phones can't show more than 20 rows",
        ],
        answer: 1,
        why: "A cap keeps every response small and the server's work bounded.",
      },
    ],
  },
];

/* -------------------------------------------------------------------------- Tasks */

const ticket = (round: RepoRound, readme: string): Task["statement"] => [
  p(
    `You've joined **${round.company}**. The repository is in the editor: read README.md for the ticket, explore the files, and make the change. Witty can explain code (Ask), plan the work (Plan), or draft a change for you to review (Agent).`,
  ),
  h("The ticket"),
  ...readme
    .split(/\n## /)[1]!
    .split("\n")
    .slice(1)
    .join("\n")
    .trim()
    .split(/\n\n+/)
    .map((block) =>
      /^\s*(?:-|\d+\.)\s/.test(block)
        ? list(
            block
              .split(/\n(?=\s*(?:-|\d+\.)\s)/)
              .map((item) => item.replace(/^\s*(?:-|\d+\.)\s+/, "").replace(/\s*\n\s*/g, " ")),
            /^\s*\d+\./.test(block),
          )
        : p(block.replace(/\s*\n\s*/g, " ")),
    ),
  h("The repository"),
  list(round.tour.map((file) => `\`${file.path}\`: ${file.about}`)),
];

const task = (
  round: RepoRound,
  starter: Files,
  visibleChecks: Task["visibleChecks"],
  hints: Task["hints"],
): Task => ({
  id: round.taskId,
  moduleId: REPO_MODULE,
  difficulty: round.difficulty,
  title: `${round.company}: ${round.title}`,
  language: "node",
  statement: ticket(round, starter["README.md"] ?? ""),
  examples: [],
  starter,
  visibleChecks,
  hints,
  flowchartRequired: false,
  tags: ["repo round", ...round.skills.map((skill) => skill.toLowerCase())],
});

const [shop, library, eats] = WRITTEN_ROUNDS as [RepoRound, RepoRound, RepoRound];

const WRITTEN_TASKS: Task[] = [
  task(
    shop,
    SHOP_STARTER,
    [
      request(
        "POST",
        "/orders",
        {
          status: 201,
          body: {
            id: 1,
            items: [{ productId: 3, quantity: 1 }],
            subtotal: 1300,
            discount: 0,
            total: 1300,
          },
        },
        { items: [{ productId: 3, quantity: 1 }] },
        "An order without a coupon has discount 0",
      ),
      request(
        "POST",
        "/orders",
        {
          status: 201,
          body: {
            id: 2,
            items: [{ productId: 2, quantity: 2 }],
            couponCode: "SAVE10",
            subtotal: 900,
            discount: 90,
            total: 810,
          },
        },
        { items: [{ productId: 2, quantity: 2 }], couponCode: "SAVE10" },
        "SAVE10 takes 10% off",
      ),
      request(
        "POST",
        "/orders",
        { status: 400, body: { error: "Invalid coupon" } },
        { items: [{ productId: 1, quantity: 1 }], couponCode: "FREE" },
        "An unknown code is refused",
      ),
      request(
        "GET",
        "/coupons/flat100",
        { status: 200, body: { code: "FLAT100", type: "flat", value: 100, minTotal: 1000 } },
        null,
        "GET /coupons/:code shows a coupon, whatever the case",
      ),
    ],
    [
      "Start in services/pricing.js: that's where an order's money is worked out. A second function there, given the subtotal and a code, can return the discount.",
      "Find the coupon with coupons.find and compare code.toUpperCase(). Then check, in order: not found, expired (compare the expires date with today's date as YYYY-MM-DD), subtotal under minTotal. Throw an Error with the ticket's message for each.",
      "Percent: Math.floor(subtotal * value / 100). Flat: value. Then Math.min(discount, subtotal). The route catches the error into a 400, exactly as it already does for priceOrder.",
    ],
  ),
  task(
    library,
    LIB_STARTER,
    [
      request(
        "POST",
        "/loans/1/return",
        { status: 200, body: { id: 1, returnedOn: "2026-03-10", fine: 0 } },
        { returnedOn: "2026-03-10" },
        "Returned on the due date: no fine",
      ),
      request(
        "POST",
        "/loans/2/return",
        { status: 200, body: { id: 2, returnedOn: "2026-03-13", fine: 15 } },
        { returnedOn: "2026-03-13" },
        "Three days late: ₹15",
      ),
      request(
        "POST",
        "/loans/99/return",
        { status: 404, body: { error: "Loan not found" } },
        { returnedOn: "2026-03-13" },
        "An unknown loan is 404, not a crash",
      ),
    ],
    [
      "Work out fineFor by hand for a return on the due date: daysBetween gives 0. What does the next line do to it?",
      "Days late is daysBetween(dueOn, returnedOn), but never below 0: Math.max(0, …). Then cap the fine with Math.min(…, 200).",
      "In the route: find the loan; if there's none, return a 404 before reading loan.returnedOn. If loan.returnedOn is already set, return 409. Check the date before you change anything.",
    ],
  ),
  task(
    eats,
    EATS_STARTER,
    [
      request(
        "GET",
        "/menu?category=snacks&veg=true",
        {
          status: 200,
          body: {
            items: [
              { id: 2, name: "Samosa", category: "snacks", veg: true, price: 15 },
              { id: 7, name: "Paneer roll", category: "snacks", veg: true, price: 65 },
              { id: 10, name: "Vada pav", category: "snacks", veg: true, price: 20 },
            ],
            page: 1,
            limit: 5,
            total: 3,
            pages: 1,
          },
        },
        null,
        "Filters combine",
      ),
      request(
        "GET",
        "/menu?page=3&limit=5",
        {
          status: 200,
          body: {
            items: [{ id: 11, name: "Lassi", category: "drinks", veg: true, price: 35 }],
            page: 3,
            limit: 5,
            total: 11,
            pages: 3,
          },
        },
        null,
        "The last page holds what's left",
      ),
      request(
        "GET",
        "/menu?limit=21",
        { status: 400, body: { error: "Invalid query" } },
        null,
        "A limit over 20 is refused",
      ),
    ],
    [
      "Read every value from req.query as text first. A whole number of 1 or more matches /^[1-9]\\d*$/.",
      "Filter with menu.filter, one condition per filter that was given. Number(maxPrice) is NaN for text that isn't a number.",
      "total = matches.length, pages = Math.ceil(total / limit), items = matches.slice((page - 1) * limit, page * limit).",
    ],
  ),
];

/** Every round: the three written ones first, then the 300 generated ones. */
export const REPO_ROUNDS: RepoRound[] = [
  ...WRITTEN_ROUNDS,
  ...generatedRounds().map((entry) => entry.round),
];

/** The written rounds' tasks. The generated ones are built when opened: see `getRepoTask`. */
export const REPO_TASKS: Task[] = WRITTEN_TASKS;

/** Any repo round's task, written or generated. */
export const getRepoTask = (taskId: string): Task | undefined =>
  WRITTEN_TASKS.find((task) => task.id === taskId) ?? generatedTask(taskId);

/** Every repo round's task, all built: for tests and the grader. */
export const allRepoTasks = (): Task[] => [...WRITTEN_TASKS, ...allGeneratedTasks()];

export const getRepoRound = (id: string): RepoRound | undefined =>
  REPO_ROUNDS.find((round) => round.id === id);

export const repoRoundOfTask = (taskId: string): RepoRound | undefined =>
  REPO_ROUNDS.find((round) => round.taskId === taskId);
