export const LOGS = [
  {
    s: "count-level",
    t: "Count a level",
    d: "easy",
    g: ["find", "count"],
    data: "logs",
    f: "countLevel(level)",
    x: ["Return how many events have the given `level`."],
    sol: `function countLevel(level) {
  return db.logs.countDocuments({ level });
}`,
    ex: [["error"]],
    hid: [["info"], ["warn"], ["debug"]],
    h: ["`countDocuments`.", "Filter on `level`.", "A level nobody used counts 0."],
    m: ["Fetching all documents just to count them"],
  },
  {
    s: "slowest",
    t: "The slowest events",
    d: "easy",
    g: ["find", "sort", "limit"],
    data: "logs",
    f: "slowest(n)",
    x: [
      "Return the ids of the `n` slowest events (`ms`), slowest first; ties by smaller id first. Return an empty list for `n` of 0.",
    ],
    sol: `function slowest(n) {
  if (n <= 0) return [];
  return db.logs.find().sort({ ms: -1, _id: 1 }).limit(n).toArray().map((e) => e._id);
}`,
    ex: [[3]],
    hid: [[1], [0], [5]],
    h: ["Sort by `ms` descending, then `_id`.", "`limit(n)`.", "`limit(0)` means no limit."],
    m: ["Forgetting the second sort key"],
  },
  {
    s: "errors-of-service",
    t: "Errors of a service",
    d: "medium",
    g: ["find", "count"],
    data: "logs",
    f: "errorsIn(service)",
    x: ["Return how many events of level `error` belong to `service`."],
    sol: `function errorsIn(service) {
  return db.logs.countDocuments({ service, level: "error" });
}`,
    ex: [["api"]],
    hid: [["web"], ["db"], ["auth"], ["mail"]],
    h: ["Two conditions in one filter.", "`countDocuments`.", "An unknown service counts 0."],
    m: ["Counting all levels"],
  },
  {
    s: "avg-ms",
    t: "Average time",
    d: "medium",
    g: ["aggregate", "avg"],
    data: "logs",
    f: "averageMs(service)",
    x: [
      "Return the average `ms` of the events of `service`, rounded to a whole number, or `null` when there are none.",
    ],
    sol: `function averageMs(service) {
  const [row] = db.logs
    .aggregate([{ $match: { service } }, { $group: { _id: null, avg: { $avg: "$ms" } } }])
    .toArray();
  return row ? Math.round(row.avg) : null;
}`,
    ex: [["api"]],
    hid: [["web"], ["db"], ["mail"]],
    h: ["Match, then group with `$avg`.", "Round with `Math.round`.", "No events means no group."],
    m: ["Not rounding"],
  },
  {
    s: "levels-of",
    t: "Which levels",
    d: "easy",
    g: ["distinct"],
    data: "logs",
    f: "levelsOf(service)",
    x: ["Return the different levels the events of `service` have, A to Z."],
    sol: `function levelsOf(service) {
  return db.logs.distinct("level", { service }).sort();
}`,
    ex: [["api"]],
    hid: [["db"], ["mail"]],
    h: ["`distinct(field, filter)`.", "Sort the list.", "An unknown service gives an empty list."],
    m: ["Using find and getting repeats"],
  },
  {
    s: "per-service",
    t: "A summary of each service",
    d: "hard",
    g: ["aggregate", "group"],
    data: "logs",
    f: "summary(min)",
    x: [
      "Return `{ service, events, averageMs }` for every service with **at least `min` events**, A to Z by service. `averageMs` is rounded to a whole number.",
    ],
    sol: `function summary(min) {
  return db.logs
    .aggregate([
      { $group: { _id: "$service", events: { $sum: 1 }, avg: { $avg: "$ms" } } },
      { $match: { events: { $gte: min } } },
      { $project: { _id: 0, service: "$_id", events: 1, averageMs: { $round: ["$avg", 0] } } },
      { $sort: { service: 1 } }
    ])
    .toArray();
}`,
    ex: [[6]],
    hid: [[7], [1]],
    h: [
      "Group by service with two accumulators.",
      "Filter groups with a `$match` after.",
      '`$round: ["$avg", 0]`.',
    ],
    m: ["Matching before grouping"],
  },
  {
    s: "heaviest-service",
    t: "The service that took longest",
    d: "hard",
    g: ["aggregate", "group"],
    data: "logs",
    f: "heaviest(level)",
    x: [
      "Looking only at events with the given `level`, return the service whose `ms` add up to the most (ties: first A to Z). Return `null` if there are no such events.",
    ],
    sol: `function heaviest(level) {
  const [row] = db.logs
    .aggregate([
      { $match: { level } },
      { $group: { _id: "$service", total: { $sum: "$ms" } } },
      { $sort: { total: -1, _id: 1 } },
      { $limit: 1 }
    ])
    .toArray();
  return row ? row._id : null;
}`,
    ex: [["error"]],
    hid: [["warn"], ["info"], ["debug"]],
    h: [
      "Match the level, group by service and sum `ms`.",
      "Sort by the total descending.",
      "Keep only the largest one.",
    ],
    m: ["Counting events instead of adding up ms"],
  },
  {
    s: "ms-range",
    t: "Within a time range",
    d: "easy",
    g: ["find", "count", "operators"],
    data: "logs",
    f: "inRange(low, high)",
    x: ["Return how many events took from `low` to `high` ms, both included."],
    sol: `function inRange(low, high) {
  return db.logs.countDocuments({ ms: { $gte: low, $lte: high } });
}`,
    ex: [[50, 100]],
    hid: [
      [0, 300],
      [190, 200],
      [500, 600],
    ],
    h: ["`$gte` and `$lte`.", "`countDocuments`.", "Nothing in range counts 0."],
    m: ["Using strict comparisons"],
  },
  {
    s: "first-error",
    t: "The first error",
    d: "medium",
    g: ["find", "sort", "limit"],
    data: "logs",
    f: "firstError(service)",
    x: [
      "Return the id of the earliest (smallest id) event of level `error` for `service`, or `null` if there is none.",
    ],
    sol: `function firstError(service) {
  const [first] = db.logs.find({ service, level: "error" }).sort({ _id: 1 }).limit(1).toArray();
  return first ? first._id : null;
}`,
    ex: [["api"]],
    hid: [["web"], ["db"], ["mail"]],
    h: ["Sort by `_id` ascending and keep one.", "Two conditions.", "No match gives `null`."],
    m: ["Taking the last error"],
  },
  {
    s: "page-after",
    t: "The next page",
    d: "hard",
    g: ["find", "pagination"],
    data: "logs",
    f: "pageAfter(lastId, size)",
    x: [
      "Return the ids of the next `size` events after the one with id `lastId`, in id order. Do not use `skip`.",
    ],
    sol: `function pageAfter(lastId, size) {
  return db.logs.find({ _id: { $gt: lastId } }).sort({ _id: 1 }).limit(size).toArray().map((e) => e._id);
}`,
    ex: [[0, 5]],
    hid: [
      [5, 5],
      [22, 5],
      [24, 3],
    ],
    h: [
      "Start after a known id with `$gt`.",
      "Sort by `_id` and `limit(size)`.",
      "The last page may be short.",
    ],
    m: ["Using skip with the id"],
  },
  {
    s: "noisy-services",
    t: "Noisy services",
    d: "medium",
    g: ["aggregate", "group"],
    data: "logs",
    f: "noisy(threshold)",
    x: ["Return the services with **more than `threshold`** events, A to Z."],
    sol: `function noisy(threshold) {
  return db.logs
    .aggregate([
      { $group: { _id: "$service", n: { $sum: 1 } } },
      { $match: { n: { $gt: threshold } } },
      { $sort: { _id: 1 } }
    ])
    .toArray()
    .map((row) => row._id);
}`,
    ex: [[5]],
    hid: [[6], [0], [100]],
    h: ["Group and count.", "`$gt`, not `$gte`.", "Sort by the group id."],
    m: ["Using at-least instead of more-than"],
  },
  {
    s: "percent-errors",
    t: "Percent errors",
    d: "hard",
    g: ["aggregate", "count"],
    data: "logs",
    f: "percentErrors(service)",
    x: [
      "Return the percentage of `service`'s events that are errors, rounded to a whole number. A service with no events gives `null`.",
    ],
    sol: `function percentErrors(service) {
  const total = db.logs.countDocuments({ service });
  if (total === 0) return null;
  const errors = db.logs.countDocuments({ service, level: "error" });
  return Math.round((errors / total) * 100);
}`,
    ex: [["api"]],
    hid: [["web"], ["db"], ["mail"]],
    h: [
      "Two counts: all events and the errors.",
      "Do not divide by zero.",
      "Round the percentage.",
    ],
    m: ["Dividing by zero for an unknown service"],
  },
  {
    s: "purge-fast",
    t: "Purge the quick ones",
    d: "medium",
    g: ["delete"],
    data: "logs",
    f: "purge(maxMs)",
    x: ["Delete every event that took **less than `maxMs`** ms. Return how many events are left."],
    sol: `function purge(maxMs) {
  db.logs.deleteMany({ ms: { $lt: maxMs } });
  return db.logs.countDocuments({});
}`,
    ex: [[50]],
    hid: [[100], [0], [1000]],
    h: ["`deleteMany` with `$lt`.", "Count what is left.", "Earlier calls already deleted rows."],
    m: ["Using $lte"],
  },
  {
    s: "ms-buckets",
    t: "Buckets of time",
    d: "hard",
    g: ["aggregate", "group"],
    data: "logs",
    f: "buckets(size)",
    x: [
      "Group the events into buckets of `size` ms: an event of 130 ms with size 50 belongs to the bucket that starts at 100. Return `{ from, count }` for each bucket, smallest `from` first.",
    ],
    sol: `function buckets(size) {
  return db.logs
    .aggregate([
      { $group: { _id: { $multiply: [{ $floor: { $divide: ["$ms", size] } }, size] }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, from: "$_id", count: 1 } }
    ])
    .toArray();
}`,
    ex: [[100]],
    hid: [[50], [200]],
    h: [
      "The bucket start is `floor(ms / size) * size`.",
      "`$floor`, `$divide` and `$multiply` can build it inside `$group`'s `_id`.",
      "Sort by the bucket start.",
    ],
    m: ["Dividing but not multiplying back"],
  },
];

