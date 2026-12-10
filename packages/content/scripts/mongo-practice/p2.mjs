export const MOVIES = [
  {
    s: "by-director",
    t: "A director's films",
    d: "easy",
    g: ["find", "sort"],
    data: "movies",
    f: "byDirector(name)",
    x: ["Return the titles of the films by `name`, oldest first."],
    sol: `function byDirector(name) {
  return db.movies.find({ director: name }).sort({ year: 1 }).toArray().map((m) => m.title);
}`,
    ex: [["Leela Rao"]],
    hid: [["Tara Joshi"], ["Nobody"]],
    h: ["Match on the `director` field.", "Sort by `year`.", "Map to titles."],
    m: ["Sorting by title instead of year"],
  },
  {
    s: "in-genre",
    t: "Films of a genre",
    d: "easy",
    g: ["find", "arrays"],
    data: "movies",
    f: "inGenre(genre)",
    x: ["Return the titles of films whose `genres` list **contains** `genre`, oldest first."],
    sol: `function inGenre(genre) {
  return db.movies.find({ genres: genre }).sort({ year: 1 }).toArray().map((m) => m.title);
}`,
    ex: [["thriller"]],
    hid: [["family"], ["western"]],
    h: [
      "Matching a list field against one value finds lists that contain it.",
      "`{ genres: genre }`",
      "Sort by year.",
    ],
    m: [
      "Comparing the whole list: { genres: [genre] } only finds films with exactly that one genre",
    ],
  },
  {
    s: "both-genres",
    t: "Both genres at once",
    d: "medium",
    g: ["find", "arrays"],
    data: "movies",
    f: "bothGenres(a, b)",
    x: ["Return the titles of films that have **both** genres `a` and `b`, A to Z."],
    sol: `function bothGenres(a, b) {
  return db.movies.find({ genres: { $all: [a, b] } }).sort({ title: 1 }).toArray().map((m) => m.title);
}`,
    ex: [["thriller", "drama"]],
    hid: [
      ["action", "crime"],
      ["family", "comedy"],
      ["drama", "action"],
    ],
    h: ["`$all` requires every listed value.", "`{ genres: { $all: [a, b] } }`", "Sort by title."],
    m: ["Using $in, which accepts either genre"],
  },
  {
    s: "any-genre",
    t: "Any of these genres",
    d: "medium",
    g: ["find", "arrays"],
    data: "movies",
    f: "anyGenre(genres)",
    x: [
      "`genres` is a list of genres. Return the titles of films that have **at least one** of them, A to Z, each title once.",
    ],
    sol: `function anyGenre(genres) {
  return db.movies.find({ genres: { $in: genres } }).sort({ title: 1 }).toArray().map((m) => m.title);
}`,
    ex: [[["crime", "romance"]]],
    hid: [[["family"]], [[]], [["comedy", "action"]]],
    h: [
      "`$in` works on a list field too: it matches when any element is in your list.",
      "`{ genres: { $in: genres } }`",
      "A film matches once even if two genres match.",
    ],
    m: ["Using $all"],
  },
  {
    s: "years-between",
    t: "Films between two years",
    d: "easy",
    g: ["find", "operators"],
    data: "movies",
    f: "between(from, to)",
    x: [
      "Return the titles of films released from `from` to `to`, both years included, oldest first.",
    ],
    sol: `function between(from, to) {
  return db.movies.find({ year: { $gte: from, $lte: to } }).sort({ year: 1 }).toArray().map((m) => m.title);
}`,
    ex: [[2010, 2016]],
    hid: [
      [1990, 2000],
      [2023, 2023],
      [2030, 2040],
    ],
    h: [
      "Use `$gte` and `$lte` in one object.",
      "`{ year: { $gte: from, $lte: to } }`",
      "Sort by year.",
    ],
    m: ["Leaving out the final year with $lt"],
  },
  {
    s: "top-rated",
    t: "Top rated",
    d: "easy",
    g: ["find", "sort", "limit"],
    data: "movies",
    f: "topRated(n)",
    x: ["Return the titles of the `n` highest rated films, best first. Ties are broken A to Z."],
    sol: `function topRated(n) {
  return db.movies.find().sort({ rating: -1, title: 1 }).limit(n).toArray().map((m) => m.title);
}`,
    ex: [[3]],
    hid: [[1], [12], [0]],
    h: [
      "Sort by `rating: -1` first, then `title: 1`.",
      "`limit(n)` keeps the first n.",
      "`limit(0)` means no limit in MongoDB: handle n of 0 yourself.",
    ],
    m: ["Not handling limit(0), which returns everything"],
  },
  {
    s: "longest-films",
    t: "The longest films",
    d: "medium",
    g: ["find", "sort", "projection"],
    data: "movies",
    f: "longest(n)",
    x: [
      "Return `{ title, minutes }` for the `n` longest films, longest first. Return an empty list for `n` of 0.",
    ],
    sol: `function longest(n) {
  if (n <= 0) return [];
  return db.movies.find({}, { _id: 0, title: 1, minutes: 1 }).sort({ minutes: -1 }).limit(n).toArray();
}`,
    ex: [[2]],
    hid: [[4], [0]],
    h: [
      "The second argument of `find` is a projection.",
      "`{ _id: 0, title: 1, minutes: 1 }`",
      "Sort by minutes descending.",
    ],
    m: ["Leaving the _id in the answer"],
  },
  {
    s: "director-average",
    t: "A director's average rating",
    d: "medium",
    g: ["aggregate", "avg"],
    data: "movies",
    f: "directorAverage(name)",
    x: [
      "Return the average rating of the films by `name`, rounded to one decimal, or `null` when there are none.",
    ],
    sol: `function directorAverage(name) {
  const [row] = db.movies
    .aggregate([{ $match: { director: name } }, { $group: { _id: null, avg: { $avg: "$rating" } } }])
    .toArray();
  return row ? Math.round(row.avg * 10) / 10 : null;
}`,
    ex: [["Leela Rao"]],
    hid: [["Omar Dutt"], ["Nobody"]],
    h: [
      "Match the director, then group everything into one group.",
      '`$avg: "$rating"`',
      "Round with `Math.round(x * 10) / 10`.",
    ],
    m: ["Dividing by the wrong count"],
  },
  {
    s: "genre-counts",
    t: "How many films in each genre",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "movies",
    f: "genreCounts(min)",
    x: [
      "Return `{ genre, count }` for every genre with **at least `min` films**, most films first; ties A to Z by genre.",
    ],
    sol: `function genreCounts(min) {
  return db.movies
    .aggregate([
      { $unwind: "$genres" },
      { $group: { _id: "$genres", count: { $sum: 1 } } },
      { $match: { count: { $gte: min } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, genre: "$_id", count: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[2], [1], [9]],
    h: [
      "A film with two genres must count once for each: `$unwind` the list first.",
      "Then group by the genre.",
      "Sort by count descending, then genre.",
    ],
    m: ["Grouping without unwinding, which groups by the whole list"],
  },
  {
    s: "busy-directors",
    t: "Busy directors",
    d: "medium",
    g: ["aggregate", "group"],
    data: "movies",
    f: "directorsWith(min)",
    x: ["Return the names of directors who made **at least `min` films**, A to Z."],
    sol: `function directorsWith(min) {
  return db.movies
    .aggregate([
      { $group: { _id: "$director", n: { $sum: 1 } } },
      { $match: { n: { $gte: min } } },
      { $sort: { _id: 1 } }
    ])
    .toArray()
    .map((row) => row._id);
}`,
    ex: [[3]],
    hid: [[4], [1], [5]],
    h: [
      "Group by director and count.",
      "Keep the groups that are big enough.",
      "The director is the group's `_id`.",
    ],
    m: ["Counting genres instead of films"],
  },
  {
    s: "decade",
    t: "Films of a decade",
    d: "medium",
    g: ["find", "count", "operators"],
    data: "movies",
    f: "inDecade(decade)",
    x: [
      "`decade` is the first year of a decade, such as 2010. Return how many films were released in it (2010 to 2019).",
    ],
    sol: `function inDecade(decade) {
  return db.movies.countDocuments({ year: { $gte: decade, $lt: decade + 10 } });
}`,
    ex: [[2010]],
    hid: [[2000], [1990], [1950]],
    h: [
      "A decade is a range: from `decade` up to but not including `decade + 10`.",
      "`$gte` and `$lt` together.",
      "`countDocuments` counts.",
    ],
    m: ["Including the first year of the next decade"],
  },
  {
    s: "without-genre",
    t: "Without a genre",
    d: "medium",
    g: ["find", "arrays"],
    data: "movies",
    f: "without(genre)",
    x: ["Return the titles of the films whose genres do **not** include `genre`, A to Z."],
    sol: `function without(genre) {
  return db.movies.find({ genres: { $ne: genre } }).sort({ title: 1 }).toArray().map((m) => m.title);
}`,
    ex: [["drama"]],
    hid: [["thriller"], ["western"]],
    h: [
      "`$ne` on a list field means the list does not contain the value.",
      "`{ genres: { $ne: genre } }`",
      "Sort by title.",
    ],
    m: ["Using $nin with the wrong shape"],
  },
  {
    s: "short-and-good",
    t: "Short and good",
    d: "medium",
    g: ["find", "operators"],
    data: "movies",
    f: "shortAndGood(maxMinutes, minRating)",
    x: [
      "Return the titles of films that run **at most `maxMinutes`** and are rated **at least `minRating`**, A to Z.",
    ],
    sol: `function shortAndGood(maxMinutes, minRating) {
  return db.movies
    .find({ minutes: { $lte: maxMinutes }, rating: { $gte: minRating } })
    .sort({ title: 1 })
    .toArray()
    .map((m) => m.title);
}`,
    ex: [[125, 7.5]],
    hid: [
      [100, 7],
      [200, 8.5],
      [90, 9],
    ],
    h: [
      "Two fields, each with its own condition.",
      "`{ minutes: { $lte: ... }, rating: { $gte: ... } }`",
      "Sort by title.",
    ],
    m: ["Mixing up $lte and $gte"],
  },
  {
    s: "title-search",
    t: "Search the titles",
    d: "medium",
    g: ["find", "regex"],
    data: "movies",
    f: "search(text)",
    x: ["Return the titles that contain `text` anywhere, ignoring capitals, A to Z."],
    sol: `function search(text) {
  return db.movies.find({ title: { $regex: text, $options: "i" } }).sort({ title: 1 }).toArray().map((m) => m.title);
}`,
    ex: [["an"]],
    hid: [["RAIN"], ["zzz"], ["the"]],
    h: [
      '`$regex` matches a pattern; `$options: "i"` ignores capitals.',
      '`{ title: { $regex: text, $options: "i" } }`',
      "Sort by title.",
    ],
    m: ["A case-sensitive search"],
  },
  {
    s: "first-and-last",
    t: "First and last film",
    d: "hard",
    g: ["find", "sort"],
    data: "movies",
    f: "firstAndLast(name)",
    x: [
      "Return `{ first, last }`: the titles of the oldest and the newest film by `name`. Return `null` if the director has no films.",
    ],
    sol: `function firstAndLast(name) {
  const films = db.movies.find({ director: name }).sort({ year: 1 }).toArray();
  if (!films.length) return null;
  return { first: films[0].title, last: films[films.length - 1].title };
}`,
    ex: [["Leela Rao"]],
    hid: [["Sunil Mehra"], ["Nobody"]],
    h: [
      "Sort the director's films by year.",
      "The first is the oldest and the last is the newest.",
      "An empty list means `null`.",
    ],
    m: ["Assuming the director has at least one film"],
  },
  {
    s: "add-genre",
    t: "Tag a film",
    d: "hard",
    g: ["update", "arrays"],
    data: "movies",
    f: "addGenre(title, genre)",
    x: [
      "Add `genre` to the film's `genres` **unless it is already there**. Return the genres afterwards, or `null` if there is no film with that title.",
    ],
    sol: `function addGenre(title, genre) {
  const after = db.movies.findOneAndUpdate({ title }, { $addToSet: { genres: genre } }, { returnDocument: "after" });
  return after ? after.genres : null;
}`,
    ex: [["Iron Bridge", "drama"]],
    hid: [
      ["Iron Bridge", "drama"],
      ["Nobody", "x"],
      ["Zero Hour", "action"],
    ],
    h: [
      "`$addToSet` adds a value only if it is missing.",
      '`findOneAndUpdate` with `returnDocument: "after"` gives you the film.',
      "No film means `null`.",
    ],
    m: ["Using $push, which adds the genre twice"],
  },
];

export const STAFF = [
  {
    s: "in-department",
    t: "A department's people",
    d: "easy",
    g: ["find", "sort"],
    data: "staff",
    f: "inDept(dept)",
    x: ["Return the names of the staff in `dept`, A to Z."],
    sol: `function inDept(dept) {
  return db.staff.find({ dept }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["Tech"]],
    hid: [["HR"], ["Legal"]],
    h: ["Match on `dept`.", "Sort by name.", "Map to names."],
    m: ["Not sorting"],
  },
  {
    s: "payroll",
    t: "The payroll",
    d: "medium",
    g: ["aggregate", "sum"],
    data: "staff",
    f: "payroll(dept)",
    x: ["Return the total salary of the people in `dept`. A department with nobody gives 0."],
    sol: `function payroll(dept) {
  const [row] = db.staff
    .aggregate([{ $match: { dept } }, { $group: { _id: null, total: { $sum: "$salary" } } }])
    .toArray();
  return row ? row.total : 0;
}`,
    ex: [["Tech"]],
    hid: [["Ops"], ["Legal"], ["Sales"]],
    h: [
      "Match the department and group everything together.",
      '`$sum: "$salary"`',
      "No matches means no group.",
    ],
    m: ["Returning null for an empty department"],
  },
  {
    s: "earns-more",
    t: "Who earns more",
    d: "easy",
    g: ["find", "operators", "sort"],
    data: "staff",
    f: "earnsMore(amount)",
    x: ["Return the names of the people who earn **more than** `amount`, highest salary first."],
    sol: `function earnsMore(amount) {
  return db.staff.find({ salary: { $gt: amount } }).sort({ salary: -1 }).toArray().map((p) => p.name);
}`,
    ex: [[80000]],
    hid: [[50000], [95000]],
    h: ["`$gt` is strictly greater.", "Sort by salary descending.", "Map to names."],
    m: ["Using $gte, which includes someone who earns exactly that"],
  },
  {
    s: "has-skill",
    t: "Who knows it",
    d: "easy",
    g: ["find", "arrays"],
    data: "staff",
    f: "withSkill(skill)",
    x: ["Return the names of people whose `skills` list contains `skill`, A to Z."],
    sol: `function withSkill(skill) {
  return db.staff.find({ skills: skill }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["sql"]],
    hid: [["excel"], ["rust"]],
    h: ["Match a list field against one value.", "`{ skills: skill }`", "Sort by name."],
    m: ["Searching for the exact whole list"],
  },
  {
    s: "has-all-skills",
    t: "Who knows them all",
    d: "medium",
    g: ["find", "arrays"],
    data: "staff",
    f: "withAll(skills)",
    x: [
      "`skills` is a list. Return the names of the people who know **every** skill in it, A to Z. An empty list matches nobody.",
    ],
    sol: `function withAll(skills) {
  if (!skills.length) return [];
  return db.staff.find({ skills: { $all: skills } }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [[["js", "sql"]]],
    hid: [[["excel", "sql"]], [[]], [["python"]]],
    h: [
      "`$all` needs every value.",
      "An empty `$all` list matches everything in MongoDB, so check for it first.",
      "Sort by name.",
    ],
    m: ["Forgetting the empty list"],
  },
  {
    s: "in-city",
    t: "Where they live",
    d: "medium",
    g: ["find", "embedded"],
    data: "staff",
    f: "livingIn(city)",
    x: ["Return the names of people whose `address.city` is `city`, A to Z."],
    sol: `function livingIn(city) {
  return db.staff.find({ "address.city": city }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["Pune"]],
    hid: [["Delhi"], ["Goa"]],
    h: [
      "Reach inside an embedded document with a dotted name.",
      '`{ "address.city": city }`',
      "Sort by name.",
    ],
    m: ["Writing { address: { city } }, which needs the whole address to match"],
  },
  {
    s: "manager-of",
    t: "Who is the manager",
    d: "medium",
    g: ["find"],
    data: "staff",
    f: "managerOf(name)",
    x: [
      "Return the name of `name`'s manager, or `null` if the person has no manager or does not exist.",
    ],
    sol: `function managerOf(name) {
  const person = db.staff.findOne({ name });
  if (!person || person.managerId === null) return null;
  const boss = db.staff.findOne({ _id: person.managerId });
  return boss ? boss.name : null;
}`,
    ex: [["Tom"], ["Sara"]],
    hid: [["Yash"], ["Nobody"], ["Aman"]],
    h: [
      "Find the person first; their `managerId` points at another document.",
      "A `null` managerId means no manager.",
      "Look the manager up by `_id`.",
    ],
    m: ["Searching for the manager by name"],
  },
  {
    s: "direct-reports",
    t: "Direct reports",
    d: "medium",
    g: ["find"],
    data: "staff",
    f: "reports(name)",
    x: [
      "Return the names of the people who report directly to `name`, A to Z. A person with no reports, or one who does not exist, gives an empty list.",
    ],
    sol: `function reports(name) {
  const boss = db.staff.findOne({ name });
  if (!boss) return [];
  return db.staff.find({ managerId: boss._id }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["Wasim"]],
    hid: [["Sara"], ["Tom"], ["Nobody"]],
    h: [
      "Find the boss, then everyone whose `managerId` is the boss's `_id`.",
      "Handle a missing boss.",
      "Sort by name.",
    ],
    m: ["Including the boss's own record"],
  },
  {
    s: "top-pay-by-dept",
    t: "The top salary of each department",
    d: "hard",
    g: ["aggregate", "group"],
    data: "staff",
    f: "topPaid(min)",
    x: [
      "For every department whose **highest salary is at least `min`**, return `{ dept, name, salary }` of its best paid person. A to Z by department.",
    ],
    sol: `function topPaid(min) {
  return db.staff
    .aggregate([
      { $sort: { salary: -1, name: 1 } },
      { $group: { _id: "$dept", name: { $first: "$name" }, salary: { $first: "$salary" } } },
      { $match: { salary: { $gte: min } } },
      { $project: { _id: 0, dept: "$_id", name: 1, salary: 1 } },
      { $sort: { dept: 1 } }
    ])
    .toArray();
}`,
    ex: [[60000]],
    hid: [[0], [85000], [200000]],
    h: [
      "Sort first, then group and take the `$first` of each department.",
      "Match on the group's salary afterwards.",
      "Rename `_id` to `dept`.",
    ],
    m: ["Grouping before sorting"],
  },
  {
    s: "avg-by-dept",
    t: "Average pay by department",
    d: "hard",
    g: ["aggregate", "avg"],
    data: "staff",
    f: "avgPay(minPeople)",
    x: [
      "Return `{ dept, average }` for departments with **at least `minPeople`** people, where `average` is the average salary rounded to a whole number. A to Z by department.",
    ],
    sol: `function avgPay(minPeople) {
  return db.staff
    .aggregate([
      { $group: { _id: "$dept", people: { $sum: 1 }, avg: { $avg: "$salary" } } },
      { $match: { people: { $gte: minPeople } } },
      { $project: { _id: 0, dept: "$_id", average: { $round: ["$avg", 0] } } },
      { $sort: { dept: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[2], [1], [5]],
    h: [
      "Count and average in the same `$group`.",
      '`$round: ["$avg", 0]` rounds to a whole number.',
      "Filter groups with a second `$match`.",
    ],
    m: ["Rounding with Math.round after the pipeline but forgetting the sort"],
  },
  {
    s: "skill-counts",
    t: "Most common skills",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "staff",
    f: "commonSkills(n)",
    x: [
      "Return `{ skill, people }` for the `n` skills known by the most people, most first; ties A to Z by skill.",
    ],
    sol: `function commonSkills(n) {
  return db.staff
    .aggregate([
      { $unwind: "$skills" },
      { $group: { _id: "$skills", people: { $sum: 1 } } },
      { $sort: { people: -1, _id: 1 } },
      { $limit: n },
      { $project: { _id: 0, skill: "$_id", people: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[1], [10]],
    h: ["`$unwind` the skills list.", "Group by skill and count.", "Sort, limit, rename."],
    m: ["Counting people instead of skills"],
  },
  {
    s: "give-bonus",
    t: "A department bonus",
    d: "medium",
    g: ["update", "inc"],
    data: "staff",
    f: "bonus(dept, amount)",
    x: [
      "Add `amount` to the salary of everyone in `dept`. Return the department's total salary afterwards.",
    ],
    sol: `function bonus(dept, amount) {
  db.staff.updateMany({ dept }, { $inc: { salary: amount } });
  return db.staff.find({ dept }).toArray().reduce((sum, p) => sum + p.salary, 0);
}`,
    ex: [["Sales", 1000]],
    hid: [
      ["Sales", 500],
      ["Legal", 100],
    ],
    h: [
      "`updateMany` with `$inc`.",
      "Read the people back and add up their salaries.",
      "An empty department adds up to 0.",
    ],
    m: ["Using updateOne"],
  },
  {
    s: "learn-skill",
    t: "Learn a skill",
    d: "medium",
    g: ["update", "arrays"],
    data: "staff",
    f: "learn(name, skill)",
    x: [
      "Add `skill` to the person's skills, unless they already have it. Return their skills afterwards, or `null` if there is no such person.",
    ],
    sol: `function learn(name, skill) {
  const after = db.staff.findOneAndUpdate({ name }, { $addToSet: { skills: skill } }, { returnDocument: "after" });
  return after ? after.skills : null;
}`,
    ex: [["Sara", "python"]],
    hid: [
      ["Sara", "python"],
      ["Nobody", "x"],
      ["Tom", "sql"],
    ],
    h: [
      "`$addToSet` avoids duplicates.",
      '`returnDocument: "after"`',
      "Missing person gives `null`.",
    ],
    m: ["Using $push"],
  },
  {
    s: "move-city",
    t: "Moving house",
    d: "medium",
    g: ["update", "embedded"],
    data: "staff",
    f: "move(name, city, pin)",
    x: [
      "Change the person's address to `{ city, pin }`. Return the new address, or `null` if there is no such person.",
    ],
    sol: `function move(name, city, pin) {
  const after = db.staff.findOneAndUpdate(
    { name },
    { $set: { address: { city, pin } } },
    { returnDocument: "after" }
  );
  return after ? after.address : null;
}`,
    ex: [["Tom", "Mumbai", "400010"]],
    hid: [
      ["Nobody", "x", "1"],
      ["Uma", "Pune", "411009"],
    ],
    h: [
      "Set the whole `address` object.",
      "Or set `address.city` and `address.pin` separately.",
      "Return the field from the updated document.",
    ],
    m: ["Replacing the whole person with the address"],
  },
  {
    s: "no-manager",
    t: "No manager",
    d: "medium",
    g: ["find", "null"],
    data: "staff",
    f: "withoutManager(dept)",
    x: [
      "Return the names of the people in `dept` who have **no manager** (`managerId` is `null`), A to Z.",
    ],
    sol: `function withoutManager(dept) {
  return db.staff.find({ dept, managerId: null }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["Tech"]],
    hid: [["Ops"], ["Sales"], ["Legal"]],
    h: [
      "Match `managerId: null` along with the department.",
      "Sort by name.",
      "An unknown department gives an empty list.",
    ],
    m: ["Testing for an empty string"],
  },
  {
    s: "people-per-city",
    t: "People in each city",
    d: "hard",
    g: ["aggregate", "group"],
    data: "staff",
    f: "headcount(min)",
    x: [
      "Return `{ city, people }` for every city that has **at least `min` people**, most first; ties A to Z by city.",
    ],
    sol: `function headcount(min) {
  return db.staff
    .aggregate([
      { $group: { _id: "$address.city", people: { $sum: 1 } } },
      { $match: { people: { $gte: min } } },
      { $sort: { people: -1, _id: 1 } },
      { $project: { _id: 0, city: "$_id", people: 1 } }
    ])
    .toArray();
}`,
    ex: [[3]],
    hid: [[2], [1], [9]],
    h: [
      'Group by the embedded field `"$address.city"`.',
      "Count with `$sum: 1`.",
      "Sort by people descending, then city.",
    ],
    m: ["Grouping by the whole address"],
  },
];
