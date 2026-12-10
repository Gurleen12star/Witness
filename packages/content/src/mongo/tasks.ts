import type { Check, JsonValue, Task } from "@witness/shared";
import { call, js, p } from "../helpers.js";

const script = (code: string) => ({ "script.js": code });

/** A check that asks the course database a question and compares the answer. */
export const ask = (label: string, spec: JsonValue, expected: JsonValue): Check => ({
  kind: "call",
  fn: "__mongo",
  args: [spec],
  expected,
  label,
});

/** The class used by the reading and changing tasks. Nine students; one has no marks yet. */
export const CLASS = `db.students.insertMany([
  { name: "Asha", city: "Pune", course: "CS", marks: 91 },
  { name: "Ravi", city: "Chennai", course: "CS", marks: 78 },
  { name: "Meena", city: "Pune", course: "EC", marks: 85 },
  { name: "Karan", city: "Delhi", course: "EC", marks: 62 },
  { name: "Divya", city: "Chennai", course: "CS", marks: 88 },
  { name: "Imran", city: "Delhi", course: "ME", marks: 55 },
  { name: "Sneha", city: "Pune", course: "ME", marks: 73 },
  { name: "Arjun", city: "Chennai", course: "EC", marks: 91 },
  { name: "Pooja", city: "Delhi", course: "CS", marks: null }
]);`;

const SEED_NOTE = "// The class is already stored for you. Leave these lines as they are.\n";

