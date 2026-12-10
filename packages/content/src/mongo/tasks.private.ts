import type { TaskPrivate } from "@witness/shared";
import { call } from "../helpers.js";
import { CLASS, ask } from "./tasks.js";

const script = (code: string) => ({ "script.js": code });
const NOTE = "// The class is already stored for you. Leave these lines as they are.\n";

/** Server-only: hidden checks, reference answers and common mistakes for MongoDB Foundation. */
export const mongoTasksPrivate: Record<string, TaskPrivate> = {
  "mongo-1-easy": {
    hiddenChecks: [
      ask("There are exactly three books", { c: "books", count: {} }, 3),
      ask("The years are numbers, not text", { c: "books", count: { year: { $gt: 1900 } } }, 3),
    ],
    solution: script(
      'db.books.insertMany([\n  { title: "Malgudi Days", year: 1943 },\n  { title: "Train to Pakistan", year: 1956 },\n  { title: "The White Tiger", year: 2008 }\n]);\n',
    ),
    commonMistakes: [
      'Writing the year as text, "1943", so a later query for numbers skips it',
      "Calling insertOne with a list instead of insertMany",
    ],
  },
  "mongo-1-medium": {
    hiddenChecks: [
      ask(
        "A second Notebook code is refused",
        { c: "products", tryInsert: { sku: "N-1" } },
        {
          refused: true,
          duplicate: true,
        },
      ),
      ask(
        "A new code is accepted",
        { c: "products", tryInsert: { sku: "Z-9" } },
        { refused: false },
      ),
      ask("The prices are numbers", { c: "products", count: { price: { $gte: 10 } } }, 3),
    ],
    solution: script(
      'db.products.createIndex({ sku: 1 }, { unique: true });\ndb.products.insertMany([\n  { sku: "N-1", name: "Notebook", price: 60, tags: ["paper", "school"] },\n  { sku: "P-1", name: "Pen", price: 10, tags: ["school"] },\n  { sku: "B-1", name: "Bag", price: 450, tags: ["school", "travel"] }\n]);\n',
    ),
    commonMistakes: [
      "Making the index on the wrong field, or without { unique: true }, so duplicates are allowed",
      "Putting the tags in one text value instead of a list",
    ],
  },
  "mongo-1-hard": {
    hiddenChecks: [
      call("registerUser", ["Ravi", "  Ravi@College.in"], { ok: true }),
      call("registerUser", ["Ravi again", "RAVI@college.in "], { ok: false, reason: "duplicate" }),
      call("registerUser", ["Meena", "meena@college.in"], { ok: true }),
      ask("Three users in all", { c: "users", count: {} }, 3),
      ask("Emails are clean", { c: "users", count: { email: "ravi@college.in" } }, 1),
    ],
    solution: script(
      'db.users.createIndex({ email: 1 }, { unique: true });\n\nfunction registerUser(name, email) {\n  const clean = email.trim().toLowerCase();\n  try {\n    db.users.insertOne({ name, email: clean });\n    return { ok: true };\n  } catch (error) {\n    if (String(error.message).includes("E11000")) return { ok: false, reason: "duplicate" };\n    throw error;\n  }\n}\n',
    ),
    commonMistakes: [
      "Saving the email as typed, so the same address in capitals counts as a new user",
      "Not catching the error, so the second registration crashes the script",
      "Catching every error and calling it a duplicate",
    ],
  },

  "mongo-2-easy": {
    hiddenChecks: [
      call("inCity", ["Delhi"], ["Imran", "Karan", "Pooja"]),
      call("inCity", ["Chennai"], ["Arjun", "Divya", "Ravi"]),
      call("inCity", ["Goa"], []),
    ],
    solution: script(
      `${NOTE}${CLASS}\n\nfunction inCity(city) {\n  return db.students\n    .find({ city })\n    .sort({ name: 1 })\n    .toArray()\n    .map((student) => student.name);\n}\n`,
    ),
    commonMistakes: [
      "Returning whole documents instead of the names",
      "Forgetting the sort, so the names come in the order they were stored",
    ],
  },
  "mongo-2-medium": {
    hiddenChecks: [
      call(
        "topScorers",
        ["EC", 2],
        [
          { name: "Arjun", marks: 91 },
          { name: "Meena", marks: 85 },
        ],
      ),
      call(
        "topScorers",
        ["CS", 10],
        [
          { name: "Asha", marks: 91 },
          { name: "Divya", marks: 88 },
          { name: "Ravi", marks: 78 },
        ],
      ),
      call("topScorers", ["XX", 3], []),
    ],
    solution: script(
      `${NOTE}${CLASS}\n\nfunction topScorers(course, n) {\n  return db.students\n    .find({ course, marks: { $ne: null } }, { name: 1, marks: 1, _id: 0 })\n    .sort({ marks: -1, name: 1 })\n    .limit(n)\n    .toArray();\n}\n`,
    ),
    commonMistakes: [
      "Leaving the null marks in, so Pooja appears when n is large",
      "Forgetting `_id: 0`, so every result carries an _id",
      "Sorting ascending",
    ],
  },
  "mongo-2-hard": {
    hiddenChecks: [
      call("leaderboard", [2, 3], ["Meena", "Ravi", "Sneha"]),
      call("leaderboard", [3, 4], ["Pooja"]),
      call("leaderboard", [4, 4], []),
      call(
        "leaderboard",
        [1, 9],
        ["Arjun", "Asha", "Divya", "Meena", "Ravi", "Sneha", "Karan", "Imran", "Pooja"],
      ),
    ],
    solution: script(
      `${NOTE}${CLASS}\n\nfunction leaderboard(pageNumber, pageSize) {\n  return db.students\n    .find()\n    .sort({ marks: -1, name: 1 })\n    .skip((pageNumber - 1) * pageSize)\n    .limit(pageSize)\n    .toArray()\n    .map((student) => student.name);\n}\n`,
    ),
    commonMistakes: [
      "Skipping pageNumber * pageSize, so page 1 starts one page too far",
      "Sorting by marks only, so ties come in any order",
      "Cutting the list in JavaScript instead of with skip and limit",
    ],
  },

  "mongo-3-easy": {
    hiddenChecks: [
      ask(
        "Only the Pune students changed",
        { c: "students", find: { name: "Arjun" }, project: { _id: 0, marks: 1 } },
        [{ marks: 91 }],
      ),
      ask("Eight students are left", { c: "students", count: {} }, 8),
      ask("Pooja, who has no marks, is still here", { c: "students", count: { name: "Pooja" } }, 1),
    ],
    solution: script(
      `${NOTE}${CLASS}\n\ndb.students.updateMany({ city: "Pune" }, { $inc: { marks: 5 } });\ndb.students.deleteMany({ marks: { $lt: 60 } });\n`,
    ),
    commonMistakes: [
      "Using $set: { marks: 5 }, which gives every Pune student exactly 5 marks",
      "Deleting with an empty filter, which removes everyone",
      "Using updateOne, which changes only the first Pune student",
    ],
  },
  "mongo-3-medium": {
    hiddenChecks: [
      call("recordVisit", ["/contact"], 1),
      call("recordVisit", ["/contact"], 2),
      call("recordVisit", ["/contact"], 3),
      ask("The contact page has one document", { c: "visits", count: { page: "/contact" } }, 1),
      ask("Three pages in all", { c: "visits", count: {} }, 3),
    ],
    solution: script(
      "function recordVisit(page) {\n  db.visits.updateOne({ page }, { $inc: { count: 1 } }, { upsert: true });\n  return db.visits.findOne({ page }).count;\n}\n",
    ),
    commonMistakes: [
      "Reading first and inserting after, which is two steps where one will do",
      "Forgetting upsert, so a new page is never counted",
      "Using $set: { count: 1 }, which starts again every time",
    ],
  },
  "mongo-3-hard": {
    hiddenChecks: [
      call("transfer", ["Ravi", "Pune"], { found: true, from: "Chennai", to: "Pune" }),
      ask(
        "Ravi lives in Pune and remembers Chennai",
        { c: "students", find: { name: "Ravi" }, project: { _id: 0, city: 1, history: 1 } },
        [{ city: "Pune", history: ["Chennai"] }],
      ),
      call("transfer", ["Nobody", "Goa"], { found: false }),
      ask("Still nine students", { c: "students", count: {} }, 9),
      ask(
        "Karan never moved, so has no history",
        { c: "students", count: { history: { $exists: true } } },
        2,
      ),
    ],
    solution: script(
      `${NOTE}${CLASS}\n\nfunction transfer(name, newCity) {\n  const old = db.students.findOne({ name });\n  if (!old) return { found: false };\n  db.students.updateOne({ name }, { $set: { city: newCity }, $push: { history: old.city } });\n  return { found: true, from: old.city, to: newCity };\n}\n`,
    ),
    commonMistakes: [
      "Using upsert, so an unknown name is added to the class",
      "Setting history to the old city instead of pushing, which forgets earlier cities",
      "Moving the student before reading the old city",
    ],
  },

  "mongo-ft-1": {
    hiddenChecks: [
      ask("The year is a number", { c: "cars", count: { year: { $gte: 2000 } } }, 1),
      ask("Exactly one car", { c: "cars", count: {} }, 1),
    ],
    solution: script('db.cars.insertOne({ make: "Tata", model: "Nexon", year: 2023 });\n'),
    commonMistakes: ['Writing the year as text, "2023"'],
  },
  "mongo-ft-2": {
    hiddenChecks: [
      call("from", [1000], []),
      call("from", [10], ["Bag", "Lamp", "Mouse", "Notebook", "Pen"]),
      call("from", [60], ["Bag", "Lamp", "Mouse", "Notebook"]),
    ],
    solution: script(
      'db.products.insertMany([\n  { name: "Notebook", price: 60 },\n  { name: "Pen", price: 10 },\n  { name: "Bag", price: 450 },\n  { name: "Lamp", price: 800 },\n  { name: "Mouse", price: 350 }\n]);\n\nfunction from(min) {\n  return db.products\n    .find({ price: { $gte: min } })\n    .sort({ name: 1 })\n    .toArray()\n    .map((product) => product.name);\n}\n',
    ),
    commonMistakes: ["$gt instead of $gte, which leaves out a product priced exactly min"],
  },
  "mongo-ft-3": {
    hiddenChecks: [
      call("restock", ["Bag", 1], 4),
      call("restock", ["Fan", 2], -1),
      ask("Fan was not added", { c: "items", count: { name: "Fan" } }, 0),
    ],
    solution: script(
      'db.items.insertMany([\n  { name: "Pen", stock: 20 },\n  { name: "Bag", stock: 3 }\n]);\n\nfunction restock(name, qty) {\n  const item = db.items.findOne({ name });\n  if (!item) return -1;\n  db.items.updateOne({ name }, { $inc: { stock: qty } });\n  return item.stock + qty;\n}\n',
    ),
    commonMistakes: ["Using upsert, so an unknown item is created with the quantity"],
  },
  "mongo-ft-4": {
    hiddenChecks: [
      ask(
        "A repeated code is refused",
        { c: "coupons", tryInsert: { code: "SAVE10" } },
        {
          refused: true,
          duplicate: true,
        },
      ),
      ask(
        "A new code is accepted",
        { c: "coupons", tryInsert: { code: "NEW5" } },
        { refused: false },
      ),
    ],
    solution: script(
      'db.coupons.createIndex({ code: 1 }, { unique: true });\ndb.coupons.insertMany([\n  { code: "SAVE10", percent: 10 },\n  { code: "SAVE20", percent: 20 }\n]);\n',
    ),
    commonMistakes: ["Making the index without { unique: true }"],
  },
  "mongo-ft-5": {
    hiddenChecks: [
      call("cheapest", ["stationery"], "Pen"),
      call("cheapest", ["home"], "Lamp"),
      call("cheapest", ["toys"], null),
    ],
    solution: script(
      'db.goods.insertMany([\n  { name: "Pen", category: "stationery", price: 10 },\n  { name: "Notebook", category: "stationery", price: 60 },\n  { name: "Bag", category: "travel", price: 450 },\n  { name: "Lock", category: "travel", price: 120 },\n  { name: "Lamp", category: "home", price: 800 }\n]);\n\nfunction cheapest(category) {\n  const best = db.goods.find({ category }).sort({ price: 1 }).limit(1).toArray()[0];\n  return best ? best.name : null;\n}\n',
    ),
    commonMistakes: ["Reading [0] of an empty list, which crashes for a category with no items"],
  },
  "mongo-ft-6": {
    hiddenChecks: [
      ask("No cancelled orders remain", { c: "orders", count: { status: "cancelled" } }, 0),
      ask("Nothing is left packed", { c: "orders", count: { status: "packed" } }, 0),
      ask("Two orders were shipped", { c: "orders", count: { status: "shipped" } }, 2),
    ],
    solution: script(
      'db.orders.insertMany([\n  { id: 1, status: "packed" },\n  { id: 2, status: "cancelled" },\n  { id: 3, status: "new" },\n  { id: 4, status: "packed" },\n  { id: 5, status: "cancelled" }\n]);\n\ndb.orders.updateMany({ status: "packed" }, { $set: { status: "shipped" } });\ndb.orders.deleteMany({ status: "cancelled" });\n',
    ),
    commonMistakes: ["updateOne, which ships only the first packed order"],
  },
};
