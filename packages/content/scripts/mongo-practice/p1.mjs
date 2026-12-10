const A = (s) => s;
/** Students: reading and changing. */
export const STUDENTS = [
  {
    s: "city-names",
    t: "Names in a city",
    d: "easy",
    g: ["find", "sort"],
    data: "students",
    f: "cityNames(city)",
    x: [
      "Return the names of the students who live in `city`, A to Z. A city nobody lives in gives an empty list.",
    ],
    sol: `function cityNames(city) {
  return db.students.find({ city }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [["Pune"]],
    hid: [["Delhi"], ["Goa"]],
    h: [
      "`find({ city })` matches on one field.",
      "`sort({ name: 1 })` is A to Z.",
      "Turn the documents into names with `.map((s) => s.name)`.",
    ],
    m: ["Forgetting to sort, so the names come in the order they were stored"],
  },
  {
    s: "passed-count",
    t: "How many passed",
    d: "easy",
    g: ["find", "count"],
    data: "students",
    f: "passed(min)",
    x: [
      "Return how many students have **at least** `min` marks. Students without marks never count.",
    ],
    sol: `function passed(min) {
  return db.students.countDocuments({ marks: { $gte: min } });
}`,
    ex: [[60]],
    hid: [[90], [0], [200]],
    h: [
      "`countDocuments(filter)` counts the matches without fetching them.",
      "`$gte` means greater than or equal to.",
      "A `null` mark is not greater than any number, so Pooja is left out already.",
    ],
    m: ["Using $gt, which leaves out students who scored exactly `min`"],
  },
  {
    s: "not-from-city",
    t: "Everyone else",
    d: "easy",
    g: ["find", "operators"],
    data: "students",
    f: "notFrom(city)",
    x: ["Return the names of the students who do **not** live in `city`, A to Z."],
    sol: `function notFrom(city) {
  return db.students.find({ city: { $ne: city } }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [["Pune"]],
    hid: [["Delhi"], ["Goa"]],
    h: [
      'There is an operator for "not equal".',
      "`{ city: { $ne: city } }`",
      "Sort and map as before.",
    ],
    m: ["Writing { city: !city }, which is not a MongoDB condition"],
  },
  {
    s: "best-in-course",
    t: "The best of a course",
    d: "medium",
    g: ["find", "sort", "limit"],
    data: "students",
    f: "bestOf(course)",
    x: [
      "Return the name of the student with the highest marks in `course`. If two tie, the name first in the alphabet wins. Return `null` when the course has no student with marks.",
    ],
    sol: `function bestOf(course) {
  const top = db.students.find({ course, marks: { $ne: null } }).sort({ marks: -1, name: 1 }).limit(1).toArray();
  return top.length ? top[0].name : null;
}`,
    ex: [["CS"]],
    hid: [["EC"], ["ME"], ["XX"]],
    h: [
      "Sort by marks high to low, then by name, and keep one.",
      "`limit(1).toArray()` gives a list with at most one student.",
      "Leave out `marks: null` so a student with no marks cannot win.",
    ],
    m: ["Not breaking ties by name", "Letting a student without marks come first"],
  },
  {
    s: "in-courses",
    t: "Any of these courses",
    d: "easy",
    g: ["find", "operators"],
    data: "students",
    f: "inCourses(courses)",
    x: [
      "`courses` is a list of course codes. Return the names of the students in **any** of them, A to Z.",
    ],
    sol: `function inCourses(courses) {
  return db.students.find({ course: { $in: courses } }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [[["CS", "ME"]]],
    hid: [[["EC"]], [[]], [["XX", "ME"]]],
    h: [
      "`$in` matches any value in a list.",
      "`{ course: { $in: courses } }`",
      "An empty list matches nothing.",
    ],
    m: ["Writing several separate find calls and joining them by hand"],
  },
  {
    s: "marks-range",
    t: "Marks in a band",
    d: "medium",
    g: ["find", "operators", "sort"],
    data: "students",
    f: "markRange(low, high)",
    x: [
      "Return the names of the students whose marks are from `low` to `high`, both included. Best marks first; ties A to Z.",
    ],
    sol: `function markRange(low, high) {
  return db.students.find({ marks: { $gte: low, $lte: high } }).sort({ marks: -1, name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [[60, 80]],
    hid: [
      [85, 91],
      [0, 50],
      [88, 88],
    ],
    h: [
      "Two conditions on the same field go in the same object.",
      "`{ marks: { $gte: low, $lte: high } }`",
      "Sort by marks descending first, then name.",
    ],
    m: ["Using $gt and $lt, which leave out the ends"],
  },
  {
    s: "missing-field",
    t: "Who has no value",
    d: "medium",
    g: ["find", "null"],
    data: "students",
    f: "missing(field)",
    x: [
      "Return the names of the students whose `field` is `null` **or missing altogether**, A to Z.",
    ],
    sol: `function missing(field) {
  return db.students.find({ [field]: null }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [["marks"]],
    hid: [["email"], ["city"]],
    h: [
      "Matching a field against `null` also matches documents that do not have the field.",
      "Use a computed key: `{ [field]: null }`.",
      "There may be nobody, or everybody.",
    ],
    m: ["Using { $exists: false }, which misses fields that are present but null"],
  },
  {
    s: "name-starts",
    t: "Names that start with",
    d: "medium",
    g: ["find", "regex"],
    data: "students",
    f: "startsWith(letter)",
    x: ["Return the names that start with `letter`, capital or small, A to Z."],
    sol: `function startsWith(letter) {
  return db.students.find({ name: new RegExp("^" + letter, "i") }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [["A"]],
    hid: [["m"], ["Z"], ["P"]],
    h: [
      'A regular expression matches text patterns: `^` means "starts with".',
      '`new RegExp("^" + letter, "i")`; the `i` ignores capitals.',
      "Pass it as the field's value: `{ name: regex }`.",
    ],
    m: ["Forgetting the i flag, so small letters find nothing"],
  },
  {
    s: "cities-with-many",
    t: "Busy cities",
    d: "medium",
    g: ["aggregate", "group"],
    data: "students",
    f: "cities(min)",
    x: [
      "Return `{ city, count }` for every city with **at least `min` students**, A to Z by city.",
    ],
    sol: `function cities(min) {
  return db.students
    .aggregate([
      { $group: { _id: "$city", count: { $sum: 1 } } },
      { $match: { count: { $gte: min } } },
      { $project: { _id: 0, city: "$_id", count: 1 } },
      { $sort: { city: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[1], [4]],
    h: [
      "Group by city and count with `$sum: 1`.",
      "A `$match` after the group keeps only the big enough cities.",
      "`$project` renames `_id` to `city`.",
    ],
    m: ["Putting the min test in a $match before the group, where there is no count yet"],
  },
  {
    s: "course-average",
    t: "A course's average",
    d: "medium",
    g: ["aggregate", "avg"],
    data: "students",
    f: "average(course)",
    x: [
      "Return the average marks of the students of `course`, rounded to one decimal. Students without marks are not counted. A course with no marks gives `null`.",
    ],
    sol: `function average(course) {
  const [row] = db.students
    .aggregate([
      { $match: { course, marks: { $ne: null } } },
      { $group: { _id: null, avg: { $avg: "$marks" } } }
    ])
    .toArray();
  return row ? Math.round(row.avg * 10) / 10 : null;
}`,
    ex: [["CS"]],
    hid: [["EC"], ["ME"], ["XX"]],
    h: [
      "`$avg` inside a `$group` averages a field.",
      "`_id: null` puts everything in one group.",
      "No matching documents means no group: handle the empty list.",
    ],
    m: ["Counting Pooja's missing marks as 0"],
  },
  {
    s: "top-in-city",
    t: "Top of a city",
    d: "medium",
    g: ["find", "sort"],
    data: "students",
    f: "topInCity(city)",
    x: [
      "Return `{ name, marks }` for the student with the highest marks in `city` (ties: name first in the alphabet). Return `null` if there is none.",
    ],
    sol: `function topInCity(city) {
  const [top] = db.students
    .find({ city, marks: { $ne: null } }, { _id: 0, name: 1, marks: 1 })
    .sort({ marks: -1, name: 1 })
    .limit(1)
    .toArray();
  return top || null;
}`,
    ex: [["Pune"]],
    hid: [["Chennai"], ["Delhi"], ["Goa"]],
    h: [
      "You need a sort before taking one document: use `find(...).sort(...).limit(1)`.",
      "Use a projection of `{ _id: 0, name: 1, marks: 1 }`.",
      "`toArray()` then take the first element, or `null`.",
    ],
    m: ["Using findOne alone, which returns the first stored student, not the best"],
  },
  {
    s: "would-pass",
    t: "With a bonus",
    d: "hard",
    g: ["find", "expr"],
    data: "students",
    f: "wouldPass(bonus, pass)",
    x: [
      "Return the names of the students who would have **at least `pass`** marks after getting `bonus` extra marks, A to Z. Students without marks are left out.",
    ],
    sol: `function wouldPass(bonus, pass) {
  return db.students
    .find({ marks: { $ne: null }, $expr: { $gte: [{ $add: ["$marks", bonus] }, pass] } })
    .sort({ name: 1 })
    .toArray()
    .map((s) => s.name);
}`,
    ex: [[5, 90]],
    hid: [
      [10, 70],
      [0, 91],
      [100, 200],
    ],
    h: [
      "`$expr` lets a filter compute with the document's own fields.",
      '`{ $expr: { $gte: [{ $add: ["$marks", bonus] }, pass] } }`',
      "Or simply compare `marks` with `pass - bonus`.",
    ],
    m: ["Adding the bonus to a missing mark"],
  },
  {
    s: "raise-course",
    t: "Raise a course's marks",
    d: "medium",
    g: ["update", "inc"],
    data: "students",
    f: "raise(course, by)",
    x: [
      "Add `by` marks to every student of `course` **who has marks** (leave missing marks alone). Return `{ name, marks }` for every student of that course after the change, A to Z.",
    ],
    sol: `function raise(course, by) {
  db.students.updateMany({ course, marks: { $ne: null } }, { $inc: { marks: by } });
  return db.students.find({ course }, { _id: 0, name: 1, marks: 1 }).sort({ name: 1 }).toArray();
}`,
    ex: [["ME", 5]],
    hid: [
      ["ME", 5],
      ["CS", 2],
    ],
    h: [
      "`updateMany` changes every match. `$inc` adds to a number.",
      "Filter out `marks: null`, because `$inc` cannot add to a missing mark.",
      "Read the course back with a projection afterwards.",
    ],
    m: ["Updating Pooja's null marks, which raises an error"],
  },
  {
    s: "rename-city",
    t: "A city changes its name",
    d: "easy",
    g: ["update"],
    data: "students",
    f: "renameCity(from, to)",
    x: [
      "Every student in the city `from` now lives in `to`. Return how many students were changed.",
    ],
    sol: `function renameCity(from, to) {
  return db.students.updateMany({ city: from }, { $set: { city: to } }).modifiedCount;
}`,
    ex: [["Delhi", "New Delhi"]],
    hid: [
      ["Pune", "Pune City"],
      ["Goa", "Panaji"],
      ["Pune City", "Pune"],
    ],
    h: [
      "`updateMany` takes a filter and an update.",
      "`$set` replaces a field's value.",
      "The result has `modifiedCount`.",
    ],
    m: ["Using updateOne, which changes only the first student"],
  },
  {
    s: "remove-low",
    t: "Remove the low scorers",
    d: "medium",
    g: ["delete"],
    data: "students",
    f: "dropBelow(min)",
    x: [
      "Delete every student whose marks are **below `min`** (students without marks stay). Return how many were deleted.",
    ],
    sol: `function dropBelow(min) {
  return db.students.deleteMany({ marks: { $lt: min } }).deletedCount;
}`,
    ex: [[60]],
    hid: [[70], [0], [100]],
    h: [
      "`deleteMany(filter)` removes every match.",
      "`{ marks: { $lt: min } }`: a null mark is not less than a number.",
      "The result has `deletedCount`.",
    ],
    m: ["Using { $lte } so the limit mark is deleted too"],
  },
  {
    s: "mark-absent",
    t: "Mark them absent",
    d: "medium",
    g: ["update", "in"],
    data: "students",
    f: "markAbsent(names)",
    x: [
      "Set `absent: true` on every student whose name is in the list `names`. Return the names of **all** students who are marked absent now, A to Z.",
    ],
    sol: `function markAbsent(names) {
  db.students.updateMany({ name: { $in: names } }, { $set: { absent: true } });
  return db.students.find({ absent: true }).sort({ name: 1 }).toArray().map((s) => s.name);
}`,
    ex: [[["Karan", "Imran"]]],
    hid: [[["Nobody"]], [["Karan", "Asha"]]],
    h: [
      "Match many names with `$in`.",
      "`$set: { absent: true }` adds the field to those students.",
      "Read back the ones where `absent` is true.",
    ],
    m: ["Forgetting that earlier calls stay marked"],
  },
  {
    s: "upsert-student",
    t: "Add or update",
    d: "hard",
    g: ["update", "upsert"],
    data: "students",
    f: "record(name, marks)",
    x: [
      "Set the marks of the student called `name`. If there is no such student, add one with that name and marks. Return `{ name, marks }` as it is stored afterwards.",
    ],
    sol: `function record(name, marks) {
  db.students.updateOne({ name }, { $set: { marks } }, { upsert: true });
  return db.students.findOne({ name }, { _id: 0, name: 1, marks: 1 });
}`,
    ex: [
      ["Asha", 95],
      ["Tara", 70],
    ],
    hid: [
      ["Tara", 72],
      ["Uma", 10],
    ],
    h: [
      "An **upsert** updates a match or inserts a new document.",
      "`updateOne(filter, update, { upsert: true })`",
      "The new document gets the filter's fields plus the update's.",
    ],
    m: ["Using insertOne, which adds a duplicate Asha"],
  },
  {
    s: "course-cities",
    t: "Cities of a course",
    d: "easy",
    g: ["distinct"],
    data: "students",
    f: "citiesOf(course)",
    x: ["Return the different cities the students of `course` live in, A to Z."],
    sol: `function citiesOf(course) {
  return db.students.distinct("city", { course }).sort();
}`,
    ex: [["CS"]],
    hid: [["EC"], ["XX"]],
    h: [
      "`distinct(field, filter)` lists each value once.",
      '`db.students.distinct("city", { course })`',
      "Sort the answer with `.sort()`.",
    ],
    m: ["Using find, which repeats a city for every student"],
  },
];

/** The shop: customers, orders and their lines. */
export const SHOP = [
  {
    s: "customer-spent",
    t: "What a customer spent",
    d: "medium",
    g: ["find", "lookup"],
    data: "shop",
    f: "spent(name)",
    x: [
      "Return the total `amount` of the orders of the customer called `name` that are **not cancelled**. A customer with no such orders, or no customer, gives 0.",
    ],
    sol: `function spent(name) {
  const customer = db.customers.findOne({ name });
  if (!customer) return 0;
  return db.orders
    .find({ customerId: customer._id, status: { $ne: "cancelled" } })
    .toArray()
    .reduce((sum, order) => sum + order.amount, 0);
}`,
    ex: [["Anil"], ["Chetan"]],
    hid: [["Dia"], ["Bina"], ["Nobody"]],
    h: [
      "Find the customer first, then their orders by `customerId`.",
      '`{ status: { $ne: "cancelled" } }`',
      "Add the amounts up with `reduce`.",
    ],
    m: ["Counting cancelled orders"],
  },
  {
    s: "big-orders",
    t: "Big orders",
    d: "easy",
    g: ["find", "sort"],
    data: "shop",
    f: "bigOrders(min)",
    x: ["Return the ids of the orders with `amount` of at least `min`, smallest id first."],
    sol: `function bigOrders(min) {
  return db.orders.find({ amount: { $gte: min } }).sort({ _id: 1 }).toArray().map((o) => o._id);
}`,
    ex: [[800]],
    hid: [[1], [5000], [300]],
    h: ["Filter with `$gte` on `amount`.", "Sort by `_id`.", "Map the orders to their ids."],
    m: ["Using $gt"],
  },
  {
    s: "orders-by-status",
    t: "Orders by status",
    d: "medium",
    g: ["aggregate", "group"],
    data: "shop",
    f: "byStatus(min)",
    x: [
      "Return `{ status, count }` for every status that has **at least `min` orders**, A to Z by status.",
    ],
    sol: `function byStatus(min) {
  return db.orders
    .aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $match: { count: { $gte: min } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
      { $sort: { status: 1 } }
    ])
    .toArray();
}`,
    ex: [[1]],
    hid: [[2], [5]],
    h: [
      "Group on `$status`.",
      "Filter the groups with a `$match` after the `$group`.",
      "Rename `_id` with `$project`.",
    ],
    m: ["Matching before grouping"],
  },
  {
    s: "vip-orders",
    t: "Orders of the VIPs",
    d: "medium",
    g: ["find", "in"],
    data: "shop",
    f: "vipOrders(status)",
    x: [
      "Return the ids of the orders with the given `status` that were placed by a customer with `vip: true`, smallest id first.",
    ],
    sol: `function vipOrders(status) {
  const ids = db.customers.find({ vip: true }).toArray().map((c) => c._id);
  return db.orders.find({ status, customerId: { $in: ids } }).sort({ _id: 1 }).toArray().map((o) => o._id);
}`,
    ex: [["paid"]],
    hid: [["shipped"], ["cancelled"]],
    h: [
      "Collect the ids of the VIP customers first.",
      "Then find orders whose `customerId` is `$in` that list.",
      "Add the status to the same filter.",
    ],
    m: ["Matching the customer's name instead of the id"],
  },
  {
    s: "order-skus",
    t: "What was ordered",
    d: "easy",
    g: ["find", "embedded"],
    data: "shop",
    f: "skusOf(orderId)",
    x: [
      "Return the `sku` of every line in the order `orderId`, in the order of its lines. An order that does not exist gives an empty list.",
    ],
    sol: `function skusOf(orderId) {
  const order = db.orders.findOne({ _id: orderId });
  return order ? order.items.map((line) => line.sku) : [];
}`,
    ex: [[7]],
    hid: [[1], [99]],
    h: [
      "`findOne({ _id })` gives the order, or `null`.",
      "`items` is a list of lines.",
      "`.map((line) => line.sku)`",
    ],
    m: ["Reading items from a missing order, which throws"],
  },
  {
    s: "units-sold",
    t: "Units sold of a sku",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "shop",
    f: "unitsSold(sku)",
    x: [
      "Return the total `qty` of `sku` across all orders that are **not cancelled**. A sku nobody ordered gives 0.",
    ],
    sol: `function unitsSold(sku) {
  const [row] = db.orders
    .aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      { $match: { "items.sku": sku } },
      { $group: { _id: null, units: { $sum: "$items.qty" } } }
    ])
    .toArray();
  return row ? row.units : 0;
}`,
    ex: [["PEN"]],
    hid: [["LAMP"], ["BAG"], ["XYZ"]],
    h: [
      "`$unwind` turns each line into its own document.",
      'After unwinding, match `"items.sku"` and group the quantities.',
      "No matches means no group: return 0.",
    ],
    m: ["Counting cancelled orders", "Summing the qty of every line, not just the sku asked for"],
  },
  {
    s: "top-spenders",
    t: "Biggest spenders",
    d: "hard",
    g: ["aggregate", "lookup"],
    data: "shop",
    f: "topSpenders(n)",
    x: [
      "Return the names of the `n` customers who spent most on **paid** orders, biggest spender first. Customers with no paid orders are not listed.",
    ],
    sol: `function topSpenders(n) {
  return db.orders
    .aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: "$customerId", total: { $sum: "$amount" } } },
      { $sort: { total: -1, _id: 1 } },
      { $limit: n },
      { $lookup: { from: "customers", localField: "_id", foreignField: "_id", as: "who" } },
      { $unwind: "$who" },
      { $project: { _id: 0, name: "$who.name", total: 1 } }
    ])
    .toArray()
    .map((row) => row.name);
}`,
    ex: [[1], [2]],
    hid: [[3], [10]],
    h: [
      "Group the paid orders by customer and add up the amounts.",
      "Sort the totals, keep `n`, then `$lookup` the customer.",
      "`$unwind` the lookup's list to get one customer.",
    ],
    m: ["Limiting before sorting"],
  },
  {
    s: "city-orders",
    t: "Orders per city",
    d: "hard",
    g: ["aggregate", "lookup"],
    data: "shop",
    f: "cityOrders(min)",
    x: [
      "Return `{ city, orders }` for every city whose customers placed **at least `min` orders** in all, most orders first; ties A to Z by city.",
    ],
    sol: `function cityOrders(min) {
  return db.orders
    .aggregate([
      { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "who" } },
      { $unwind: "$who" },
      { $group: { _id: "$who.city", orders: { $sum: 1 } } },
      { $match: { orders: { $gte: min } } },
      { $sort: { orders: -1, _id: 1 } },
      { $project: { _id: 0, city: "$_id", orders: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[1], [5]],
    h: [
      "Join each order to its customer with `$lookup`.",
      "Group by the customer's city.",
      "Sort by the count descending, then the city.",
    ],
    m: ["Counting customers instead of orders"],
  },
  {
    s: "never-had-status",
    t: "Never had that status",
    d: "hard",
    g: ["find", "distinct"],
    data: "shop",
    f: "neverHad(status)",
    x: [
      "Return the names of the customers who have **no order** with the given `status`, A to Z. A customer with no orders at all counts.",
    ],
    sol: `function neverHad(status) {
  const have = db.orders.distinct("customerId", { status });
  return db.customers.find({ _id: { $nin: have } }).sort({ name: 1 }).toArray().map((c) => c.name);
}`,
    ex: [["cancelled"]],
    hid: [["shipped"], ["paid"]],
    h: [
      '`distinct("customerId", { status })` lists the customers who did.',
      '`$nin` means "not in".',
      "Sort the remaining customers by name.",
    ],
    m: ["Forgetting customers with no orders at all"],
  },
  {
    s: "revenue-by-sku",
    t: "Revenue by sku",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "shop",
    f: "revenue(top)",
    x: [
      "Looking only at **paid** orders, work out each sku's revenue: the sum of `qty * price` over its lines. Return the best `top` as `{ sku, revenue }`, biggest first; ties A to Z.",
    ],
    sol: `function revenue(top) {
  return db.orders
    .aggregate([
      { $match: { status: "paid" } },
      { $unwind: "$items" },
      { $group: { _id: "$items.sku", revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } } } },
      { $sort: { revenue: -1, _id: 1 } },
      { $limit: top },
      { $project: { _id: 0, sku: "$_id", revenue: 1 } }
    ])
    .toArray();
}`,
    ex: [[2]],
    hid: [[1], [5]],
    h: [
      "Unwind the lines, then multiply `qty` by `price` inside `$sum`.",
      '`{ $sum: { $multiply: ["$items.qty", "$items.price"] } }`',
      "Sort, then `$limit`.",
    ],
    m: ["Adding up qty only"],
  },
  {
    s: "line-totals",
    t: "Totals of each line",
    d: "medium",
    g: ["aggregate", "project"],
    data: "shop",
    f: "lineTotals(orderId)",
    x: [
      "Return `{ sku, total }` for every line of the order, where `total` is `qty * price`, in the order of the lines. A missing order gives an empty list.",
    ],
    sol: `function lineTotals(orderId) {
  return db.orders
    .aggregate([
      { $match: { _id: orderId } },
      { $unwind: "$items" },
      { $project: { _id: 0, sku: "$items.sku", total: { $multiply: ["$items.qty", "$items.price"] } } }
    ])
    .toArray();
}`,
    ex: [[7]],
    hid: [[1], [99]],
    h: [
      "Match the order, unwind its lines.",
      "`$project` can compute a new field with `$multiply`.",
      'Rename with `sku: "$items.sku"`.',
    ],
    m: ["Returning the order's amount for each line"],
  },
  {
    s: "cancel-order",
    t: "Cancel an order",
    d: "hard",
    g: ["update", "atomic"],
    data: "shop",
    f: "cancel(orderId)",
    x: [
      "Cancel an order, unless it has already **shipped**. Return `{ ok: true }` when it is now cancelled by this call, or `{ ok: false }` when there is no such order, it shipped, or it was already cancelled. Do it with a single update.",
    ],
    sol: `function cancel(orderId) {
  const result = db.orders.updateOne(
    { _id: orderId, status: { $in: ["paid"] } },
    { $set: { status: "cancelled" } }
  );
  return { ok: result.modifiedCount === 1 };
}`,
    ex: [[1]],
    hid: [[3], [99], [1], [5]],
    h: [
      "Put the allowed status in the filter, so the update only matches then.",
      "Only a `paid` order can be cancelled here.",
      "`modifiedCount === 1` tells you it worked.",
    ],
    m: ["Reading the status first and updating afterwards"],
  },
  {
    s: "add-line",
    t: "Add a line to an order",
    d: "hard",
    g: ["update", "push"],
    data: "shop",
    f: "addLine(orderId, sku, qty, price)",
    x: [
      "Add the line `{ sku, qty, price }` to the order's `items` and raise its `amount` by `qty * price` in the **same update**. Return the new `amount`, or `null` if there is no such order.",
    ],
    sol: `function addLine(orderId, sku, qty, price) {
  const after = db.orders.findOneAndUpdate(
    { _id: orderId },
    { $push: { items: { sku, qty, price } }, $inc: { amount: qty * price } },
    { returnDocument: "after" }
  );
  return after ? after.amount : null;
}`,
    ex: [[3, "BAG", 1, 400]],
    hid: [
      [3, "PEN", 5, 10],
      [99, "PEN", 1, 10],
    ],
    h: [
      "`$push` adds to a list and `$inc` adds to a number; one update can have both.",
      '`findOneAndUpdate` with `returnDocument: "after"` returns the order as it is now.',
      "No match gives `null`.",
    ],
    m: ["Two separate updates: one can succeed without the other"],
  },
  {
    s: "promote-vips",
    t: "Make big spenders VIP",
    d: "hard",
    g: ["update", "aggregate"],
    data: "shop",
    f: "markVips(min)",
    x: [
      "Every customer whose **paid** orders add up to at least `min` becomes a VIP (`vip: true`). Nobody loses VIP status. Return the names of all VIPs afterwards, A to Z.",
    ],
    sol: `function markVips(min) {
  const rich = db.orders
    .aggregate([
      { $match: { status: "paid" } },
      { $group: { _id: "$customerId", total: { $sum: "$amount" } } },
      { $match: { total: { $gte: min } } }
    ])
    .toArray()
    .map((row) => row._id);
  db.customers.updateMany({ _id: { $in: rich } }, { $set: { vip: true } });
  return db.customers.find({ vip: true }).sort({ name: 1 }).toArray().map((c) => c.name);
}`,
    ex: [[2000]],
    hid: [[1000], [100]],
    h: [
      "Find the ids of the big spenders with a group and a match.",
      "Then `updateMany` those ids.",
      "Read the VIPs back at the end.",
    ],
    m: ["Setting vip to false for everybody else"],
  },
  {
    s: "first-order",
    t: "First order of a customer",
    d: "medium",
    g: ["find", "sort"],
    data: "shop",
    f: "firstOrder(name)",
    x: [
      "Return the id of the customer's order with the **smallest id**, or `null` if they have no orders or do not exist.",
    ],
    sol: `function firstOrder(name) {
  const customer = db.customers.findOne({ name });
  if (!customer) return null;
  const first = db.orders.find({ customerId: customer._id }).sort({ _id: 1 }).limit(1).toArray();
  return first.length ? first[0]._id : null;
}`,
    ex: [["Chetan"]],
    hid: [["Dia"], ["Anil"], ["Nobody"]],
    h: [
      "Look up the customer, then sort their orders by `_id`.",
      "`limit(1).toArray()` gives a list with at most one order.",
      "Return `null` when the list is empty.",
    ],
    m: ["Taking the last order instead of the first"],
  },
  {
    s: "orders-with-lines",
    t: "Orders with many lines",
    d: "medium",
    g: ["find", "size"],
    data: "shop",
    f: "withLines(n)",
    x: [
      "Return the ids of the orders that have **at least `n` lines** in `items`, smallest id first.",
    ],
    sol: `function withLines(n) {
  return db.orders
    .find({ $expr: { $gte: [{ $size: "$items" }, n] } })
    .sort({ _id: 1 })
    .toArray()
    .map((o) => o._id);
}`,
    ex: [[2]],
    hid: [[1], [3]],
    h: [
      "`$size` gives the length of a list, inside `$expr`.",
      '`{ $expr: { $gte: [{ $size: "$items" }, n] } }`',
      "Sort by id.",
    ],
    m: ["Using { items: { $size: n } }, which matches only exactly n lines"],
  },
  {
    s: "city-average",
    t: "Average order in a city",
    d: "hard",
    g: ["aggregate", "lookup"],
    data: "shop",
    f: "cityAverage(city)",
    x: [
      "Return the average `amount` of the **non-cancelled** orders placed by customers who live in `city`, rounded to one decimal. Return `null` when there are none.",
    ],
    sol: `function cityAverage(city) {
  const ids = db.customers.find({ city }).toArray().map((c) => c._id);
  const [row] = db.orders
    .aggregate([
      { $match: { customerId: { $in: ids }, status: { $ne: "cancelled" } } },
      { $group: { _id: null, avg: { $avg: "$amount" } } }
    ])
    .toArray();
  return row ? Math.round(row.avg * 10) / 10 : null;
}`,
    ex: [["Mumbai"]],
    hid: [["Pune"], ["Kochi"], ["Goa"]],
    h: [
      "Find the ids of the customers in the city.",
      "Match their orders that are not cancelled, then group with `$avg`.",
      "No orders means no group.",
    ],
    m: ["Averaging cancelled orders too"],
  },
  {
    s: "delete-status",
    t: "Clear out a status",
    d: "medium",
    g: ["delete"],
    data: "shop",
    f: "clear(status)",
    x: [
      "Delete every order with the given `status`. Return the ids of the orders that are **left**, smallest first.",
    ],
    sol: `function clear(status) {
  db.orders.deleteMany({ status });
  return db.orders.find().sort({ _id: 1 }).toArray().map((o) => o._id);
}`,
    ex: [["cancelled"]],
    hid: [["shipped"], ["nothing"]],
    h: ["`deleteMany({ status })` removes every match.", "Then read what is left.", "Sort by id."],
    m: ["Using deleteOne"],
  },
];
