import type { Block, Lesson } from "@witness/shared";
import { check, js, list, p, tip, warn } from "../helpers.js";

type Quiz = [question: string, options: string[], answer: number, why: string];

/** One lesson: the teaching blocks, a snippet to run, and two questions. */
function lesson(
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  tryit: { code: string; prompt: string },
  quiz: [Quiz, Quiz],
): Lesson {
  return {
    id,
    title,
    minutes,
    blocks: [
      ...blocks,
      { type: "tryit", language: "mongo", code: tryit.code, prompt: tryit.prompt },
      ...quiz.map(([question, options, answer, why], at) =>
        check(`${id}-${at === 0 ? "a" : "b"}`, question, options, answer, why),
      ),
    ],
  };
}

/** MongoDB, Intermediate and Advanced: modules 4 to 9. */
export const mongoMoreLessons: Lesson[] = [
  /* ------------------------------------------------------------ 4: relationships */
  lesson(
    "mongo-4-1",
    "Embedding or referencing",
    12,
    [
      p(
        "Data is rarely alone: a customer has orders, a post has comments. MongoDB gives you two ways to keep them together, and choosing between them is the main design decision.",
      ),
      p("**Embed**: put the related data inside the document."),
      js(
        '{\n  _id: 1,\n  title: "Hello",\n  comments: [\n    { author: "Asha", text: "Nice" },\n    { author: "Ravi", text: "+1" }\n  ]\n}',
        "Comments live inside their post",
      ),
      p("**Reference**: keep it in another collection, and store the other document's `_id`."),
      js(
        '{ _id: 1, customerId: 7, amount: 500 }   // in orders\n{ _id: 7, name: "Anil" }                  // in customers',
        "An order points at its customer",
      ),
      list([
        "Embed when the data is **read together** and belongs to one parent: an address, a few comments.",
        "Reference when the data is **used on its own**, is shared by many parents, or grows without limit: customers, orders, products.",
        "A document may be at most **16 MB**. A list that can grow for ever (every click ever made) must not be embedded.",
      ]),
      tip(
        "Ask: what do I read most often, and does it make sense without the parent? Design for the questions your application asks.",
      ),
    ],
    {
      code: 'db.posts.insertOne({\n  title: "Hello",\n  comments: [{ author: "Asha", text: "Nice" }]\n});\n\ndb.posts.updateOne({ title: "Hello" }, { $push: { comments: { author: "Ravi", text: "+1" } } });\n\nconsole.log(db.posts.find().toArray());',
      prompt: "Add a third comment, and read the post back.",
    },
    [
      [
        "When should data be embedded in its parent?",
        [
          "When it is shared by many parents",
          "When it is read together with the parent and cannot grow without limit",
          "When it is larger than 16 MB",
          "Never: always use references",
        ],
        1,
        "Embedding saves a second lookup when the data always travels with the parent. Unbounded or shared data belongs in its own collection.",
      ],
      [
        "A product is in thousands of orders. How should an order refer to it?",
        [
          "Copy the whole product into every order, always",
          "Store the product's _id (and maybe the price at the time) in the order",
          "Store it only in a log file",
          "Embed the orders in the product",
        ],
        1,
        "A reference avoids copying the product everywhere. Keep the price paid in the order, because prices change.",
      ],
    ],
  ),
  lesson(
    "mongo-4-2",
    "$lookup: joining collections",
    14,
    [
      p(
        "When data is split over collections, an **aggregation pipeline** can join it back. A pipeline is a list of **stages**; each takes the documents from the one before and passes new ones on.",
      ),
      js(
        'db.customers.aggregate([\n  { $match: { city: "Mumbai" } },\n  { $lookup: {\n      from: "orders",\n      localField: "_id",\n      foreignField: "customerId",\n      as: "mine"\n  } },\n  { $project: { _id: 0, name: 1, orders: { $size: "$mine" }, total: { $sum: "$mine.amount" } } }\n]).toArray();',
        "Each customer with a count and a total of their orders",
      ),
      list([
        "`$match` keeps documents that pass a test. Put it **first** so later stages have less to do.",
        "`$lookup` adds a list `mine` of every document in `orders` whose `customerId` equals this customer's `_id`.",
        "A customer with no orders gets an **empty list**, not a missing document: it behaves like a left join.",
        '`$project` picks and computes fields. `$size` counts a list; `$sum: "$mine.amount"` adds the `amount` of every item in it.',
        "`$unwind` turns a list into one document per item, when you want each order on its own row.",
      ]),
      warn(
        "`$lookup` reads another collection for every document. It is handy, but if you use it on every request, your data may be better embedded.",
      ),
    ],
    {
      code: 'db.customers.insertMany([{ _id: 1, name: "Anil" }, { _id: 2, name: "Dia" }]);\ndb.orders.insertMany([{ customerId: 1, amount: 500 }, { customerId: 1, amount: 300 }]);\n\nconsole.log(db.customers.aggregate([\n  { $lookup: { from: "orders", localField: "_id", foreignField: "customerId", as: "mine" } },\n  { $project: { _id: 0, name: 1, orders: { $size: "$mine" } } }\n]).toArray());',
      prompt: 'Add `total: { $sum: "$mine.amount" }` to the $project. What does Dia get?',
    },
    [
      [
        "A customer has no orders. What does `$lookup` put in the `as` field?",
        ["null", "An empty list", "An error", "The customer is dropped"],
        1,
        "`$lookup` always gives a list, empty when nothing matches, so the customer stays in the results.",
      ],
      [
        "Why put `$match` before `$lookup`?",
        [
          "It is required",
          "So fewer documents go through the expensive join",
          "To sort the results",
          "So `$lookup` can use an index",
        ],
        1,
        "Filtering first means later stages work on fewer documents.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 5: indexes */
  lesson(
    "mongo-5-1",
    "What an index does",
    10,
    [
      p(
        'Without an index MongoDB answers `find({ city: "Pune" })` by reading **every document**, a *collection scan*. An **index** is a sorted list of one or more fields with pointers to the documents, so MongoDB can jump to the matches.',
      ),
      js(
        "db.students.createIndex({ city: 1 });   // 1 = ascending, -1 = descending\n\ndb.students.getIndexes();",
        "Make an index, then list the indexes",
      ),
      list([
        "Every collection already has an index on `_id`.",
        "An index makes reads faster and every insert and update a little slower, because the index must be kept up to date. Add one for each search you really run.",
        "An index never changes the **answer**, only the speed.",
        "`dropIndex(name)` removes one. The default name joins the fields: `city_1`.",
      ]),
      p(
        'In real MongoDB, `explain("executionStats")` shows whether a query used an index (`IXSCAN`) or scanned everything (`COLLSCAN`), and how many documents it examined. The course database has no query planner, so here you check your indexes with `getIndexes()`.',
      ),
      tip(
        "Look at the queries your application sends most. The fields they filter and sort by are the candidates.",
      ),
    ],
    {
      code: 'db.students.insertMany([\n  { name: "Asha", city: "Pune" },\n  { name: "Ravi", city: "Chennai" }\n]);\ndb.students.createIndex({ city: 1 });\n\nconsole.log(db.students.getIndexes());',
      prompt: "Create a second index on `name`, and list the indexes again.",
    },
    [
      [
        "What is the cost of an index?",
        [
          "Queries return different answers",
          "Writes get a little slower and the index takes space",
          "You can no longer sort",
          "Documents must all look the same",
        ],
        1,
        "Each insert and update must also update every index. That is why you index what you search, not everything.",
      ],
      [
        "Which index does every collection already have?",
        ["On name", "On _id", "On every field", "None"],
        1,
        "`_id` is always indexed and unique.",
      ],
    ],
  ),
  lesson(
    "mongo-5-2",
    "Unique and compound indexes",
    14,
    [
      p(
        "An index can also **enforce a rule**. A **unique** index refuses a second document with the same value.",
      ),
      js(
        'db.users.createIndex({ email: 1 }, { unique: true });\n\ndb.users.insertOne({ email: "asha@x.in" });\ndb.users.insertOne({ email: "asha@x.in" });   // error: E11000 duplicate key',
        "No two users share an email",
      ),
      p(
        "A **compound** index covers several fields, in an order you choose. It helps queries that use its fields **from the left**.",
      ),
      js(
        'db.students.createIndex({ course: 1, marks: -1 }, { name: "course_marks" });\n\n// served by the index: filter on course, sort by marks\ndb.students.find({ course: "CS" }).sort({ marks: -1 });',
        "One index for a filter and a sort",
      ),
      list([
        "Put the fields you test with **equality** first, then the field you sort by or test with a range.",
        "An index on `{ course: 1, marks: -1 }` helps a query on `course`, or on `course` and `marks`. It does not help a query on `marks` alone.",
        "A unique **compound** index makes the *pair* unique: `{ course: 1, rollNo: 1 }` allows roll number 1 in every course, but only once in each.",
        "You can catch the duplicate error in your code with `try { ... } catch (error) { ... }` and tell the user the name is taken.",
      ]),
      warn(
        "You cannot add a unique index to a collection that already holds duplicates. MongoDB refuses; clean the data first.",
      ),
    ],
    {
      code: 'db.users.createIndex({ email: 1 }, { unique: true });\ndb.users.insertOne({ email: "asha@x.in" });\n\ntry {\n  db.users.insertOne({ email: "asha@x.in" });\n} catch (error) {\n  console.log("Refused:", error.message);\n}',
      prompt: "Insert a different email. Is it accepted?",
    },
    [
      [
        "A unique index is on `{ course: 1, rollNo: 1 }`. Which pair is refused?",
        ["CS 1 then EC 1", "CS 1 then CS 2", "CS 1 then CS 1", "EC 5 then CS 5"],
        2,
        "The pair must be unique, so the same course and roll number twice is refused.",
      ],
      [
        "An index is on `{ course: 1, marks: -1 }`. Which query can it NOT help?",
        [
          'find({ course: "CS" })',
          'find({ course: "CS" }).sort({ marks: -1 })',
          "find({ marks: { $gt: 80 } })",
          'find({ course: "CS", marks: { $gt: 80 } })',
        ],
        2,
        "A compound index helps from its first field on. A query on `marks` alone does not use `course`, so it cannot use the index well.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 6: atomic changes */
  lesson(
    "mongo-6-1",
    "Atomic updates",
    12,
    [
      p(
        'Two people buy the last pen at the same moment. If your code reads the stock, checks it, then writes it back, **both** can read "1" and both buy it. The fix is to make the check and the change **one step** inside the database.',
      ),
      js(
        'const after = db.products.findOneAndUpdate(\n  { sku: "PEN", stock: { $gte: 3 } },   // only matches when there is enough\n  { $inc: { stock: -3 } },               // and takes it away in the same step\n  { returnDocument: "after" }\n);\n\nconsole.log(after ? "bought, left " + after.stock : "not enough");',
        "Check and change together",
      ),
      list([
        "**A single-document write is atomic**: it fully happens or does not happen, and nobody sees it half done.",
        '`$inc` adds inside the database, so it cannot lose a count the way "read, add in JavaScript, write" can.',
        "Put the rule in the **filter**. If it does not match, nothing is changed and you get `null` (or `modifiedCount: 0`).",
        '`returnDocument: "after"` gives you the document as it is after the change. The default gives it as it was before.',
      ]),
      tip(
        "That is why MongoDB designs often keep what must change together **in one document**: one write, one guarantee.",
      ),
    ],
    {
      code: 'db.products.insertOne({ sku: "PEN", stock: 5 });\n\nfunction buy(qty) {\n  return db.products.findOneAndUpdate(\n    { sku: "PEN", stock: { $gte: qty } },\n    { $inc: { stock: -qty } },\n    { returnDocument: "after" }\n  );\n}\n\nconsole.log(buy(3));\nconsole.log(buy(3));',
      prompt: "The second purchase should fail. What does it return?",
    },
    [
      [
        'Why is "read the stock, check it in JavaScript, then update" unsafe?',
        [
          "JavaScript is slow",
          "Two requests can read the same stock and both succeed",
          "updateOne cannot be used twice",
          "It uses too much memory",
        ],
        1,
        "Between your read and your write another request may have changed the stock. Put the check inside the update.",
      ],
      [
        'What does `returnDocument: "after"` do?',
        [
          "Waits until the update is saved to disk",
          "Returns the document as it is after the update",
          "Returns the number of changed documents",
          "Updates the document twice",
        ],
        1,
        "Without it you get the document as it was before the change.",
      ],
    ],
  ),
  lesson(
    "mongo-6-2",
    "Counters, versions and transactions",
    14,
    [
      p("Two common patterns follow from atomic updates."),
      p("**A counter.** Add and read in one step, so every caller gets a different number:"),
      js(
        'const ticket = db.counters.findOneAndUpdate(\n  { _id: "ticket" },\n  { $inc: { seq: 1 } },\n  { returnDocument: "after" }\n).seq;',
        "Tickets 1, 2, 3, … with no repeats",
      ),
      p(
        "**A version number** (optimistic concurrency). Each document has a `version`. You save only if the version is still the one you read, and you raise it:",
      ),
      js(
        'const result = db.notes.updateOne(\n  { _id: 1, version: 3 },                       // still the version I read?\n  { $set: { name: "New" }, $inc: { version: 1 } }\n);\nresult.modifiedCount === 1;   // true: saved. false: someone else saved first',
        "Do not overwrite a newer edit",
      ),
      p(
        "When a change must touch **several documents** (take money from one account and add it to another) a single update is not enough. MongoDB also has **multi-document transactions**. They need a replica set, so the course database cannot run them, but this is what the code looks like in a real app:",
      ),
      js(
        "const session = client.startSession();\nawait session.withTransaction(async () => {\n  await accounts.updateOne({ _id: 1 }, { $inc: { balance: -300 } }, { session });\n  await accounts.updateOne({ _id: 2 }, { $inc: { balance: 300 } }, { session });\n});",
        "Not run here: needs a replica set",
      ),
      warn(
        "Transactions are slower and hold locks. Prefer a design where the data that changes together is in one document, and keep real transactions short.",
      ),
    ],
    {
      code: 'db.notes.insertOne({ _id: 1, name: "Draft", version: 1 });\n\nfunction save(name, version) {\n  const r = db.notes.updateOne({ _id: 1, version }, { $set: { name }, $inc: { version: 1 } });\n  return r.modifiedCount === 1;\n}\n\nconsole.log(save("Plan", 1));\nconsole.log(save("Plan B", 1));\nconsole.log(db.notes.findOne());',
      prompt: "Why does the second save fail? Try it with version 2.",
    },
    [
      [
        "A save uses `{ _id: 1, version: 3 }` as its filter, but the version is now 4. What happens?",
        [
          "It overwrites the note anyway",
          "It matches nothing, so nothing is saved and the caller can reload and retry",
          "It deletes the note",
          "It raises the version to 5",
        ],
        1,
        "The stale filter matches no document, which tells you someone else saved first.",
      ],
      [
        "When do you need a multi-document transaction?",
        [
          "For every update",
          "When one change must touch several documents and succeed or fail as a whole",
          "Only when reading",
          "Never; MongoDB has no transactions",
        ],
        1,
        "A single-document write is already atomic. Transactions are for changes that span documents.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 7: schema design */
  lesson(
    "mongo-7-1",
    "Design for the questions you ask",
    12,
    [
      p(
        "In a relational database you design the tables first and ask any question later. In MongoDB you start from the **questions** your application asks and shape the documents to answer them in one read.",
      ),
      js(
        '{\n  _id: 1,\n  name: "Asha",\n  address: { street: "12 Park Rd", city: "Pune" },\n  phones: ["98200 00000"]\n}',
        "A member: one read gives everything the profile page needs",
      ),
      list([
        "Write down the screens and queries first: *show a member with their address*, *list a post with its comments*.",
        "Documents that are read together should be stored together.",
        'Search by embedded fields with dot notation: `find({ "address.city": "Pune" })`.',
        "Names matter: pick one style (`camelCase`) and keep it. A collection may mix shapes, but it should not mix meanings.",
      ]),
      p(
        "Because a collection does not force a shape, **your code** must. Validate what you insert, or use a schema validator in real MongoDB so a document with a text `marks` cannot be saved.",
      ),
      tip(
        "A quick test of a design: write the five most common queries. If each is one `find` or one short pipeline, the design fits.",
      ),
    ],
    {
      code: 'db.members.insertMany([\n  { name: "Asha", address: { street: "12 Park Rd", city: "Pune" } },\n  { name: "Ravi", address: { street: "3 Mall Rd", city: "Chennai" } }\n]);\n\nconsole.log(db.members.find({ "address.city": "Pune" }).toArray());',
      prompt: "Find the members in Chennai instead.",
    },
    [
      [
        "How do you search by a field inside an embedded document?",
        [
          'find({ address: { city: "Pune" } })',
          'find({ "address.city": "Pune" })',
          'find({ address.city: "Pune" })',
          'find({ city: "Pune" })',
        ],
        1,
        'Dot notation in quotes reaches inside the embedded document: `"address.city"`.',
      ],
      [
        "What should you write down first when designing a MongoDB schema?",
        [
          "The indexes",
          "The queries and screens the application needs",
          "The collection names only",
          "The server size",
        ],
        1,
        "Shape documents to answer your real questions with as few reads as possible.",
      ],
    ],
  ),
  lesson(
    "mongo-7-2",
    "Patterns: counters, subsets and buckets",
    14,
    [
      p("A few patterns solve problems that come up again and again."),
      p(
        "**Computed counters.** A product page shows an average rating. Counting a million reviews on every view is wasteful. Keep `ratingCount` and `ratingSum` in the product and raise them with `$inc` when a review arrives:",
      ),
      js(
        'db.reviews.insertOne({ sku: "PEN", stars: 4, text: "fine" });\ndb.products.updateOne({ sku: "PEN" }, { $inc: { ratingCount: 1, ratingSum: 4 } });',
        "The review is stored once; the totals stay cheap to read",
      ),
      p(
        "**Subset.** Keep only the data a page needs *with* the parent (the latest 3 comments) and the rest in another collection. The big document stays small.",
      ),
      p(
        "**Bucket.** For a stream (sensor readings, clicks) store many events in one document per hour or per day instead of one document each. That means fewer documents and smaller indexes.",
      ),
      list([
        "Duplicating a little data (a counter, a name you show often) is normal in MongoDB. The price is that **you** keep copies in step, ideally in the same update.",
        "Store the **price at the time** in an order line. If the product's price changes later, old orders must not.",
        "Do not duplicate data that changes often and must always be right.",
      ]),
      warn(
        "Every copy is something that can disagree with the original. Copy only what you read far more often than you change.",
      ),
    ],
    {
      code: 'db.products.insertOne({ sku: "PEN", ratingCount: 0, ratingSum: 0 });\n\nfunction addReview(sku, stars) {\n  db.reviews.insertOne({ sku, stars });\n  const p = db.products.findOneAndUpdate(\n    { sku },\n    { $inc: { ratingCount: 1, ratingSum: stars } },\n    { returnDocument: "after" }\n  );\n  return Math.round((p.ratingSum / p.ratingCount) * 10) / 10;\n}\n\nconsole.log(addReview("PEN", 5));\nconsole.log(addReview("PEN", 4));',
      prompt: "Add a 2-star review. What is the average now?",
    },
    [
      [
        "Why store `ratingCount` and `ratingSum` in the product?",
        [
          "MongoDB cannot count",
          "So the average is cheap to read without scanning every review",
          "To avoid storing the reviews",
          "Because reviews cannot be indexed",
        ],
        1,
        "A precomputed total makes the common read fast, at the cost of updating it with each new review.",
      ],
      [
        "Why keep the price paid inside each order line?",
        [
          "To make the order bigger",
          "So changing a product's price later does not change old orders",
          "Because products have no price",
          "MongoDB requires it",
        ],
        1,
        "An order records what happened at the time. It must not change when the catalogue does.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 8: backups and safety */
  lesson(
    "mongo-8-1",
    "Projections, soft deletes and least privilege",
    12,
    [
      p(
        "Keep secrets out of results with a **projection**: the second argument of `find` and `findOne` says which fields to return.",
      ),
      js(
        'db.users.findOne({ name: "asha" }, { _id: 0, password: 0 });',
        "Everything except the _id and the password",
      ),
      list([
        "`{ password: 0 }` leaves a field out. `{ name: 1, email: 1 }` returns only those (and `_id`, unless you say `_id: 0`).",
        "Do this in the database. Reading the secret and deleting it in your code means it already left.",
      ]),
      p(
        "A delete cannot be undone, and a mistake may go unnoticed for days. A **soft delete** marks the document as removed and hides it from reads:",
      ),
      js(
        'db.students.updateOne({ name: "Karan", removed: { $ne: true } }, { $set: { removed: true } });\n\ndb.students.find({ removed: { $ne: true } });   // the live ones',
        "Remove without deleting",
      ),
      list([
        "`{ removed: { $ne: true } }` matches documents where `removed` is **missing or false**, so old documents need no change. `{ removed: false }` would skip them.",
        'Restoring is `$unset: { removed: "" }`.',
        "A laws-of-privacy delete request may need a real delete. Plan a job that removes old marked documents for good.",
      ]),
      tip(
        "Also give each application the **least privilege** it needs: a reporting tool gets a read-only user, never the admin one.",
      ),
    ],
    {
      code: 'db.users.insertOne({ name: "asha", email: "asha@x.in", password: "s3cret" });\n\nconsole.log(db.users.findOne({ name: "asha" }, { _id: 0, password: 0 }));',
      prompt: "Change the projection to return only the name and email.",
    },
    [
      [
        "What does `findOne(filter, { password: 0 })` do?",
        [
          "Deletes the password",
          "Returns the document without its password field",
          "Returns only the password",
          "Changes the password to 0",
        ],
        1,
        "A projection of 0 leaves that field out of the result. Nothing is changed in the database.",
      ],
      [
        "Why is `{ removed: { $ne: true } }` safer than `{ removed: false }`?",
        [
          "It is faster",
          "It also matches documents that never had the field",
          "It deletes documents",
          "It sorts the results",
        ],
        1,
        "Documents saved before you added `removed` have no such field, and `$ne: true` still matches them.",
      ],
    ],
  ),
  lesson(
    "mongo-8-2",
    "Audit trails and backups",
    14,
    [
      p(
        "When a number changes, you may need to know **who changed it, when, and what it was**. An **audit trail** is a separate collection of those facts, written together with the change:",
      ),
      js(
        'const student = db.students.findOne({ name: "Ravi" });\nif (student && student.marks !== 80) {\n  db.students.updateOne({ _id: student._id }, { $set: { marks: 80 } });\n  db.audit.insertOne({ name: "Ravi", from: student.marks, to: 80 });\n}',
        "Record the old and new values; skip changes that change nothing",
      ),
      list([
        "Only record changes that really happened, otherwise the log fills with noise.",
        "Never edit or delete audit records. Give the application permission only to add them.",
        "Add a time (`new Date()`) and a user id once your app knows who is signed in.",
      ]),
      p(
        "**Backups** protect against what rules cannot: a bad deploy, an accidental `drop`, a failed disk.",
      ),
      list([
        "`mongodump --db shop --out backup/` writes the data to files. `mongorestore backup/` puts it back.",
        "On Atlas and most hosts, **continuous backups** let you return to any moment in the last days.",
        "A replica set keeps copies on several servers, which protects against a failed machine, **not** against a bad delete (that is copied too).",
        "A backup you have never restored is a hope. Test the restore on a spare database.",
        "Keep backups away from the server they protect, and keep several generations.",
      ]),
      warn(
        "Never put the database password in your code or your repository. Use an environment variable or a secrets manager, and rotate the password if it ever leaks.",
      ),
    ],
    {
      code: 'db.students.insertOne({ name: "Ravi", marks: 78 });\n\nfunction changeMarks(name, marks) {\n  const student = db.students.findOne({ name });\n  if (!student || student.marks === marks) return false;\n  db.students.updateOne({ _id: student._id }, { $set: { marks } });\n  db.audit.insertOne({ name, from: student.marks, to: marks });\n  return true;\n}\n\nconsole.log(changeMarks("Ravi", 80));\nconsole.log(changeMarks("Ravi", 80));\nconsole.log(db.audit.find().toArray());',
      prompt: "How many audit records are there? Why not two?",
    },
    [
      [
        "Does a replica set replace backups?",
        [
          "Yes, it has everything backups do",
          "No: a bad delete is copied to every member, so you still need backups",
          "Yes, if it has three members",
          "No, because replicas are read-only",
        ],
        1,
        "Replication copies mistakes too. A backup lets you go back in time.",
      ],
      [
        "Why record `from` and `to` in an audit entry?",
        [
          "To make the entry larger",
          "So you can see what the value was and what it became",
          "MongoDB needs two fields",
          "To sort faster",
        ],
        1,
        "Without the old value you can see that something changed, but not what to restore.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 9: scaling */
  lesson(
    "mongo-9-1",
    "The aggregation pipeline",
    14,
    [
      p("A pipeline sends documents through **stages**. The ones you will use most:"),
      list([
        "`$match`: keep documents that pass a test. Early, so later stages have less to do.",
        "`$group`: collect documents by a key and compute totals. `$sum`, `$avg`, `$min`, `$max`, `$first`.",
        "`$sort`, `$limit`, `$skip`: order and cut.",
        "`$project`: choose and compute fields. `$unwind`: one document per list item.",
        "`$lookup`: join another collection.",
      ]),
      js(
        'db.students.aggregate([\n  { $match: { marks: { $ne: null } } },\n  { $group: { _id: "$course", n: { $sum: 1 }, avg: { $avg: "$marks" } } },\n  { $project: { _id: 0, course: "$_id", n: 1, average: { $round: ["$avg", 1] } } },\n  { $sort: { course: 1 } }\n]).toArray();',
        "Average marks for each course",
      ),
      p(
        '`$group` makes one output document for every distinct `_id`. A string that starts with `$` means "the value of that field". To take **the first document of each group** (the best, the latest) **sort first**, then group with `$first`:',
      ),
      js(
        '[\n  { $sort: { marks: -1, name: 1 } },\n  { $group: { _id: "$course", name: { $first: "$name" }, marks: { $first: "$marks" } } }\n]',
        "The best student of each course",
      ),
      tip(
        "Build a pipeline one stage at a time. Run it with the first stage, look, add the next. A wrong stage is easy to spot that way.",
      ),
    ],
    {
      code: 'db.students.insertMany([\n  { name: "Asha", course: "CS", marks: 91 },\n  { name: "Ravi", course: "CS", marks: 78 },\n  { name: "Meena", course: "EC", marks: 85 },\n  { name: "Pooja", course: "CS", marks: null }\n]);\n\nconsole.log(db.students.aggregate([\n  { $match: { marks: { $ne: null } } },\n  { $group: { _id: "$course", avg: { $avg: "$marks" } } },\n  { $sort: { _id: 1 } }\n]).toArray());',
      prompt: 'Add `max: { $max: "$marks" }` to the $group.',
    },
    [
      [
        "To get the best student of each course with `$first`, what must come before `$group`?",
        ["A $limit", "A $sort that puts the best student first", "An $unwind", "Nothing"],
        1,
        "`$first` takes the first document that reaches the group. Sorting first makes that the best one.",
      ],
      [
        'In `{ $group: { _id: "$course" } }`, what does `"$course"` mean?',
        [
          "The text $course",
          "The value of the course field of each document",
          "A new collection",
          "An error",
        ],
        1,
        "A string starting with `$` is a reference to a field.",
      ],
    ],
  ),
  lesson(
    "mongo-9-2",
    "Pagination and growing up",
    14,
    [
      p(
        "`skip(100000).limit(20)` still **reads and discards** 100,000 documents. It is fine for page 3 and painful for page 5,000. Page by **range** instead: remember the last `_id` you showed and ask for the ones after it.",
      ),
      js(
        "db.events.find({ _id: { $gt: lastSeenId } }).sort({ _id: 1 }).limit(20);",
        "Jump straight to the next page using the index on _id",
      ),
      p(
        "Ask for **one more** than the page size. If it arrives, there is a next page, and you give the page's last `_id` as the cursor for it:",
      ),
      js(
        "const rows = db.events.find({ _id: { $gt: after } }).sort({ _id: 1 }).limit(size + 1).toArray();\nconst hasMore = rows.length > size;",
        "The extra document tells you whether there is more",
      ),
      p("As data grows, the usual steps are, in order:"),
      list([
        "**Indexes** for the queries you run, and `explain` to check them.",
        "**Smaller documents** and only the fields you need (projections).",
        "A **replica set** for safety, with secondary servers to read reports from.",
        "**Caching** answers that are asked often and change rarely.",
        "**Sharding** (splitting a collection over several servers by a key) only when one server cannot hold or serve the data. Choosing the shard key is hard to undo.",
      ]),
      warn(
        'Never put user input straight into a query object. If `req.body.name` can be `{ "$ne": null }`, a login check becomes "any user". Check that inputs are the type you expect.',
      ),
    ],
    {
      code: "for (let i = 1; i <= 12; i += 1) db.events.insertOne({ _id: i });\n\nfunction page(after, size) {\n  const rows = db.events.find({ _id: { $gt: after } }).sort({ _id: 1 }).limit(size + 1).toArray();\n  const ids = rows.slice(0, size).map((r) => r._id);\n  return { ids, next: rows.length > size ? ids[ids.length - 1] : null };\n}\n\nconsole.log(page(0, 5));\nconsole.log(page(10, 5));",
      prompt: "Follow `next` from the first page to get the second.",
    },
    [
      [
        "Why is a range on `_id` better than a large `skip`?",
        [
          "It returns more documents",
          "It uses the index to jump to the place instead of reading and discarding earlier documents",
          "It needs no sort",
          "It works without an index",
        ],
        1,
        "`skip` makes MongoDB walk past every skipped document. A range starts at the right place.",
      ],
      [
        "When should you consider sharding?",
        [
          "As soon as you create a collection",
          "Only when one server cannot hold or serve the data, after indexes and replicas",
          "Never; it is not supported",
          "When you have more than ten documents",
        ],
        1,
        "Sharding adds a lot of complexity. Exhaust the simpler steps first.",
      ],
    ],
  ),
];
