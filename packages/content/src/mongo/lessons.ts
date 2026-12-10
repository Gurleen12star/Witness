import type { Lesson } from "@witness/shared";
import { check, h, js, list, p, tip, warn } from "../helpers.js";

/** MongoDB, Foundation: storing, reading and changing documents. */
export const mongoLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 1: storing data */
  {
    id: "mongo-1-1",
    title: "Documents and collections",
    minutes: 10,
    blocks: [
      p(
        "A relational database keeps data in tables with fixed columns. **MongoDB** keeps it in **documents**: each one is a small JSON-like object that holds everything about one thing. Documents live in **collections**, the way rows live in tables.",
      ),
      js(
        '{\n  name: "Asha",\n  city: "Pune",\n  marks: 91,\n  skills: ["js", "css"]\n}',
        "One document: a student",
      ),
      p(
        "Notice what a table could not do: `skills` holds a whole list, and the next student's document can have different fields. A collection does not force every document to look the same.",
      ),
      p(
        "In this course `db` is a ready-made MongoDB in your editor, and `db.students` is the collection called `students`. It appears the first time you use it. You add documents with `insertOne` and read them back with `find`:",
      ),
      js(
        'db.students.insertOne({ name: "Asha", city: "Pune", marks: 91 });\ndb.students.insertOne({ name: "Ravi", city: "Chennai", marks: 78 });\n\nconsole.log(db.students.find().toArray());',
        "Add two students, then read them all back",
      ),
      list([
        "`db` is the database. `db.students` is one collection in it.",
        "`insertOne(document)` adds one document. `insertMany([a, b, c])` adds several at once.",
        "`find()` gives you a **cursor**. Call `.toArray()` on it to get a normal JavaScript array.",
      ]),
      tip(
        "MongoDB makes a collection for you the first time you put something in it. There is no `create table` step.",
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.pets.insertOne({ name: "Moti", age: 3 });\ndb.pets.insertOne({ name: "Chintu", age: 5 });\n\nconsole.log(db.pets.find().toArray());\n',
        prompt:
          "Add a third pet with a name and an age, then run it again. Does the new document appear?",
      },
      check(
        "mongo-1-1-a",
        "In MongoDB, what is a collection?",
        [
          "A single document",
          "A group of documents, like a table of rows",
          "A kind of index",
          "A copy of the database",
        ],
        1,
        "Documents live in collections, the way rows live in tables. The documents in one collection may have different fields.",
      ),
      check(
        "mongo-1-1-b",
        "Which line adds a document to the `students` collection?",
        [
          'db.students.add({ name: "Asha" })',
          'db.students.insertOne({ name: "Asha" })',
          'db.insert(students, { name: "Asha" })',
          'students.insertOne("Asha")',
        ],
        1,
        "`insertOne` is a method of the collection: `db.students.insertOne(...)`.",
      ),
    ],
  },
  {
    id: "mongo-1-2",
    title: "Types, _id and inserting many",
    minutes: 12,
    blocks: [
      p("A document's values have types, and MongoDB remembers them. The ones you will use most:"),
      list([
        'Text: `"Asha"`. Numbers: `91` and `72.5`. Booleans: `true` and `false`.',
        'Arrays: `["js", "css"]`. A list inside one field.',
        '**Embedded documents**: an object inside a document, such as `address: { city: "Pune", pin: "411001" }`.',
        '`null`, and dates such as `new Date("2025-06-01")`.',
      ]),
      js(
        'db.books.insertOne({\n  title: "Wings of Fire",\n  year: 1999,\n  tags: ["biography", "india"],\n  author: { name: "A. P. J. Abdul Kalam", born: 1931 }\n});',
        "Arrays and embedded documents keep related facts in one place",
      ),
      p(
        "Every document has an `_id` that identifies it. If you do not give one, MongoDB makes a unique `ObjectId` for you. The result of an insert tells you what it made:",
      ),
      js(
        'const result = db.books.insertOne({ title: "The White Tiger", year: 2008 });\nconsole.log(result.acknowledged);\nconsole.log(typeof result.insertedId);',
        "insertOne returns the new _id",
      ),
      p("`insertMany` takes an array and adds every document in it:"),
      js(
        'db.books.insertMany([\n  { title: "Train to Pakistan", year: 1956 },\n  { title: "Malgudi Days", year: 1943 }\n]);',
      ),
      h("Rules you can add"),
      p(
        'A collection accepts any document, which is flexible and risky: two students may share an email, and nothing stops `marks: "ninety"`. A **unique index** is a rule that no two documents may have the same value in a field:',
      ),
      js(
        'db.users.createIndex({ email: 1 }, { unique: true });\ndb.users.insertOne({ email: "asha@college.in" });\ndb.users.insertOne({ email: "asha@college.in" }); // refused',
        "The second insert fails with a duplicate key error",
      ),
      warn(
        'MongoDB checks types only where you ask it to. If you store `marks: "91"` (text) in one document and `marks: 91` in another, a later query for numbers over 80 will skip the text one. Decide the type of each field and keep to it.',
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.users.createIndex({ email: 1 }, { unique: true });\ndb.users.insertOne({ email: "asha@college.in", name: "Asha" });\n\ntry {\n  db.users.insertOne({ email: "asha@college.in", name: "Another Asha" });\n} catch (error) {\n  console.log(error.message);\n}\n\nconsole.log(db.users.countDocuments());\n',
        prompt:
          "Read the error message. Which index refused the insert? Then change the second email to a new one and run it again.",
      },
      check(
        "mongo-1-2-a",
        "You do not give a document an `_id`. What happens?",
        [
          "The insert fails",
          "MongoDB makes a unique ObjectId for it",
          "The `_id` is set to 0",
          "The document is saved with no `_id`",
        ],
        1,
        "Every document has an `_id`. When you leave it out, MongoDB makes a unique ObjectId.",
      ),
      check(
        "mongo-1-2-b",
        "How do you stop two users from registering the same email?",
        [
          "Write the email in capital letters",
          "Create a unique index on `email`",
          "Use `insertMany` instead of `insertOne`",
          "Nothing: MongoDB always prevents it",
        ],
        1,
        "`createIndex({ email: 1 }, { unique: true })` makes MongoDB refuse a second document with the same email.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 2: reading data */
  {
    id: "mongo-2-1",
    title: "find and filters",
    minutes: 12,
    blocks: [
      p(
        "`find` takes a **filter**: an object that says which documents you want. A field with a value means *equals*:",
      ),
      js(
        'db.students.find({ city: "Pune" }).toArray();\n// every student whose city is Pune',
        "Equal to",
      ),
      p("Use `findOne` when you want a single document (or `null` if there is none):"),
      js('db.students.findOne({ name: "Asha" });'),
      p(
        "For anything other than *equals*, a field gets an object of **operators**. They start with `$`:",
      ),
      list([
        "`$gt`, `$gte`, `$lt`, `$lte`: greater than, at least, less than, at most.",
        "`$ne`: not equal to. `$in`: equal to any value in a list. `$nin`: none of them.",
        "`$exists`: the field is there (or not).",
      ]),
      js(
        'db.students.find({ marks: { $gte: 85 } }).toArray();\ndb.students.find({ city: { $in: ["Pune", "Delhi"] } }).toArray();\ndb.students.find({ marks: { $gt: 60, $lt: 80 } }).toArray();',
        "Several operators on one field must all be true",
      ),
      h("More than one condition"),
      p(
        "Put several fields in one filter and **all** must match (an AND). For OR, use `$or` with a list of filters:",
      ),
      js(
        'db.students.find({ city: "Pune", marks: { $gte: 80 } }); // Pune AND 80 or more\ndb.students.find({ $or: [{ city: "Delhi" }, { marks: { $gte: 90 } }] });',
      ),
      h("Looking inside"),
      p(
        'A dot reaches into an embedded document: `{ "address.city": "Pune" }` (the quotes are needed because of the dot). For an array field, a plain value matches if the array **contains** it, so `{ skills: "js" }` finds everyone who has `js` among their skills.',
      ),
      warn(
        'A filter with no operator, such as `{ marks: 91 }`, matches only the exact value. `{ marks: "91" }` (text) would not match the number 91.',
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.students.insertMany([\n  { name: "Asha", city: "Pune", marks: 91, skills: ["js", "css"] },\n  { name: "Ravi", city: "Chennai", marks: 78, skills: ["js"] },\n  { name: "Meena", city: "Pune", marks: 85, skills: ["sql", "js"] },\n  { name: "Karan", city: "Delhi", marks: 62, skills: [] }\n]);\n\nconst found = db.students.find({ city: "Pune", marks: { $gte: 90 } }).toArray();\nconsole.log(found.map((s) => s.name));\n',
        prompt: "Change the filter so it finds everyone who knows `sql`, whatever their city.",
      },
      check(
        "mongo-2-1-a",
        "Which filter finds students with at least 80 marks?",
        ["{ marks: 80 }", "{ marks: { $gte: 80 } }", "{ marks: { $gt: 80 } }", "{ marks >= 80 }"],
        1,
        "`$gte` means *greater than or equal to*. `{ marks: 80 }` is exactly 80, and `$gt` leaves out 80.",
      ),
      check(
        "mongo-2-1-b",
        '`db.students.find({ skills: "js" })` returns…',
        [
          "Students whose `skills` is exactly the text js",
          "Students whose `skills` array contains js",
          "Nothing, because skills is an array",
          "An error",
        ],
        1,
        "For an array field, a plain value matches when the array contains it.",
      ),
    ],
  },
  {
    id: "mongo-2-2",
    title: "Sorting, limiting and projection",
    minutes: 12,
    blocks: [
      p(
        "The cursor `find` returns can be shaped before you read it. Chain these methods, in any order:",
      ),
      list([
        "`.sort({ marks: -1 })`: order the documents. `1` is ascending, `-1` is descending.",
        "`.limit(3)`: stop after three documents. `.skip(3)`: leave out the first three.",
        "`.toArray()`: get the result as an array. Always last.",
      ]),
      js(
        'db.students.find({ city: "Pune" }).sort({ marks: -1 }).limit(2).toArray();\n// the two best students in Pune',
        "The two best in Pune",
      ),
      p("Sort by several fields with an object. The first field decides, the next breaks ties:"),
      js("db.students.find().sort({ city: 1, marks: -1 }).toArray();"),
      h("Projection: only the fields you need"),
      p(
        "The second argument of `find` is a **projection**. List the fields to show with `1`, or the fields to hide with `0`. The `_id` is shown unless you hide it:",
      ),
      js(
        'db.students.find({}, { name: 1, marks: 1, _id: 0 }).toArray();\n// [{ name: "Asha", marks: 91 }, ...]',
        "Only the name and marks",
      ),
      warn(
        "You can list fields to show, or fields to hide, but not both in one projection. The one exception is `_id`, which you may hide while showing others.",
      ),
      h("Counting"),
      js(
        'db.students.countDocuments({ city: "Pune" }); // how many\ndb.students.distinct("city"); // the different cities, sorted',
      ),
      tip(
        "Use `countDocuments` to count, not `.toArray().length`. It lets the database do the counting instead of sending every document to you.",
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.students.insertMany([\n  { name: "Asha", city: "Pune", marks: 91 },\n  { name: "Ravi", city: "Chennai", marks: 78 },\n  { name: "Meena", city: "Pune", marks: 85 },\n  { name: "Karan", city: "Delhi", marks: 62 },\n  { name: "Divya", city: "Chennai", marks: 88 }\n]);\n\nconst best = db.students.find({}, { name: 1, marks: 1, _id: 0 }).sort({ marks: -1 }).limit(3).toArray();\nconsole.log(best);\n',
        prompt:
          "Change it to show the three students with the lowest marks. What changes in the sort?",
      },
      check(
        "mongo-2-2-a",
        "Which sorts students from the highest marks to the lowest?",
        [
          ".sort({ marks: 1 })",
          ".sort({ marks: -1 })",
          ".sort({ marks: 'desc' })",
          ".order({ marks: -1 })",
        ],
        1,
        "`-1` is descending and `1` is ascending.",
      ),
      check(
        "mongo-2-2-b",
        "What does `find({}, { name: 1, _id: 0 })` return?",
        [
          "Only the `_id` of each document",
          "Each document with only its `name`",
          "Every field except `name`",
          "An error: you cannot hide `_id`",
        ],
        1,
        "`name: 1` shows the name, and `_id: 0` hides the `_id`, which is shown by default.",
      ),
    ],
  },

  /* ----------------------------------------------------------- Module 3: changing data */
  {
    id: "mongo-3-1",
    title: "updateOne, updateMany and the update operators",
    minutes: 12,
    blocks: [
      p(
        "To change documents, give `updateOne` (the first match) or `updateMany` (every match) two things: a **filter** to find them, and an **update** that says what to change. The update is made of operators, so you change only what you name:",
      ),
      js(
        'db.students.updateOne({ name: "Asha" }, { $set: { city: "Mumbai" } });',
        "Change one field of one student; everything else stays",
      ),
      list([
        "`$set`: give a field a value (it is added if it was not there).",
        "`$unset`: remove a field. `$inc`: add a number to a field (use a negative number to take away).",
        "`$rename`: give a field a new name. `$min` and `$max`: keep the lower or higher of the old and new value.",
        "`$push`: add to an array. `$addToSet`: add only if it is not already there. `$pull`: remove matching items.",
      ]),
      js(
        'db.students.updateMany({ city: "Pune" }, { $inc: { marks: 5 } });\ndb.students.updateOne({ name: "Ravi" }, { $push: { skills: "sql" } });\ndb.students.updateMany({}, { $rename: { course: "branch" } });',
        "Add 5 to every Pune student, add a skill, rename a field",
      ),
      p("An update tells you what happened:"),
      js(
        "const result = db.students.updateMany({ marks: { $lt: 40 } }, { $set: { failed: true } });\nconsole.log(result.matchedCount, result.modifiedCount);",
        "matchedCount found them, modifiedCount actually changed them",
      ),
      warn(
        'An update **must** use operators. `updateOne({ name: "Asha" }, { city: "Mumbai" })` is an error, because MongoDB will not guess whether you meant to replace the whole document. Use `$set`.',
      ),
      tip(
        "`updateOne` changes only the first match. If you meant everyone, use `updateMany`. Check `matchedCount` when you are not sure how many you changed.",
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.students.insertMany([\n  { name: "Asha", city: "Pune", marks: 91, skills: ["js"] },\n  { name: "Meena", city: "Pune", marks: 85, skills: [] },\n  { name: "Ravi", city: "Chennai", marks: 78, skills: ["js"] }\n]);\n\ndb.students.updateMany({ city: "Pune" }, { $inc: { marks: 5 }, $addToSet: { skills: "css" } });\n\nconsole.log(db.students.find({}, { _id: 0 }).toArray());\n',
        prompt:
          'Add `$addToSet: { skills: "css" }` a second time (run the update twice). Does `css` appear twice? Now try `$push` instead.',
      },
      check(
        "mongo-3-1-a",
        "Which adds 10 to every student's marks?",
        [
          "db.students.updateOne({}, { $inc: { marks: 10 } })",
          "db.students.updateMany({}, { $inc: { marks: 10 } })",
          "db.students.updateMany({}, { marks: 10 })",
          "db.students.updateMany({}, { $set: { marks: +10 } })",
        ],
        1,
        "`updateMany` reaches every matching document, and `$inc` adds to the number already there.",
      ),
      check(
        "mongo-3-1-b",
        "What is the difference between `$push` and `$addToSet`?",
        [
          "There is none",
          "`$addToSet` adds only when the value is not already in the array",
          "`$push` only works on numbers",
          "`$addToSet` replaces the array",
        ],
        1,
        "`$push` always adds. `$addToSet` skips a value that is already there.",
      ),
    ],
  },
  {
    id: "mongo-3-2",
    title: "Deleting, and upsert",
    minutes: 10,
    blocks: [
      p("Deleting works like updating: a filter says which documents."),
      js(
        'db.students.deleteOne({ name: "Imran" }); // the first match\ndb.students.deleteMany({ marks: { $lt: 40 } }); // every match',
      ),
      js(
        "const result = db.students.deleteMany({ marks: { $lt: 40 } });\nconsole.log(result.deletedCount);",
        "deletedCount says how many went",
      ),
      warn(
        "`deleteMany({})` with an empty filter deletes **every** document in the collection. Check your filter with `find` first: run the same filter, look at what comes back, and only then change `find` to `deleteMany`.",
      ),
      h("Upsert: update, or insert if missing"),
      p(
        "Sometimes you want to update a document if it exists and create it if it does not, such as counting visits per page. Add `{ upsert: true }` as the third argument:",
      ),
      js(
        'db.visits.updateOne(\n  { page: "/home" },\n  { $inc: { count: 1 } },\n  { upsert: true }\n);\n// the first time: creates { page: "/home", count: 1 }\n// every time after: count goes up by one',
        "One line that does both jobs",
      ),
      p(
        'The new document gets the fields of the filter (`page: "/home"`) plus whatever the update sets. That is why upsert fits a filter on a field that identifies the document.',
      ),
      tip(
        "`$setOnInsert` sets a field only when an upsert creates the document, such as `createdAt`, so later updates leave it alone.",
      ),
      {
        type: "tryit",
        language: "mongo",
        code: 'db.visits.updateOne({ page: "/home" }, { $inc: { count: 1 } }, { upsert: true });\ndb.visits.updateOne({ page: "/home" }, { $inc: { count: 1 } }, { upsert: true });\ndb.visits.updateOne({ page: "/about" }, { $inc: { count: 1 } }, { upsert: true });\n\nconsole.log(db.visits.find({}, { _id: 0 }).sort({ page: 1 }).toArray());\n',
        prompt:
          "How many documents are there, and what is the count for /home? Remove `{ upsert: true }` from the first line and run it again. What changes?",
      },
      check(
        "mongo-3-2-a",
        "What does `{ upsert: true }` do?",
        [
          "Updates every document",
          "Updates the match, or inserts a new document when there is none",
          "Deletes the document after updating it",
          "Makes the update faster",
        ],
        1,
        "Upsert means *update or insert*: if nothing matches the filter, a new document is made.",
      ),
      check(
        "mongo-3-2-b",
        "What does `db.students.deleteMany({})` do?",
        [
          "Nothing, because the filter is empty",
          "Deletes only the first student",
          "Deletes every student",
          "Throws an error",
        ],
        2,
        "An empty filter matches every document, so all of them are deleted.",
      ),
    ],
  },
];