export const LIBRARY = [
  {
    s: "books-of-author",
    t: "An author's books",
    d: "medium",
    g: ["find", "arrays"],
    data: "library",
    f: "booksOf(author)",
    x: [
      "Return the titles of the books written by the author called `author`, A to Z. An unknown author gives an empty list.",
    ],
    sol: `function booksOf(author) {
  const person = db.authors.findOne({ name: author });
  if (!person) return [];
  return db.books.find({ authorIds: person._id }).sort({ title: 1 }).toArray().map((b) => b.title);
}`,
    ex: [["Dev Nair"]],
    hid: [["Omar Khan"], ["Mira Shah"], ["Nobody"]],
    h: [
      "Find the author, then the books whose `authorIds` contain the author's id.",
      "A missing author has no books.",
      "Sort by title.",
    ],
    m: ["Searching books by the author's name"],
  },
  {
    s: "lent-to",
    t: "What a member borrowed",
    d: "medium",
    g: ["find", "in"],
    data: "library",
    f: "lentTo(member)",
    x: ["Return the titles of the books the `member` borrowed, A to Z, each title once."],
    sol: `function lentTo(member) {
  const ids = db.loans.distinct("bookId", { member });
  return db.books.find({ _id: { $in: ids } }).sort({ title: 1 }).toArray().map((b) => b.title);
}`,
    ex: [["Asha"]],
    hid: [["Ravi"], ["Karan"], ["Nobody"]],
    h: [
      "`distinct` gives the book ids once each.",
      "Find the books `$in` those ids.",
      "Sort by title.",
    ],
    m: ["Listing a book twice when borrowed twice"],
  },
  {
    s: "loan-days",
    t: "Days on loan",
    d: "hard",
    g: ["aggregate", "lookup"],
    data: "library",
    f: "daysOnLoan(title)",
    x: [
      "Return the total `days` the book called `title` has been on loan. An unknown book, or one never lent, gives 0.",
    ],
    sol: `function daysOnLoan(title) {
  const book = db.books.findOne({ title });
  if (!book) return 0;
  const [row] = db.loans
    .aggregate([{ $match: { bookId: book._id } }, { $group: { _id: null, days: { $sum: "$days" } } }])
    .toArray();
  return row ? row.days : 0;
}`,
    ex: [["Dust"]],
    hid: [["Rivers"], ["Stones"], ["Nobody"]],
    h: [
      "Find the book's id, then its loans.",
      "Add up `days` in a group.",
      "No loans means no group.",
    ],
    m: ["Counting loans instead of adding days"],
  },
  {
    s: "rarely-lent",
    t: "Rarely lent",
    d: "hard",
    g: ["aggregate", "lookup"],
    data: "library",
    f: "lentLessThan(n)",
    x: [
      "Return the titles of the books that have been lent **fewer than `n` times** (never lent counts as 0), A to Z.",
    ],
    sol: `function lentLessThan(n) {
  return db.books
    .aggregate([
      { $lookup: { from: "loans", localField: "_id", foreignField: "bookId", as: "loans" } },
      { $match: { $expr: { $lt: [{ $size: "$loans" }, n] } } },
      { $sort: { title: 1 } }
    ])
    .toArray()
    .map((b) => b.title);
}`,
    ex: [[2]],
    hid: [[1], [3], [10]],
    h: [
      "`$lookup` the loans of each book into a list.",
      "Compare the list's `$size` with `n` using `$expr`.",
      "Sort by title.",
    ],
    m: ["Using an inner join that drops books with no loans"],
  },
  {
    s: "popular-authors",
    t: "Popular authors",
    d: "hard",
    g: ["aggregate", "lookup", "unwind"],
    data: "library",
    f: "popularAuthors(minLoans)",
    x: [
      "Count a loan for **every author** of the book that was lent. Return the names of authors with **at least `minLoans`** loans, A to Z.",
    ],
    sol: `function popularAuthors(minLoans) {
  return db.loans
    .aggregate([
      { $lookup: { from: "books", localField: "bookId", foreignField: "_id", as: "book" } },
      { $unwind: "$book" },
      { $unwind: "$book.authorIds" },
      { $group: { _id: "$book.authorIds", loans: { $sum: 1 } } },
      { $match: { loans: { $gte: minLoans } } },
      { $lookup: { from: "authors", localField: "_id", foreignField: "_id", as: "author" } },
      { $unwind: "$author" },
      { $sort: { "author.name": 1 } }
    ])
    .toArray()
    .map((row) => row.author.name);
}`,
    ex: [[4]],
    hid: [[6], [1], [7]],
    h: [
      "Join each loan to its book, then unwind the book's author ids.",
      "Group by author id and count.",
      "Join the authors to get names.",
    ],
    m: ["Counting each loan once, whatever the number of authors"],
  },
  {
    s: "authors-count",
    t: "Books by number of authors",
    d: "easy",
    g: ["find", "arrays"],
    data: "library",
    f: "withAuthors(n)",
    x: ["Return the titles of the books with **exactly `n` authors**, A to Z."],
    sol: `function withAuthors(n) {
  return db.books.find({ authorIds: { $size: n } }).sort({ title: 1 }).toArray().map((b) => b.title);
}`,
    ex: [[2]],
    hid: [[1], [3], [4]],
    h: [
      "`$size` matches a list of an exact length.",
      "`{ authorIds: { $size: n } }`",
      "Sort by title.",
    ],
    m: ["Using $gte, which also matches longer lists"],
  },
  {
    s: "active-members",
    t: "Active members",
    d: "medium",
    g: ["aggregate", "group"],
    data: "library",
    f: "members(minLoans)",
    x: ["Return the members who have **at least `minLoans`** loans, A to Z."],
    sol: `function members(minLoans) {
  return db.loans
    .aggregate([
      { $group: { _id: "$member", loans: { $sum: 1 } } },
      { $match: { loans: { $gte: minLoans } } },
      { $sort: { _id: 1 } }
    ])
    .toArray()
    .map((row) => row._id);
}`,
    ex: [[2]],
    hid: [[1], [3]],
    h: ["Group by member and count.", "Keep the groups that are big enough.", "Sort by the id."],
    m: ["Counting days"],
  },
  {
    s: "longest-loan",
    t: "The longest loan",
    d: "medium",
    g: ["find", "sort", "limit"],
    data: "library",
    f: "longestLoan(member)",
    x: [
      "Return the largest number of `days` the member has kept a book, or `null` if they never borrowed.",
    ],
    sol: `function longestLoan(member) {
  const [top] = db.loans.find({ member }).sort({ days: -1 }).limit(1).toArray();
  return top ? top.days : null;
}`,
    ex: [["Ravi"]],
    hid: [["Asha"], ["Karan"], ["Nobody"]],
    h: [
      "Sort the member's loans by `days` descending.",
      "Keep only the largest one.",
      "No loans gives `null`.",
    ],
    m: ["Adding the days up"],
  },
  {
    s: "wrote-together",
    t: "Written together",
    d: "hard",
    g: ["find", "arrays"],
    data: "library",
    f: "together(a, b)",
    x: [
      "Return the titles of the books written by **both** authors `a` and `b` (given by name), A to Z. If either author does not exist, return an empty list.",
    ],
    sol: `function together(a, b) {
  const first = db.authors.findOne({ name: a });
  const second = db.authors.findOne({ name: b });
  if (!first || !second) return [];
  return db.books
    .find({ authorIds: { $all: [first._id, second._id] } })
    .sort({ title: 1 })
    .toArray()
    .map((book) => book.title);
}`,
    ex: [["Asha Rao", "Dev Nair"]],
    hid: [
      ["Dev Nair", "Mira Shah"],
      ["Asha Rao", "Omar Khan"],
      ["Nobody", "Dev Nair"],
    ],
    h: [
      "Look both authors up by name.",
      "`$all` needs both ids in the list.",
      "A missing author means an empty list.",
    ],
    m: ["Using $in, which accepts either author"],
  },
  {
    s: "co-author-count",
    t: "How many co-authors",
    d: "hard",
    g: ["find", "arrays"],
    data: "library",
    f: "coauthorCount(name)",
    x: [
      "Return how many **different other authors** have shared a book with `name`. An unknown author gives 0.",
    ],
    sol: `function coauthorCount(name) {
  const author = db.authors.findOne({ name });
  if (!author) return 0;
  const others = new Set();
  for (const book of db.books.find({ authorIds: author._id }).toArray())
    for (const id of book.authorIds) if (id !== author._id) others.add(id);
  return others.size;
}`,
    ex: [["Dev Nair"]],
    hid: [["Omar Khan"], ["Mira Shah"], ["Nobody"]],
    h: [
      "Find the author's books.",
      "Collect every other id in a `Set`.",
      "The set's size is the answer.",
    ],
    m: ["Counting a co-author once for every shared book"],
  },
];