export const mongoTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 1: storing */
  {
    id: "mongo-1-easy",
    moduleId: "mongo-1",
    difficulty: "easy",
    title: "Three books on a shelf",
    language: "mongo",
    statement: [
      p(
        "Add three documents to a collection called `books`. Each has a `title` (text) and a `year` (a number):",
      ),
      js("Malgudi Days, 1943\nTrain to Pakistan, 1956\nThe White Tiger, 2008"),
    ],
    examples: [{ input: "db.books.insertMany([...])", output: "3 documents in books" }],
    starter: script("// Add the three books to db.books here.\n"),
    visibleChecks: [
      ask(
        "books holds the three titles with their years",
        { c: "books", find: {}, project: { _id: 0 }, sort: { year: 1 } },
        [
          { title: "Malgudi Days", year: 1943 },
          { title: "Train to Pakistan", year: 1956 },
          { title: "The White Tiger", year: 2008 },
        ],
      ),
    ],
    hints: [
      "Use `db.books` and one of the insert methods. `insertMany` takes a list of documents.",
      'Each document is an object: `{ title: "...", year: 1943 }`. Put the three objects in square brackets.',
      'db.books.insertMany([ { title: "Malgudi Days", year: 1943 }, … ]); with a comma between objects.',
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-1-medium",
    moduleId: "mongo-1",
    difficulty: "medium",
    title: "Products with a unique code",
    language: "mongo",
    statement: [
      p(
        "A shop keeps its products in `products`. Every product has a `sku` (its code), and no two products may share one.",
      ),
      p("First make that rule: a **unique index** on `sku`. Then add these three products:"),
      js(
        'sku "N-1": Notebook, price 60, tags paper and school\nsku "P-1": Pen, price 10, tags school\nsku "B-1": Bag, price 450, tags school and travel',
      ),
      p("Each product has the fields `sku`, `name`, `price` and `tags` (a list)."),
    ],
    examples: [{ input: "createIndex, then insertMany", output: "3 products, sku is unique" }],
    starter: script("// 1. Make sku unique.\n// 2. Add the three products.\n"),
    visibleChecks: [
      ask(
        "The products are stored with their tags",
        { c: "products", find: {}, project: { _id: 0 }, sort: { sku: 1 } },
        [
          { sku: "B-1", name: "Bag", price: 450, tags: ["school", "travel"] },
          { sku: "N-1", name: "Notebook", price: 60, tags: ["paper", "school"] },
          { sku: "P-1", name: "Pen", price: 10, tags: ["school"] },
        ],
      ),
      ask("There is an index on sku", { c: "products", indexes: true }, ["_id_", "sku_1"]),
    ],
    hints: [
      "Make the index before you add the products: `db.products.createIndex({ sku: 1 }, { unique: true })`.",
      '`tags` is a list of text values, such as `["paper", "school"]`.',
      "createIndex first, then insertMany with three objects, each with sku, name, price and tags.",
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-1-hard",
    moduleId: "mongo-1",
    difficulty: "hard",
    title: "Register a user once",
    language: "mongo",
    statement: [
      p(
        "Write `registerUser(name, email)`. It saves a document `{ name, email }` in `users` and tells the caller what happened:",
      ),
      js(
        'registerUser("Asha", "ASHA@college.in ")  // { ok: true }\nregisterUser("Asha K", "asha@college.in") // { ok: false, reason: "duplicate" }',
      ),
      p(
        "The email is saved **trimmed and in lower case**, so the two lines above are the same address. The unique index on `email` is already made; when it refuses a second document, catch the error (its message mentions `E11000`) and return the answer instead of letting it crash.",
      ),
      p("Declare it with `function registerUser(...) { ... }`."),
    ],
    examples: [
      { input: 'registerUser("Asha", "a@x.in")', output: "{ ok: true }" },
      { input: "the same email again", output: '{ ok: false, reason: "duplicate" }' },
    ],
    starter: script(
      "db.users.createIndex({ email: 1 }, { unique: true });\n\nfunction registerUser(name, email) {\n  // Save the user, or say it is a duplicate.\n}\n",
    ),
    visibleChecks: [
      call("registerUser", ["Asha", "ASHA@college.in "], { ok: true }),
      call("registerUser", ["Asha K", "asha@college.in"], { ok: false, reason: "duplicate" }),
      ask("One user is stored, with a clean email", { c: "users", find: {}, project: { _id: 0 } }, [
        { name: "Asha", email: "asha@college.in" },
      ]),
    ],
    hints: [
      "Clean the email first: `email.trim().toLowerCase()`.",
      'Wrap `insertOne` in `try { ... } catch (error) { ... }`. In the catch, check `String(error.message).includes("E11000")`.',
      'try { db.users.insertOne({ name, email: clean }); return { ok: true }; } catch → return { ok: false, reason: "duplicate" }. Rethrow anything else.',
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 2: reading */
  {
    id: "mongo-2-easy",
    moduleId: "mongo-2",
    difficulty: "easy",
    title: "Who is in my city?",
    language: "mongo",
    statement: [
      p(
        "The `students` collection is already filled. Each student has `name`, `city`, `course` and `marks`.",
      ),
      p(
        "Write `inCity(city)` that returns the **names** of the students living there, as a list of text, sorted A to Z. A city with nobody gives an empty list.",
      ),
      p("Declare it with `function inCity(city) { ... }`."),
    ],
    examples: [{ input: 'inCity("Pune")', output: '["Asha", "Meena", "Sneha"]' }],
    starter: script(
      `${SEED_NOTE}${CLASS}\n\nfunction inCity(city) {\n  // Find the students of this city and return their names.\n}\n`,
    ),
    visibleChecks: [call("inCity", ["Pune"], ["Asha", "Meena", "Sneha"])],
    hints: [
      "Filter with the city: `db.students.find({ city: city })`.",
      "Sort by name with `.sort({ name: 1 })`, then `.toArray()`, then use `.map` to keep only the names.",
      "return db.students.find({ city }).sort({ name: 1 }).toArray().map((s) => s.name);",
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-2-medium",
    moduleId: "mongo-2",
    difficulty: "medium",
    title: "Top scorers of a course",
    language: "mongo",
    statement: [
      p(
        "Write `topScorers(course, n)`. It returns the best `n` students of that course as a list of `{ name, marks }`, highest marks first. If two students have the same marks, the name A to Z decides.",
      ),
      p(
        "A student with no marks yet (`marks: null`) is **left out**. The result has only `name` and `marks`: no `_id`.",
      ),
      p("Declare it with `function topScorers(course, n) { ... }`."),
    ],
    examples: [
      {
        input: 'topScorers("CS", 2)',
        output: '[{ name: "Asha", marks: 91 }, { name: "Divya", marks: 88 }]',
      },
    ],
    starter: script(
      `${SEED_NOTE}${CLASS}\n\nfunction topScorers(course, n) {\n  // Filter, sort, limit and project in one query.\n}\n`,
    ),
    visibleChecks: [
      call(
        "topScorers",
        ["CS", 2],
        [
          { name: "Asha", marks: 91 },
          { name: "Divya", marks: 88 },
        ],
      ),
    ],
    hints: [
      "The filter needs the course, and `marks: { $ne: null }` to leave out the student with no marks.",
      "Sort with two keys: `{ marks: -1, name: 1 }`. Add `.limit(n)`. The projection is the second argument of `find`: `{ name: 1, marks: 1, _id: 0 }`.",
      "db.students.find({ course, marks: { $ne: null } }, { name: 1, marks: 1, _id: 0 }).sort({ marks: -1, name: 1 }).limit(n).toArray()",
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-2-hard",
    moduleId: "mongo-2",
    difficulty: "hard",
    title: "A page of the leaderboard",
    language: "mongo",
    statement: [
      p(
        "Write `leaderboard(pageNumber, pageSize)`. All students are ranked by marks, highest first; equal marks go A to Z by name; a student with no marks comes last. Return the **names** on the requested page. Page 1 is the first page.",
      ),
      p(
        "A page past the end gives an empty list. Use `skip` and `limit` so the database does the cutting, not JavaScript.",
      ),
      p("Declare it with `function leaderboard(pageNumber, pageSize) { ... }`."),
    ],
    examples: [{ input: "leaderboard(1, 4)", output: '["Arjun", "Asha", "Divya", "Meena"]' }],
    starter: script(
      `${SEED_NOTE}${CLASS}\n\nfunction leaderboard(pageNumber, pageSize) {\n  // Page 1 starts at the top.\n}\n`,
    ),
    visibleChecks: [call("leaderboard", [1, 4], ["Arjun", "Asha", "Divya", "Meena"])],
    hints: [
      "Sort with `{ marks: -1, name: 1 }`. A missing or null mark counts as the lowest, so it ends up last on its own.",
      "Page 1 skips nothing; page 2 skips one page. The number to skip is `(pageNumber - 1) * pageSize`.",
      "db.students.find().sort({ marks: -1, name: 1 }).skip((pageNumber - 1) * pageSize).limit(pageSize).toArray().map((s) => s.name)",
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 3: changing */
  {
    id: "mongo-3-easy",
    moduleId: "mongo-3",
    difficulty: "easy",
    title: "Bonus marks and a clean-up",
    language: "mongo",
    statement: [
      p("The class is already stored in `students`. Make two changes, and nothing else:"),
      js(
        "1. Every student in Pune gets 5 more marks.\n2. Every student with marks below 60 is removed.",
      ),
    ],
    examples: [
      { input: "updateMany, then deleteMany", output: "Pune students up by 5; Imran gone" },
    ],
    starter: script(`${SEED_NOTE}${CLASS}\n\n// Your two changes go here.\n`),
    visibleChecks: [
      ask(
        "The Pune students have 5 more marks",
        {
          c: "students",
          find: { city: "Pune" },
          project: { _id: 0, name: 1, marks: 1 },
          sort: { name: 1 },
        },
        [
          { name: "Asha", marks: 96 },
          { name: "Meena", marks: 90 },
          { name: "Sneha", marks: 78 },
        ],
      ),
      ask("Imran, with 55, is removed", { c: "students", count: { name: "Imran" } }, 0),
    ],
    hints: [
      "Raising a number by an amount is `$inc`. Many documents at once is `updateMany`.",
      "Removing is `deleteMany` with a filter. Marks below 60 is `{ marks: { $lt: 60 } }`.",
      'db.students.updateMany({ city: "Pune" }, { $inc: { marks: 5 } }); db.students.deleteMany({ marks: { $lt: 60 } });',
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-3-medium",
    moduleId: "mongo-3",
    difficulty: "medium",
    title: "A visit counter",
    language: "mongo",
    statement: [
      p(
        "A site keeps one document per page in `visits`: `{ page, count }`. Write `recordVisit(page)`. It adds one to that page's `count` and returns the new count.",
      ),
      p(
        "The first visit to a page has no document yet. It must be created with `count: 1`, with **one** operation (an upsert), not a read followed by an insert.",
      ),
      p("Declare it with `function recordVisit(page) { ... }`."),
    ],
    examples: [
      { input: 'recordVisit("/home") twice', output: "1, then 2" },
      { input: 'recordVisit("/about")', output: "1, and a second document" },
    ],
    starter: script(
      "function recordVisit(page) {\n  // Count the visit, then return the new count.\n}\n",
    ),
    visibleChecks: [
      call("recordVisit", ["/home"], 1),
      call("recordVisit", ["/home"], 2),
      call("recordVisit", ["/about"], 1),
      ask("There is one document per page", { c: "visits", count: {} }, 2),
    ],
    hints: [
      "`updateOne(filter, update, { upsert: true })` updates the document, or makes it when none matches.",
      "The update is `{ $inc: { count: 1 } }`. After the upsert, read the document back with `findOne({ page })`.",
      "db.visits.updateOne({ page }, { $inc: { count: 1 } }, { upsert: true }); return db.visits.findOne({ page }).count;",
    ],
    flowchartRequired: false,
  },
  {
    id: "mongo-3-hard",
    moduleId: "mongo-3",
    difficulty: "hard",
    title: "Moving a student",
    language: "mongo",
    statement: [
      p(
        "Write `transfer(name, newCity)`. The student with that name moves to the new city, and the city they left is added to the end of their `history` list (a student who has never moved has no `history` yet; it starts as a new list).",
      ),
      p("It returns what happened:"),
      js(
        'transfer("Asha", "Delhi")   // { found: true, from: "Pune", to: "Delhi" }\ntransfer("Nobody", "Goa")   // { found: false }',
      ),
      p(
        "Nobody new may be added to the class. Declare it with `function transfer(name, newCity) { ... }`.",
      ),
    ],
    examples: [
      { input: 'transfer("Asha", "Delhi")', output: '{ found: true, from: "Pune", to: "Delhi" }' },
    ],
    starter: script(
      `${SEED_NOTE}${CLASS}\n\nfunction transfer(name, newCity) {\n  // Find the student, then change the city and remember the old one.\n}\n`,
    ),
    visibleChecks: [
      call("transfer", ["Asha", "Delhi"], { found: true, from: "Pune", to: "Delhi" }),
      call("transfer", ["Asha", "Chennai"], { found: true, from: "Delhi", to: "Chennai" }),
      call("transfer", ["Nobody", "Goa"], { found: false }),
      ask(
        "Asha lives in Chennai and remembers Pune and Delhi",
        { c: "students", find: { name: "Asha" }, project: { _id: 0, city: 1, history: 1 } },
        [{ city: "Chennai", history: ["Pune", "Delhi"] }],
      ),
    ],
    hints: [
      "Read first with `findOne({ name })`. If it is `null`, return `{ found: false }`.",
      "Then one `updateOne` with two operators: `$set` for the city and `$push` for the old city onto `history`. `$push` makes the list if it is missing.",
      "const old = db.students.findOne({ name }); if (!old) return { found: false }; db.students.updateOne({ name }, { $set: { city: newCity }, $push: { history: old.city } });",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "mongo-ft-1",
    moduleId: "mongo-test",
    difficulty: "easy",
    title: "A car in the garage",
    language: "mongo",
    statement: [
      p(
        'Store one document in a collection called `cars`: make "Tata", model "Nexon", year 2023 (a number).',
      ),
    ],
    examples: [],
    starter: script(""),
    visibleChecks: [
      ask("cars holds the Nexon", { c: "cars", find: {}, project: { _id: 0 } }, [
        { make: "Tata", model: "Nexon", year: 2023 },
      ]),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "mongo-ft-2",
    moduleId: "mongo-test",
    difficulty: "medium",
    title: "Products from a price up",
    language: "mongo",
    statement: [
      p(
        "`products` is stored for you, with `name` and `price`. Write `from(min)`, returning the **names** of the products that cost at least `min`, sorted A to Z.",
      ),
      p("Declare it with `function from(min) { ... }`."),
    ],
    examples: [],
    starter: script(
      'db.products.insertMany([\n  { name: "Notebook", price: 60 },\n  { name: "Pen", price: 10 },\n  { name: "Bag", price: 450 },\n  { name: "Lamp", price: 800 },\n  { name: "Mouse", price: 350 }\n]);\n\nfunction from(min) {\n  // Names of the products that cost min or more.\n}\n',
    ),
    visibleChecks: [call("from", [300], ["Bag", "Lamp", "Mouse"])],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "mongo-ft-3",
    moduleId: "mongo-test",
    difficulty: "medium",
    title: "Restock an item",
    language: "mongo",
    statement: [
      p(
        "`items` is stored for you, with `name` and `stock`. Write `restock(name, qty)`. It adds `qty` to the item's stock and returns the new stock. An item that does not exist gives `-1`, and nothing is added.",
      ),
      p("Declare it with `function restock(name, qty) { ... }`."),
    ],
    examples: [],
    starter: script(
      'db.items.insertMany([\n  { name: "Pen", stock: 20 },\n  { name: "Bag", stock: 3 }\n]);\n\nfunction restock(name, qty) {\n  // Add to the stock and return the new stock.\n}\n',
    ),
    visibleChecks: [call("restock", ["Pen", 5], 25)],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "mongo-ft-4",
    moduleId: "mongo-test",
    difficulty: "easy",
    title: "Coupons with a unique code",
    language: "mongo",
    statement: [
      p(
        'Make the `code` of a coupon unique in `coupons`, then store two coupons: `{ code: "SAVE10", percent: 10 }` and `{ code: "SAVE20", percent: 20 }`.',
      ),
    ],
    examples: [],
    starter: script(""),
    visibleChecks: [
      ask(
        "Both coupons are stored",
        { c: "coupons", find: {}, project: { _id: 0 }, sort: { code: 1 } },
        [
          { code: "SAVE10", percent: 10 },
          { code: "SAVE20", percent: 20 },
        ],
      ),
      ask("There is an index on code", { c: "coupons", indexes: true }, ["_id_", "code_1"]),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "mongo-ft-5",
    moduleId: "mongo-test",
    difficulty: "hard",
    title: "The cheapest in a category",
    language: "mongo",
    statement: [
      p(
        "`goods` is stored for you, with `name`, `category` and `price`. Write `cheapest(category)`. It returns the **name** of the cheapest item in that category, or `null` if the category has no items.",
      ),
      p("Declare it with `function cheapest(category) { ... }`."),
    ],
    examples: [],
    starter: script(
      'db.goods.insertMany([\n  { name: "Pen", category: "stationery", price: 10 },\n  { name: "Notebook", category: "stationery", price: 60 },\n  { name: "Bag", category: "travel", price: 450 },\n  { name: "Lock", category: "travel", price: 120 },\n  { name: "Lamp", category: "home", price: 800 }\n]);\n\nfunction cheapest(category) {\n  // The name of the cheapest item, or null.\n}\n',
    ),
    visibleChecks: [call("cheapest", ["travel"], "Lock")],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "mongo-ft-6",
    moduleId: "mongo-test",
    difficulty: "medium",
    title: "Tidy the orders",
    language: "mongo",
    statement: [
      p(
        '`orders` is stored for you. Make two changes: every order with status "packed" becomes "shipped", and every order with status "cancelled" is removed.',
      ),
    ],
    examples: [],
    starter: script(
      'db.orders.insertMany([\n  { id: 1, status: "packed" },\n  { id: 2, status: "cancelled" },\n  { id: 3, status: "new" },\n  { id: 4, status: "packed" },\n  { id: 5, status: "cancelled" }\n]);\n\n// Your two changes go here.\n',
    ),
    visibleChecks: [
      ask(
        "The orders that are left",
        { c: "orders", find: {}, project: { _id: 0 }, sort: { id: 1 } },
        [
          { id: 1, status: "shipped" },
          { id: 3, status: "new" },
          { id: 4, status: "shipped" },
        ],
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
