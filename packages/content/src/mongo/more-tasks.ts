import type { Block, Check, Difficulty, Task, TaskPrivate } from "@witness/shared";
import { call, js, list, p } from "../helpers.js";
import { CLASS, ask } from "./tasks.js";

const NOTE = "// This data is already stored for you. Leave these lines as they are.\n";

/** A shop: four customers and their six orders. Dia has not ordered yet. */
const SHOP = `db.customers.insertMany([
  { _id: 1, name: "Anil", city: "Mumbai" },
  { _id: 2, name: "Bina", city: "Pune" },
  { _id: 3, name: "Chetan", city: "Mumbai" },
  { _id: 4, name: "Dia", city: "Kochi" }
]);
db.orders.insertMany([
  { _id: 1, customerId: 1, amount: 500 },
  { _id: 2, customerId: 1, amount: 1200 },
  { _id: 3, customerId: 2, amount: 300 },
  { _id: 4, customerId: 3, amount: 800 },
  { _id: 5, customerId: 3, amount: 200 },
  { _id: 6, customerId: 1, amount: 150 }
]);`;

const LIBRARY = `db.authors.insertMany([
  { _id: 1, name: "Asha Rao" },
  { _id: 2, name: "Dev Nair" },
  { _id: 3, name: "Mira Shah" },
  { _id: 4, name: "Omar Khan" }
]);
db.books.insertMany([
  { _id: 1, title: "Rivers", authorIds: [1, 2] },
  { _id: 2, title: "Salt", authorIds: [2, 3] },
  { _id: 3, title: "Stones", authorIds: [3] },
  { _id: 4, title: "Dust", authorIds: [1, 2, 3] }
]);`;

const EVENTS = (count: number) =>
  `for (let i = 1; i <= ${count}; i += 1) {\n  db.events.insertOne({ _id: i, label: "event " + i });\n}`;

type Spec = {
  key: string;
  title: string;
  statement: Block[];
  seed: string;
  stub: string;
  solution: string;
  visible: Check[];
  hidden: Check[];
  hints: [string, string, string];
  mistakes: string[];
};

const NONE: [string, string, string] = ["", "", ""];

const SPECS: Spec[] = [
  /* ------------------------------------------------------------------ 4: relationships */
  {
    key: "4e",
    title: "A customer's orders",
    statement: [
      p(
        "The shop's `customers` and `orders` are stored. Each order has a `customerId` that points at a customer's `_id`.",
      ),
      p(
        "Write `ordersOf(name)`. It returns the **amounts** of that customer's orders, smallest first. A customer with no orders, or one that does not exist, gives an empty list.",
      ),
      js('ordersOf("Anil")    // [150, 500, 1200]\nordersOf("Nobody")  // []'),
    ],
    seed: SHOP,
    stub: "function ordersOf(name) {\n  // Find the customer, then their orders.\n}\n",
    solution:
      "function ordersOf(name) {\n  const customer = db.customers.findOne({ name });\n  if (!customer) return [];\n  return db.orders\n    .find({ customerId: customer._id })\n    .sort({ amount: 1 })\n    .toArray()\n    .map((order) => order.amount);\n}\n",
    visible: [call("ordersOf", ["Anil"], [150, 500, 1200]), call("ordersOf", ["Dia"], [])],
    hidden: [call("ordersOf", ["Chetan"], [200, 800]), call("ordersOf", ["Nobody"], [])],
    hints: [
      "Two steps: find the customer with `findOne({ name })`, then find the orders with that customer's `_id`.",
      "If `findOne` gives `null`, return `[]` before you read `_id`.",
      "db.orders.find({ customerId: customer._id }).sort({ amount: 1 }).toArray().map((o) => o.amount)",
    ],
    mistakes: [
      "Reading customer._id when the customer is null, which throws",
      "Forgetting to sort",
    ],
  },
  {
    key: "4m",
    title: "Totals for each customer",
    statement: [
      p(
        "Write `customerTotals(city)`. It returns one object for **every customer of that city**, A to Z by name, with the customer's `name`, how many `orders` they have made and the `total` of their amounts. A customer with no orders appears with 0 and 0.",
      ),
      js('customerTotals("Kochi")   // [{ name: "Dia", orders: 0, total: 0 }]'),
      p("Use an aggregation with `$lookup`, which joins another collection into each document."),
    ],
    seed: SHOP,
    stub: "function customerTotals(city) {\n  // db.customers.aggregate([...]).toArray()\n}\n",
    solution:
      'function customerTotals(city) {\n  return db.customers\n    .aggregate([\n      { $match: { city } },\n      { $lookup: { from: "orders", localField: "_id", foreignField: "customerId", as: "mine" } },\n      {\n        $project: {\n          _id: 0,\n          name: 1,\n          orders: { $size: "$mine" },\n          total: { $sum: "$mine.amount" }\n        }\n      },\n      { $sort: { name: 1 } }\n    ])\n    .toArray();\n}\n',
    visible: [
      call(
        "customerTotals",
        ["Mumbai"],
        [
          { name: "Anil", orders: 3, total: 1850 },
          { name: "Chetan", orders: 2, total: 1000 },
        ],
      ),
      call("customerTotals", ["Kochi"], [{ name: "Dia", orders: 0, total: 0 }]),
    ],
    hidden: [
      call("customerTotals", ["Pune"], [{ name: "Bina", orders: 1, total: 300 }]),
      call("customerTotals", ["Goa"], []),
    ],
    hints: [
      "`$match` the city first, then `$lookup` the orders into a list on each customer.",
      'A `$lookup` keeps customers with no orders (their list is empty), unlike a plain join. `$size` counts the list and `$sum: "$mine.amount"` adds the amounts in it.',
      '{ $lookup: { from: "orders", localField: "_id", foreignField: "customerId", as: "mine" } }',
    ],
    mistakes: ["Using $unwind without keeping empty lists, which drops customers with no orders"],
  },
  {
    key: "4h",
    title: "Who wrote with whom",
    statement: [
      p(
        "Books and authors are many to many: each book keeps a list `authorIds`. Write `coauthors(name)`. It returns the **names** of the other authors who share at least one book with that author, A to Z, each name once.",
      ),
      js('coauthors("Dev Nair")   // ["Asha Rao", "Mira Shah"]\ncoauthors("Omar Khan")  // []'),
      p("An author who does not exist has no co-authors."),
    ],
    seed: LIBRARY,
    stub: "function coauthors(name) {\n  // Find the author, their books, then the other authors in those books.\n}\n",
    solution:
      "function coauthors(name) {\n  const author = db.authors.findOne({ name });\n  if (!author) return [];\n  const ids = new Set();\n  for (const book of db.books.find({ authorIds: author._id }).toArray()) {\n    for (const id of book.authorIds) if (id !== author._id) ids.add(id);\n  }\n  return db.authors\n    .find({ _id: { $in: [...ids] } })\n    .sort({ name: 1 })\n    .toArray()\n    .map((other) => other.name);\n}\n",
    visible: [
      call("coauthors", ["Dev Nair"], ["Asha Rao", "Mira Shah"]),
      call("coauthors", ["Omar Khan"], []),
    ],
    hidden: [
      call("coauthors", ["Mira Shah"], ["Asha Rao", "Dev Nair"]),
      call("coauthors", ["Asha Rao"], ["Dev Nair", "Mira Shah"]),
      call("coauthors", ["Nobody"], []),
    ],
    hints: [
      "`db.books.find({ authorIds: id })` matches books whose list **contains** the id.",
      "Collect the ids from those books, leave out the author's own id, and drop repeats (a `Set` does that).",
      "db.authors.find({ _id: { $in: [...ids] } }).sort({ name: 1 })",
    ],
    mistakes: [
      "Including the author in their own co-authors",
      "Listing a co-author once for each book",
    ],
  },

  /* ------------------------------------------------------------------ 5: indexes */
  {
    key: "5e",
    title: "Index the city",
    statement: [
      p(
        "Searches in `students` by city are slow. Create an index on `city`, ascending. Leave the data as it is.",
      ),
    ],
    seed: CLASS,
    stub: "// Create the index on db.students here.\n",
    solution: "db.students.createIndex({ city: 1 });\n",
    visible: [
      ask("students has an index on city", { c: "students", indexes: true }, ["_id_", "city_1"]),
    ],
    hidden: [
      ask("The index is on city only", { c: "students", indexKeys: true }, [["_id:1"], ["city:1"]]),
      ask("The students are untouched", { c: "students", count: {} }, 9),
    ],
    hints: [
      "`createIndex` takes the fields to index: `{ city: 1 }`. The 1 means ascending.",
      "Call it on the collection: `db.students.createIndex(...)`.",
      "db.students.createIndex({ city: 1 });",
    ],
    mistakes: ["Calling createIndex on db instead of on the collection"],
  },
  {
    key: "5m",
    title: "One roll number for each course",
    statement: [
      p(
        "`rolls` holds students with a `course` and a `rollNo`. A roll number may repeat across courses, but **not inside one course**. CS 1 and EC 1 are fine; two CS 1 are not.",
      ),
      p("Create the index that enforces it."),
    ],
    seed: `db.rolls.insertMany([
  { course: "CS", rollNo: 1, name: "Asha" },
  { course: "CS", rollNo: 2, name: "Ravi" },
  { course: "EC", rollNo: 1, name: "Meena" }
]);`,
    stub: "// Make the pair (course, rollNo) unique.\n",
    solution: "db.rolls.createIndex({ course: 1, rollNo: 1 }, { unique: true });\n",
    visible: [
      ask(
        "A second CS 1 is refused",
        { c: "rolls", tryInsert: { course: "CS", rollNo: 1 } },
        {
          refused: true,
          duplicate: true,
        },
      ),
      ask(
        "ME 1 is accepted",
        { c: "rolls", tryInsert: { course: "ME", rollNo: 1 } },
        {
          refused: false,
        },
      ),
    ],
    hidden: [
      ask(
        "EC 2 is accepted",
        { c: "rolls", tryInsert: { course: "EC", rollNo: 2 } },
        {
          refused: false,
        },
      ),
      ask(
        "A second EC 1 is refused",
        { c: "rolls", tryInsert: { course: "EC", rollNo: 1 } },
        {
          refused: true,
          duplicate: true,
        },
      ),
      ask("The index covers course then rollNo", { c: "rolls", indexKeys: true }, [
        ["_id:1"],
        ["course:1", "rollNo:1"],
      ]),
    ],
    hints: [
      "An index on **two fields** makes the pair unique when you add `{ unique: true }`.",
      "`createIndex` takes the keys first and the options second.",
      "db.rolls.createIndex({ course: 1, rollNo: 1 }, { unique: true });",
    ],
    mistakes: ["Making each field unique on its own, which refuses CS 1 and EC 1 together"],
  },
  {
    key: "5h",
    title: "An index for the leaderboard",
    statement: [
      p(
        "A page shows the best students of a course: filter by `course`, sort by `marks`, high to low. One **compound index** can serve both.",
      ),
      p(
        'Create it on `course` ascending then `marks` descending, and name it `"course_marks"`. Then write `bestIn(course, n)`: the names of the `n` best students of that course (highest marks first, ties by name, students with no marks left out).',
      ),
    ],
    seed: CLASS,
    stub: "// 1. Create the compound index.\n\nfunction bestIn(course, n) {\n  // 2. Names of the n best students.\n}\n",
    solution:
      'db.students.createIndex({ course: 1, marks: -1 }, { name: "course_marks" });\n\nfunction bestIn(course, n) {\n  return db.students\n    .find({ course, marks: { $ne: null } })\n    .sort({ marks: -1, name: 1 })\n    .limit(n)\n    .toArray()\n    .map((student) => student.name);\n}\n',
    visible: [
      ask("The index is called course_marks", { c: "students", indexes: true }, [
        "_id_",
        "course_marks",
      ]),
      call("bestIn", ["CS", 2], ["Asha", "Divya"]),
    ],
    hidden: [
      ask("course comes first, then marks, descending", { c: "students", indexKeys: true }, [
        ["_id:1"],
        ["course:1", "marks:-1"],
      ]),
      call("bestIn", ["EC", 2], ["Arjun", "Meena"]),
      call("bestIn", ["ME", 5], ["Sneha", "Imran"]),
      call("bestIn", ["CS", 10], ["Asha", "Divya", "Ravi"]),
    ],
    hints: [
      "Put the field you filter by with equality first, then the field you sort by.",
      'Give the index a name with the second argument: `{ name: "course_marks" }`.',
      "find({ course, marks: { $ne: null } }).sort({ marks: -1, name: 1 }).limit(n)",
    ],
    mistakes: [
      "Putting marks first, which cannot serve a filter on course",
      "Leaving Pooja (no marks) in the list",
    ],
  },

  /* ------------------------------------------------------------------ 6: atomic changes */
  {
    key: "6e",
    title: "Buy without overselling",
    statement: [
      p(
        "`products` holds each `sku` with its `stock`. Write `buy(sku, qty)`. If there is enough stock it takes `qty` away and returns `{ ok: true, left: <stock now> }`. If not, or the sku does not exist, it changes nothing and returns `{ ok: false }`.",
      ),
      p(
        "Do it with **one** update that checks the stock and changes it together, so two buyers cannot both take the last item.",
      ),
    ],
    seed: `db.products.insertMany([\n  { sku: "PEN", stock: 10 },\n  { sku: "BAG", stock: 2 }\n]);`,
    stub: "function buy(sku, qty) {\n  // One findOneAndUpdate that only matches when stock is enough.\n}\n",
    solution:
      'function buy(sku, qty) {\n  const after = db.products.findOneAndUpdate(\n    { sku, stock: { $gte: qty } },\n    { $inc: { stock: -qty } },\n    { returnDocument: "after" }\n  );\n  return after ? { ok: true, left: after.stock } : { ok: false };\n}\n',
    visible: [
      call("buy", ["PEN", 3], { ok: true, left: 7 }),
      call("buy", ["BAG", 5], { ok: false }),
    ],
    hidden: [
      call("buy", ["PEN", 7], { ok: true, left: 0 }),
      call("buy", ["PEN", 1], { ok: false }),
      call("buy", ["NOPE", 1], { ok: false }),
      ask(
        "The bag was never touched",
        { c: "products", find: { sku: "BAG" }, project: { _id: 0 } },
        [{ sku: "BAG", stock: 2 }],
      ),
    ],
    hints: [
      "Put the stock test **inside the filter**: `{ sku, stock: { $gte: qty } }`. If it does not match, nothing changes.",
      '`$inc: { stock: -qty }` takes stock away in the same step. `returnDocument: "after"` gives you the new document, or `null` when nothing matched.',
      'findOneAndUpdate({ sku, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { returnDocument: "after" })',
    ],
    mistakes: [
      "Reading the stock, checking it in JavaScript, then updating: two buyers can both pass the check",
    ],
  },
  {
    key: "6m",
    title: "A ticket counter",
    statement: [
      p(
        'A single document in `counters`, `{ _id: "ticket", seq: 0 }`, counts the tickets given out. Write `nextTicket()`. Each call returns the **next number** (1, 2, 3, …) and stores it. Two calls at once must never get the same number.',
      ),
    ],
    seed: `db.counters.insertOne({ _id: "ticket", seq: 0 });`,
    stub: "function nextTicket() {\n  // Add one and read the new value in a single step.\n}\n",
    solution:
      'function nextTicket() {\n  return db.counters.findOneAndUpdate(\n    { _id: "ticket" },\n    { $inc: { seq: 1 } },\n    { returnDocument: "after" }\n  ).seq;\n}\n',
    visible: [
      call("nextTicket", [], 1, "The first ticket is 1"),
      call("nextTicket", [], 2, "The second ticket is 2"),
    ],
    hidden: [
      call("nextTicket", [], 3, "The third ticket is 3"),
      call("nextTicket", [], 4, "The fourth ticket is 4"),
      ask("The counter holds 4", { c: "counters", find: {}, project: { _id: 0 } }, [{ seq: 4 }]),
    ],
    hints: [
      "`$inc` adds to a number inside the database, so it cannot lose a count when two calls overlap.",
      '`findOneAndUpdate` with `returnDocument: "after"` gives you the document as it is after the change.',
      "return db.counters.findOneAndUpdate(...).seq",
    ],
    mistakes: [
      "Reading seq, adding 1 in JavaScript and saving it back: two calls can give the same ticket",
    ],
  },
  {
    key: "6h",
    title: "Do not overwrite a newer edit",
    statement: [
      p(
        "Two people open the same document and both save. The second save should not wipe out the first one without knowing. Each document in `notes` has a `version` number.",
      ),
      p(
        "Write `rename(id, name, version)`. It changes the note's `name` **only if** its version is still `version`, and raises the version by 1. It returns `{ saved: true, version: <new version> }`, or `{ saved: false }` if the version had moved on or the note does not exist.",
      ),
    ],
    seed: `db.notes.insertOne({ _id: 1, name: "Draft", version: 1 });`,
    stub: "function rename(id, name, version) {\n  // Match on both the id and the version.\n}\n",
    solution:
      "function rename(id, name, version) {\n  const result = db.notes.updateOne(\n    { _id: id, version },\n    { $set: { name }, $inc: { version: 1 } }\n  );\n  return result.modifiedCount === 1 ? { saved: true, version: version + 1 } : { saved: false };\n}\n",
    visible: [
      call("rename", [1, "Plan", 1], { saved: true, version: 2 }),
      call("rename", [1, "Plan B", 1], { saved: false }),
    ],
    hidden: [
      call("rename", [1, "Plan B", 2], { saved: true, version: 3 }),
      call("rename", [9, "Lost", 1], { saved: false }),
      ask("The note holds the last good save", { c: "notes", find: {}, project: { _id: 0 } }, [
        { name: "Plan B", version: 3 },
      ]),
    ],
    hints: [
      "Put the version in the filter: `{ _id: id, version }`. A stale version matches nothing.",
      "Change the name and the version together in one update: `$set` and `$inc`.",
      "Check `modifiedCount === 1` to know whether the save happened.",
    ],
    mistakes: ["Updating by _id only, so the older edit silently overwrites the newer one"],
  },

  /* ------------------------------------------------------------------ 7: schema design */
  {
    key: "7e",
    title: "An address inside the member",
    statement: [
      p(
        "A member's address is only ever read with the member, so it belongs **inside** the member's document. Write `register(name, street, city)`. It stores one document in `members`:",
      ),
      js('{ name: "Asha", address: { street: "12 Park Rd", city: "Pune" } }'),
      p("It returns the city it stored."),
    ],
    seed: "",
    stub: "function register(name, street, city) {\n  // Store the member with an embedded address.\n}\n",
    solution:
      "function register(name, street, city) {\n  db.members.insertOne({ name, address: { street, city } });\n  return city;\n}\n",
    visible: [
      call("register", ["Asha", "12 Park Rd", "Pune"], "Pune"),
      ask(
        "Asha is stored with her address inside",
        { c: "members", find: {}, project: { _id: 0 } },
        [{ name: "Asha", address: { street: "12 Park Rd", city: "Pune" } }],
      ),
    ],
    hidden: [
      call("register", ["Ravi", "3 Mall Rd", "Chennai"], "Chennai"),
      ask(
        "Members can be found by the city inside",
        {
          c: "members",
          count: { "address.city": "Chennai" },
        },
        1,
      ),
      ask("Two members in all", { c: "members", count: {} }, 2),
    ],
    hints: [
      "An embedded document is an object inside the object: `address: { street, city }`.",
      "Use `insertOne` once, with the whole member.",
      "db.members.insertOne({ name, address: { street, city } });",
    ],
    mistakes: ["Storing street and city as separate top-level fields"],
  },
  {
    key: "7m",
    title: "Comments inside a post",
    statement: [
      p(
        "A blog post keeps its `comments` in a list inside the post, and a `commentCount` so the count is quick to read.",
      ),
      p(
        "Write `addComment(postId, author, text)`: add `{ author, text }` to the post's comments and raise `commentCount` by 1 in the **same update**. It returns the new `commentCount`, or `null` if the post does not exist.",
      ),
      p("Write `topPosts(n)`: the titles of the `n` posts with the most comments, ties A to Z."),
    ],
    seed: `db.posts.insertMany([
  { _id: 1, title: "Hello", comments: [], commentCount: 0 },
  { _id: 2, title: "Indexes", comments: [], commentCount: 0 },
  { _id: 3, title: "Joins", comments: [], commentCount: 0 }
]);`,
    stub: "function addComment(postId, author, text) {\n  // One updateOne with $push and $inc.\n}\n\nfunction topPosts(n) {\n  // Most comments first.\n}\n",
    solution:
      'function addComment(postId, author, text) {\n  const after = db.posts.findOneAndUpdate(\n    { _id: postId },\n    { $push: { comments: { author, text } }, $inc: { commentCount: 1 } },\n    { returnDocument: "after" }\n  );\n  return after ? after.commentCount : null;\n}\n\nfunction topPosts(n) {\n  return db.posts\n    .find()\n    .sort({ commentCount: -1, title: 1 })\n    .limit(n)\n    .toArray()\n    .map((post) => post.title);\n}\n',
    visible: [
      call("addComment", [2, "Asha", "Nice"], 1),
      call("addComment", [2, "Ravi", "+1"], 2),
      call("addComment", [3, "Meena", "ok"], 1),
      call("topPosts", [2], ["Indexes", "Joins"]),
    ],
    hidden: [
      call("addComment", [1, "Karan", "hi"], 1),
      call("addComment", [99, "Ghost", "boo"], null),
      call("topPosts", [3], ["Indexes", "Hello", "Joins"]),
      ask(
        "The comments are kept inside the post, in order",
        {
          c: "posts",
          find: { _id: 2 },
          project: { _id: 0, comments: 1 },
        },
        [
          {
            comments: [
              { author: "Asha", text: "Nice" },
              { author: "Ravi", text: "+1" },
            ],
          },
        ],
      ),
    ],
    hints: [
      "One `findOneAndUpdate` can use two operators: `$push` for the comment and `$inc` for the count.",
      '`returnDocument: "after"` gives the post with its new count, or `null` when no post matched.',
      "find().sort({ commentCount: -1, title: 1 }).limit(n)",
    ],
    mistakes: [
      "Counting the comments in JavaScript on every read",
      "Pushing the comment and raising the count in two separate updates",
    ],
  },
  {
    key: "7h",
    title: "Reviews kept apart, with a running average",
    statement: [
      p(
        "A product may get thousands of reviews, so they live in their own collection `reviews`, one document each: `{ sku, stars, text }`. The product itself keeps two counters, `ratingCount` and `ratingSum`, so its average is quick to read.",
      ),
      p(
        "Write `addReview(sku, stars, text)`. It stores the review, raises the product's counters in one update, and returns `{ average: <ratingSum / ratingCount, rounded to 1 decimal> }`. If the sku does not exist it stores nothing and returns `null`.",
      ),
    ],
    seed: `db.products.insertOne({ sku: "PEN", name: "Pen", ratingCount: 0, ratingSum: 0 });`,
    stub: "function addReview(sku, stars, text) {\n  // Check the product, store the review, update the counters.\n}\n",
    solution:
      'function addReview(sku, stars, text) {\n  if (!db.products.findOne({ sku })) return null;\n  db.reviews.insertOne({ sku, stars, text });\n  const product = db.products.findOneAndUpdate(\n    { sku },\n    { $inc: { ratingCount: 1, ratingSum: stars } },\n    { returnDocument: "after" }\n  );\n  return { average: Math.round((product.ratingSum / product.ratingCount) * 10) / 10 };\n}\n',
    visible: [
      call("addReview", ["PEN", 5, "great"], { average: 5 }),
      call("addReview", ["PEN", 4, "ok"], { average: 4.5 }),
      ask("Two reviews are stored", { c: "reviews", count: {} }, 2),
    ],
    hidden: [
      call("addReview", ["PEN", 4, "fine"], { average: 4.3 }),
      call("addReview", ["NOPE", 3, "x"], null),
      ask("A review for a missing product is not stored", { c: "reviews", count: {} }, 3),
      ask(
        "The product holds the totals",
        {
          c: "products",
          find: { sku: "PEN" },
          project: { _id: 0, ratingCount: 1, ratingSum: 1 },
        },
        [{ ratingCount: 3, ratingSum: 13 }],
      ),
    ],
    hints: [
      "Look the product up first. If there is none, return `null` before you store anything.",
      "`$inc` can change two fields at once: `{ ratingCount: 1, ratingSum: stars }`.",
      "average = Math.round((ratingSum / ratingCount) * 10) / 10",
    ],
    mistakes: [
      "Storing the review before checking the product exists",
      "Forgetting to round, so 4.333… comes back",
    ],
  },

  /* ------------------------------------------------------------------ 8: safety */
  {
    key: "8e",
    title: "Never send the password",
    statement: [
      p(
        "`users` holds each user's `name`, `email`, `role` and `password`. Write `publicUser(name)`. It returns the user **without** the `password` and without the `_id`, or `null` if there is no such user.",
      ),
    ],
    seed: `db.users.insertMany([
  { name: "asha", email: "asha@x.in", role: "admin", password: "s3cret-hash-1" },
  { name: "ravi", email: "ravi@x.in", role: "user", password: "s3cret-hash-2" }
]);`,
    stub: "function publicUser(name) {\n  // Find the user, leaving the secret out.\n}\n",
    solution:
      "function publicUser(name) {\n  return db.users.findOne({ name }, { _id: 0, password: 0 });\n}\n",
    visible: [
      call("publicUser", ["asha"], { name: "asha", email: "asha@x.in", role: "admin" }),
      call("publicUser", ["nobody"], null),
    ],
    hidden: [call("publicUser", ["ravi"], { name: "ravi", email: "ravi@x.in", role: "user" })],
    hints: [
      "The second argument of `findOne` is a projection: which fields to include or leave out.",
      "`{ password: 0 }` leaves one field out. `_id` is included unless you also say `_id: 0`.",
      "db.users.findOne({ name }, { _id: 0, password: 0 })",
    ],
    mistakes: [
      "Deleting the field in JavaScript after reading it: the secret has already left the database",
    ],
  },
  {
    key: "8m",
    title: "Remove and restore",
    statement: [
      p(
        "Never really delete a student by accident. Mark them as removed instead, with `removed: true`.",
      ),
      list([
        "`removeStudent(name)`: marks a student who is not yet removed. Returns `true`, or `false` if there is no such live student.",
        "`restoreStudent(name)`: takes the mark off a removed student. Returns `true`, or `false` if there is no such removed student.",
        "`activeNames()`: the names of students who are not removed, A to Z.",
      ]),
      p("No document may ever be deleted."),
    ],
    seed: CLASS,
    stub: "function removeStudent(name) {\n}\n\nfunction restoreStudent(name) {\n}\n\nfunction activeNames() {\n}\n",
    solution:
      'function removeStudent(name) {\n  return db.students.updateOne({ name, removed: { $ne: true } }, { $set: { removed: true } }).modifiedCount === 1;\n}\n\nfunction restoreStudent(name) {\n  return db.students.updateOne({ name, removed: true }, { $unset: { removed: "" } }).modifiedCount === 1;\n}\n\nfunction activeNames() {\n  return db.students\n    .find({ removed: { $ne: true } })\n    .sort({ name: 1 })\n    .toArray()\n    .map((student) => student.name);\n}\n',
    visible: [
      call("removeStudent", ["Karan"], true),
      call("removeStudent", ["Karan"], false, "Removing Karan twice does nothing the second time"),
      call(
        "activeNames",
        [],
        ["Arjun", "Asha", "Divya", "Imran", "Meena", "Pooja", "Ravi", "Sneha"],
      ),
    ],
    hidden: [
      call("restoreStudent", ["Karan"], true),
      call(
        "restoreStudent",
        ["Karan"],
        false,
        "Restoring Karan twice does nothing the second time",
      ),
      call("restoreStudent", ["Nobody"], false),
      call(
        "activeNames",
        [],
        ["Arjun", "Asha", "Divya", "Imran", "Karan", "Meena", "Pooja", "Ravi", "Sneha"],
        "Everyone is active again",
      ),
      ask("Nobody was deleted", { c: "students", count: {} }, 9),
    ],
    hints: [
      "`{ removed: { $ne: true } }` matches students whose `removed` is missing **or** false.",
      "`updateOne` tells you `modifiedCount`: 1 when something changed, 0 when nothing matched.",
      "To restore, `$unset` the field and match only students that have `removed: true`.",
    ],
    mistakes: ["Filtering with { removed: false }, which skips students that never had the field"],
  },
  {
    key: "8h",
    title: "An audit trail",
    statement: [
      p("Every change of marks must leave a record. Write `changeMarks(name, marks)`:"),
      list([
        "If there is no such student, or the marks are already that value, change and record nothing and return `false`.",
        "Otherwise set the new marks, add `{ name, from, to }` to the `audit` collection (`from` is the old marks, even when they were `null`), and return `true`.",
      ]),
    ],
    seed: CLASS,
    stub: "function changeMarks(name, marks) {\n  // Read the old marks, change them, then write the audit record.\n}\n",
    solution:
      "function changeMarks(name, marks) {\n  const student = db.students.findOne({ name });\n  if (!student || student.marks === marks) return false;\n  db.students.updateOne({ _id: student._id }, { $set: { marks } });\n  db.audit.insertOne({ name, from: student.marks, to: marks });\n  return true;\n}\n",
    visible: [
      call("changeMarks", ["Ravi", 80], true),
      call("changeMarks", ["Ravi", 80], false, "The same marks again changes nothing"),
      ask("One record of the change", { c: "audit", find: {}, project: { _id: 0 } }, [
        { name: "Ravi", from: 78, to: 80 },
      ]),
    ],
    hidden: [
      call("changeMarks", ["Pooja", 70], true),
      call("changeMarks", ["Nobody", 1], false),
      ask(
        "Pooja's record starts from null",
        {
          c: "audit",
          find: { name: "Pooja" },
          project: { _id: 0 },
        },
        [{ name: "Pooja", from: null, to: 70 }],
      ),
      ask("Two records in all", { c: "audit", count: {} }, 2),
    ],
    hints: [
      "Read the student first: you need the old marks for the record.",
      "Return early with `false` when the student is missing or the marks would not change.",
      "db.audit.insertOne({ name, from: student.marks, to: marks });",
    ],
    mistakes: ["Writing an audit record for a change that did not happen"],
  },

  /* ------------------------------------------------------------------ 9: scaling */
  {
    key: "9e",
    title: "Average marks by course",
    statement: [
      p(
        "Write `averageByCourse(min)`. It returns one `{ course, average }` for every course that has **at least `min` students with marks**, A to Z by course. `average` is rounded to 1 decimal. Students without marks are not counted.",
      ),
      js(
        'averageByCourse(3)   // [{ course: "CS", average: 85.7 }, { course: "EC", average: 79.3 }]',
      ),
      p("Do the work in the database, with an aggregation."),
    ],
    seed: CLASS,
    stub: "function averageByCourse(min) {\n  // db.students.aggregate([...]).toArray()\n}\n",
    solution:
      'function averageByCourse(min) {\n  return db.students\n    .aggregate([\n      { $match: { marks: { $ne: null } } },\n      { $group: { _id: "$course", n: { $sum: 1 }, avg: { $avg: "$marks" } } },\n      { $match: { n: { $gte: min } } },\n      { $project: { _id: 0, course: "$_id", average: { $round: ["$avg", 1] } } },\n      { $sort: { course: 1 } }\n    ])\n    .toArray();\n}\n',
    visible: [
      call(
        "averageByCourse",
        [3],
        [
          { course: "CS", average: 85.7 },
          { course: "EC", average: 79.3 },
        ],
      ),
      call("averageByCourse", [4], []),
    ],
    hidden: [
      call(
        "averageByCourse",
        [2],
        [
          { course: "CS", average: 85.7 },
          { course: "EC", average: 79.3 },
          { course: "ME", average: 64 },
        ],
      ),
      call(
        "averageByCourse",
        [1],
        [
          { course: "CS", average: 85.7 },
          { course: "EC", average: 79.3 },
          { course: "ME", average: 64 },
        ],
      ),
    ],
    hints: [
      "`$group` by course, and count the students in the group with `$sum: 1`.",
      "A second `$match` after the group keeps only the groups that are big enough.",
      '{ $project: { _id: 0, course: "$_id", average: { $round: ["$avg", 1] } } }',
    ],
    mistakes: ["Counting Pooja, who has no marks, in the course size"],
  },
  {
    key: "9m",
    title: "The best of each course",
    statement: [
      p(
        "Write `bestPerCourse(min)`. For every course, it gives the single best student whose marks are **at least `min`**, as `{ course, name, marks }`, A to Z by course. If marks tie, the name first in the alphabet wins. A course with nobody that high is left out.",
      ),
    ],
    seed: CLASS,
    stub: "function bestPerCourse(min) {\n  // Sort, then group and take the first of each group.\n}\n",
    solution:
      'function bestPerCourse(min) {\n  return db.students\n    .aggregate([\n      { $match: { marks: { $gte: min } } },\n      { $sort: { marks: -1, name: 1 } },\n      { $group: { _id: "$course", name: { $first: "$name" }, marks: { $first: "$marks" } } },\n      { $project: { _id: 0, course: "$_id", name: 1, marks: 1 } },\n      { $sort: { course: 1 } }\n    ])\n    .toArray();\n}\n',
    visible: [
      call(
        "bestPerCourse",
        [0],
        [
          { course: "CS", name: "Asha", marks: 91 },
          { course: "EC", name: "Arjun", marks: 91 },
          { course: "ME", name: "Sneha", marks: 73 },
        ],
      ),
    ],
    hidden: [
      call(
        "bestPerCourse",
        [80],
        [
          { course: "CS", name: "Asha", marks: 91 },
          { course: "EC", name: "Arjun", marks: 91 },
        ],
      ),
      call("bestPerCourse", [95], []),
    ],
    hints: [
      "Sort **before** grouping: `$first` takes the first document of each group in the order they arrive.",
      "A `$match` with `marks: { $gte: min }` also leaves out students with no marks.",
      '{ $group: { _id: "$course", name: { $first: "$name" }, marks: { $first: "$marks" } } }',
    ],
    mistakes: ["Grouping before sorting, so $first picks an arbitrary student"],
  },
  {
    key: "9h",
    title: "Pages that stay fast",
    statement: [
      p(
        "`events` has thousands of documents, with numbers `1, 2, 3, …` as their `_id`. A page far down the list must not make the database read and throw away everything before it, which is what `skip` does.",
      ),
      p(
        "Write `page(afterId, size)`: the next `size` events after `afterId`, in `_id` order. It returns `{ ids, next }`, where `ids` are the `_id`s on the page, and `next` is the last id of the page **if more events follow it**, otherwise `null`.",
      ),
      js(
        "page(0, 5)    // { ids: [1, 2, 3, 4, 5], next: 5 }\npage(28, 5)   // { ids: [29, 30], next: null }",
      ),
    ],
    seed: EVENTS(30),
    stub: "function page(afterId, size) {\n  // Use a range on _id, not skip.\n}\n",
    solution:
      "function page(afterId, size) {\n  const rows = db.events\n    .find({ _id: { $gt: afterId } })\n    .sort({ _id: 1 })\n    .limit(size + 1)\n    .toArray();\n  const ids = rows.slice(0, size).map((row) => row._id);\n  return { ids, next: rows.length > size ? ids[ids.length - 1] : null };\n}\n",
    visible: [
      call("page", [0, 5], { ids: [1, 2, 3, 4, 5], next: 5 }),
      call("page", [28, 5], { ids: [29, 30], next: null }),
    ],
    hidden: [
      call("page", [10, 3], { ids: [11, 12, 13], next: 13 }),
      call("page", [27, 3], { ids: [28, 29, 30], next: null }),
      call("page", [30, 5], { ids: [], next: null }),
    ],
    hints: [
      "Start after a known `_id`: `find({ _id: { $gt: afterId } })`, sorted by `_id`.",
      "Ask for **one more** than the page size. If it arrives, there is a next page.",
      "next = rows.length > size ? last id on the page : null",
    ],
    mistakes: [
      "Using skip, which still reads every skipped document",
      "Setting next on the very last page",
    ],
  },

  /* ------------------------------------------------------------------ test questions */
  {
    key: "it1",
    title: "Who placed the order",
    statement: [
      p(
        "Write `nameOf(orderId)`: the name of the customer who placed that order, or `null` if there is no such order.",
      ),
    ],
    seed: SHOP,
    stub: "function nameOf(orderId) {\n}\n",
    solution:
      "function nameOf(orderId) {\n  const order = db.orders.findOne({ _id: orderId });\n  if (!order) return null;\n  return db.customers.findOne({ _id: order.customerId }).name;\n}\n",
    visible: [call("nameOf", [1], "Anil"), call("nameOf", [4], "Chetan")],
    hidden: [call("nameOf", [3], "Bina"), call("nameOf", [99], null)],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "it2",
    title: "Parts with a unique code",
    statement: [
      p("No two documents in `parts` may share a `sku`. Create the index that enforces it."),
    ],
    seed: `db.parts.insertMany([{ sku: "A1", name: "Bolt" }, { sku: "B2", name: "Nut" }]);`,
    stub: "// Create the unique index here.\n",
    solution: "db.parts.createIndex({ sku: 1 }, { unique: true });\n",
    visible: [
      ask(
        "A repeated sku is refused",
        { c: "parts", tryInsert: { sku: "A1" } },
        { refused: true, duplicate: true },
      ),
    ],
    hidden: [
      ask("A new sku is accepted", { c: "parts", tryInsert: { sku: "Z9" } }, { refused: false }),
      ask("The index is on sku", { c: "parts", indexes: true }, ["_id_", "sku_1"]),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "it3",
    title: "Count the likes",
    statement: [
      p(
        "Write `like(postId)`. It adds one to the post's `likes` and returns the new number, or `null` if there is no such post. Do it in one update.",
      ),
    ],
    seed: `db.posts.insertMany([{ _id: 1, likes: 0 }, { _id: 2, likes: 5 }]);`,
    stub: "function like(postId) {\n}\n",
    solution:
      'function like(postId) {\n  const after = db.posts.findOneAndUpdate({ _id: postId }, { $inc: { likes: 1 } }, { returnDocument: "after" });\n  return after ? after.likes : null;\n}\n',
    visible: [call("like", [1], 1), call("like", [1], 2, "A second like makes 2")],
    hidden: [
      call("like", [1], 3, "A third like makes 3"),
      call("like", [2], 6),
      call("like", [9], null),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "it4",
    title: "Customers with few orders",
    statement: [
      p(
        "Write `fewerThan(n)`: the names of customers with **fewer than `n` orders**, A to Z. Use an aggregation with `$lookup`.",
      ),
    ],
    seed: SHOP,
    stub: "function fewerThan(n) {\n}\n",
    solution:
      'function fewerThan(n) {\n  return db.customers\n    .aggregate([\n      { $lookup: { from: "orders", localField: "_id", foreignField: "customerId", as: "mine" } },\n      { $match: { $expr: { $lt: [{ $size: "$mine" }, n] } } },\n      { $sort: { name: 1 } }\n    ])\n    .toArray()\n    .map((customer) => customer.name);\n}\n',
    visible: [call("fewerThan", [1], ["Dia"]), call("fewerThan", [2], ["Bina", "Dia"])],
    hidden: [
      call("fewerThan", [3], ["Bina", "Chetan", "Dia"]),
      call("fewerThan", [0], []),
      call("fewerThan", [4], ["Anil", "Bina", "Chetan", "Dia"]),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "it5",
    title: "City, then name",
    statement: [
      p(
        'Create an index on `city` then `name` (both ascending) in `students`, and call it `"city_name"`.',
      ),
    ],
    seed: CLASS,
    stub: "// Create the index here.\n",
    solution: 'db.students.createIndex({ city: 1, name: 1 }, { name: "city_name" });\n',
    visible: [
      ask("The index is called city_name", { c: "students", indexes: true }, ["_id_", "city_name"]),
    ],
    hidden: [
      ask("city comes first", { c: "students", indexKeys: true }, [
        ["_id:1"],
        ["city:1", "name:1"],
      ]),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "it6",
    title: "Orders from one city",
    statement: [
      p(
        "Write `ordersInCity(city)`: how many orders were placed by customers who live in that city.",
      ),
    ],
    seed: SHOP,
    stub: "function ordersInCity(city) {\n}\n",
    solution:
      "function ordersInCity(city) {\n  const ids = db.customers.find({ city }).toArray().map((customer) => customer._id);\n  return db.orders.countDocuments({ customerId: { $in: ids } });\n}\n",
    visible: [call("ordersInCity", ["Mumbai"], 5), call("ordersInCity", ["Kochi"], 0)],
    hidden: [call("ordersInCity", ["Pune"], 1), call("ordersInCity", ["Goa"], 0)],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at1",
    title: "Tag a post",
    statement: [
      p(
        "Write `addTag(id, tag)`: add the tag to the post's `tags` **unless it is already there**, and return the tags. A post that does not exist gives `null`.",
      ),
    ],
    seed: `db.posts.insertMany([{ _id: 1, tags: ["db"] }, { _id: 2, tags: [] }]);`,
    stub: "function addTag(id, tag) {\n}\n",
    solution:
      'function addTag(id, tag) {\n  const after = db.posts.findOneAndUpdate({ _id: id }, { $addToSet: { tags: tag } }, { returnDocument: "after" });\n  return after ? after.tags : null;\n}\n',
    visible: [
      call("addTag", [1, "mongo"], ["db", "mongo"]),
      call("addTag", [1, "db"], ["db", "mongo"]),
    ],
    hidden: [call("addTag", [2, "x"], ["x"]), call("addTag", [9, "x"], null)],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at2",
    title: "A course average",
    statement: [
      p(
        "Write `averageMarks(course)`: the average marks of the students of that course who have marks, rounded to 1 decimal. A course with no marks gives `null`.",
      ),
    ],
    seed: CLASS,
    stub: "function averageMarks(course) {\n}\n",
    solution:
      'function averageMarks(course) {\n  const [row] = db.students\n    .aggregate([\n      { $match: { course, marks: { $ne: null } } },\n      { $group: { _id: null, avg: { $avg: "$marks" } } }\n    ])\n    .toArray();\n  return row ? Math.round(row.avg * 10) / 10 : null;\n}\n',
    visible: [call("averageMarks", ["CS"], 85.7), call("averageMarks", ["EC"], 79.3)],
    hidden: [call("averageMarks", ["ME"], 64), call("averageMarks", ["XX"], null)],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at3",
    title: "Hide a student",
    statement: [
      p(
        "Write `hide(name)`: mark a student that is not hidden yet with `hidden: true`, returning `true`, or `false` when there is nothing to hide. Write `visibleCount()`: how many students are not hidden. Nobody is deleted.",
      ),
    ],
    seed: CLASS,
    stub: "function hide(name) {\n}\n\nfunction visibleCount() {\n}\n",
    solution:
      "function hide(name) {\n  return db.students.updateOne({ name, hidden: { $ne: true } }, { $set: { hidden: true } }).modifiedCount === 1;\n}\n\nfunction visibleCount() {\n  return db.students.countDocuments({ hidden: { $ne: true } });\n}\n",
    visible: [
      call("visibleCount", [], 9),
      call("hide", ["Asha"], true),
      call("visibleCount", [], 8, "One student is hidden"),
    ],
    hidden: [
      call("hide", ["Asha"], false),
      call("hide", ["Nobody"], false),
      ask("Nobody was deleted", { c: "students", count: {} }, 9),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at4",
    title: "The next few events",
    statement: [
      p(
        "Write `after(id, size)`: the `_id`s of the next `size` events after `id`, in order. Do not use `skip`.",
      ),
    ],
    seed: EVENTS(20),
    stub: "function after(id, size) {\n}\n",
    solution:
      "function after(id, size) {\n  return db.events\n    .find({ _id: { $gt: id } })\n    .sort({ _id: 1 })\n    .limit(size)\n    .toArray()\n    .map((event) => event._id);\n}\n",
    visible: [call("after", [5, 3], [6, 7, 8]), call("after", [19, 5], [20])],
    hidden: [call("after", [0, 2], [1, 2]), call("after", [20, 3], [])],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at5",
    title: "The top of the class",
    statement: [
      p(
        "Write `topN(n)`: the names of the `n` students with the highest marks, best first, ties A to Z. Students without marks are left out.",
      ),
    ],
    seed: CLASS,
    stub: "function topN(n) {\n}\n",
    solution:
      "function topN(n) {\n  return db.students\n    .find({ marks: { $ne: null } })\n    .sort({ marks: -1, name: 1 })\n    .limit(n)\n    .toArray()\n    .map((student) => student.name);\n}\n",
    visible: [call("topN", [3], ["Arjun", "Asha", "Divya"])],
    hidden: [
      call("topN", [1], ["Arjun"]),
      call("topN", [20], ["Arjun", "Asha", "Divya", "Meena", "Ravi", "Sneha", "Karan", "Imran"]),
    ],
    hints: NONE,
    mistakes: [],
  },
  {
    key: "at6",
    title: "A club with unique names",
    statement: [
      p(
        "The `clubs` members must have unique names. Create the index, then write `join(name)`: it adds `{ name }` to `clubs` and returns `{ joined: true }`, or returns `{ joined: false }` when the name is taken. Catch the duplicate error; do not look the name up first.",
      ),
    ],
    seed: "",
    stub: "// 1. Create the unique index.\n\nfunction join(name) {\n}\n",
    solution:
      "db.clubs.createIndex({ name: 1 }, { unique: true });\n\nfunction join(name) {\n  try {\n    db.clubs.insertOne({ name });\n    return { joined: true };\n  } catch (error) {\n    return { joined: false };\n  }\n}\n",
    visible: [call("join", ["Asha"], { joined: true }), call("join", ["Asha"], { joined: false })],
    hidden: [
      call("join", ["Ravi"], { joined: true }),
      ask("Two members", { c: "clubs", count: {} }, 2),
      ask("The index is on name", { c: "clubs", indexes: true }, ["_id_", "name_1"]),
    ],
    hints: NONE,
    mistakes: [],
  },
];

const LEVEL: Record<string, Difficulty> = { e: "easy", m: "medium", h: "hard" };
const TEST_DIFFICULTY: Difficulty[] = ["easy", "easy", "medium", "medium", "medium", "hard"];

function placeOf(key: string): { id: string; moduleId: string; difficulty: Difficulty } {
  const test = /^(it|at)(\d)$/.exec(key);
  if (test) {
    return {
      id: `mongo-${test[1]}-${test[2]}`,
      moduleId: "mongo-test",
      difficulty: TEST_DIFFICULTY[Number(test[2]) - 1] ?? "medium",
    };
  }
  const step = /^(\d)([emh])$/.exec(key);
  if (!step) throw new Error(`Unknown task key ${key}`);
  const level = LEVEL[step[2] ?? "e"] ?? "easy";
  return { id: `mongo-${step[1]}-${level}`, moduleId: `mongo-${step[1]}`, difficulty: level };
}

const files = (code: string) => ({ "script.js": code });
const build = (seed: string, rest: string) => `${seed ? `${NOTE}${seed}\n\n` : ""}${rest}`;

/** MongoDB Intermediate and Advanced: the tasks and test questions the student sees. */
export const mongoMoreTasks: Task[] = SPECS.map((spec) => {
  const place = placeOf(spec.key);
  return {
    id: place.id,
    moduleId: place.moduleId,
    difficulty: place.difficulty,
    title: spec.title,
    language: "mongo",
    statement: spec.statement,
    examples: [],
    starter: files(build(spec.seed, spec.stub)),
    visibleChecks: spec.visible,
    hints: spec.hints,
    flowchartRequired: false,
  } satisfies Task;
});

/** Server only: the hidden checks, reference answers and common mistakes. */
export const mongoMorePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  SPECS.map((spec) => [
    placeOf(spec.key).id,
    {
      hiddenChecks: spec.hidden,
      solution: files(build(spec.seed, spec.solution)),
      commonMistakes: spec.mistakes,
    } satisfies TaskPrivate,
  ]),
);
