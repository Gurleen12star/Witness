export const CATALOG = [
  {
    s: "cheaper-than",
    t: "Cheaper than",
    d: "easy",
    g: ["find", "operators", "sort"],
    data: "catalog",
    f: "cheaperThan(max)",
    x: ["Return the names of the products that cost **less than** `max`, cheapest first."],
    sol: `function cheaperThan(max) {
  return db.products.find({ price: { $lt: max } }).sort({ price: 1 }).toArray().map((p) => p.name);
}`,
    ex: [[250]],
    hid: [[20], [100000], [60]],
    h: ["`$lt` is strictly less.", "Sort by price ascending.", "Map to names."],
    m: ["Using $lte"],
  },
  {
    s: "in-stock",
    t: "In stock",
    d: "easy",
    g: ["find", "operators"],
    data: "catalog",
    f: "inStock(min)",
    x: [
      "Return the names of the products with **at least `min`** in stock, A to Z. (With `min` 1 that is every product that is not sold out.)",
    ],
    sol: `function inStock(min) {
  return db.products.find({ stock: { $gte: min } }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [[1]],
    hid: [[100], [0], [7]],
    h: ["`$gte` on `stock`.", "Sort by name.", "Map to names."],
    m: ["Using $gt for min"],
  },
  {
    s: "tagged",
    t: "A tag, cheapest first",
    d: "easy",
    g: ["find", "arrays", "sort"],
    data: "catalog",
    f: "tagged(tag)",
    x: ["Return the names of the products with the tag `tag`, cheapest first."],
    sol: `function tagged(tag) {
  return db.products.find({ tags: tag }).sort({ price: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["gift"]],
    hid: [["travel"], ["toys"]],
    h: ["Match a list field against one value.", "Sort by price.", "Map to names."],
    m: ["Sorting by name"],
  },
  {
    s: "tagged-both",
    t: "Two tags",
    d: "medium",
    g: ["find", "arrays"],
    data: "catalog",
    f: "taggedBoth(a, b)",
    x: ["Return the names of products tagged with **both** `a` and `b`, A to Z."],
    sol: `function taggedBoth(a, b) {
  return db.products.find({ tags: { $all: [a, b] } }).sort({ name: 1 }).toArray().map((p) => p.name);
}`,
    ex: [["school", "paper"]],
    hid: [
      ["gift", "home"],
      ["office", "travel"],
      ["travel", "school"],
    ],
    h: [
      "One operator matches every value in a list.",
      "`{ tags: { $all: [a, b] } }`",
      "Sort by name.",
    ],
    m: ["Using $in"],
  },
  {
    s: "price-band",
    t: "A price band",
    d: "medium",
    g: ["find", "operators", "sort"],
    data: "catalog",
    f: "priceBand(low, high)",
    x: [
      "Return the names of products priced from `low` to `high` (both included), cheapest first.",
    ],
    sol: `function priceBand(low, high) {
  return db.products.find({ price: { $gte: low, $lte: high } }).sort({ price: 1 }).toArray().map((p) => p.name);
}`,
    ex: [[200, 900]],
    hid: [
      [0, 60],
      [2100, 2100],
      [5000, 6000],
    ],
    h: ["Two conditions on `price`.", "`$gte` and `$lte`.", "Sort ascending."],
    m: ["Using strict comparisons"],
  },
  {
    s: "by-colour",
    t: "By colour",
    d: "medium",
    g: ["find", "embedded"],
    data: "catalog",
    f: "ofColour(colour)",
    x: ["Return the `sku` of every product whose `specs.colour` is `colour`, A to Z."],
    sol: `function ofColour(colour) {
  return db.products.find({ "specs.colour": colour }).sort({ sku: 1 }).toArray().map((p) => p.sku);
}`,
    ex: [["black"]],
    hid: [["blue"], ["pink"]],
    h: ["Dot notation reaches into `specs`.", '`{ "specs.colour": colour }`', "Sort by sku."],
    m: ["Matching { specs: { colour } }, which needs the exact whole object"],
  },
  {
    s: "heaviest",
    t: "The heaviest",
    d: "medium",
    g: ["find", "embedded", "sort"],
    data: "catalog",
    f: "heaviest(n)",
    x: [
      "Return the names of the `n` heaviest products (`specs.weightG`), heaviest first. Return an empty list for `n` of 0.",
    ],
    sol: `function heaviest(n) {
  if (n <= 0) return [];
  return db.products.find().sort({ "specs.weightG": -1 }).limit(n).toArray().map((p) => p.name);
}`,
    ex: [[3]],
    hid: [[1], [0], [10]],
    h: [
      'Sort on the embedded field `"specs.weightG"`.',
      "Remember `limit(0)` means no limit.",
      "Map to names.",
    ],
    m: ["Sorting on a name that does not exist"],
  },
  {
    s: "stock-value",
    t: "The value of the stock",
    d: "hard",
    g: ["aggregate", "sum"],
    data: "catalog",
    f: "stockValue(tag)",
    x: [
      "For the products with tag `tag`, return the total of `price * stock`. A tag nobody uses gives 0.",
    ],
    sol: `function stockValue(tag) {
  const [row] = db.products
    .aggregate([
      { $match: { tags: tag } },
      { $group: { _id: null, value: { $sum: { $multiply: ["$price", "$stock"] } } } }
    ])
    .toArray();
  return row ? row.value : 0;
}`,
    ex: [["gift"]],
    hid: [["travel"], ["school"], ["toys"]],
    h: [
      "`$multiply` inside `$sum` works out each product's value.",
      "Group everything with `_id: null`.",
      "No match means no group.",
    ],
    m: ["Adding prices and stocks separately, then multiplying"],
  },
  {
    s: "low-stock",
    t: "Running low",
    d: "medium",
    g: ["find", "projection", "sort"],
    data: "catalog",
    f: "lowStock(limit)",
    x: [
      "Return `{ sku, stock }` for the products with **fewer than `limit`** in stock, lowest stock first; ties A to Z by sku.",
    ],
    sol: `function lowStock(limit) {
  return db.products.find({ stock: { $lt: limit } }, { _id: 0, sku: 1, stock: 1 }).sort({ stock: 1, sku: 1 }).toArray();
}`,
    ex: [[20]],
    hid: [[1], [10], [0]],
    h: [
      "Filter with `$lt`, project `sku` and `stock`.",
      "Sort by stock, then sku.",
      "Hide the _id.",
    ],
    m: ["Returning the _id as well"],
  },
  {
    s: "restock",
    t: "Restock",
    d: "medium",
    g: ["update", "inc"],
    data: "catalog",
    f: "restock(sku, qty)",
    x: [
      "Add `qty` to the stock of the product `sku`. Return its new stock, or `null` if there is no such product.",
    ],
    sol: `function restock(sku, qty) {
  const after = db.products.findOneAndUpdate({ sku }, { $inc: { stock: qty } }, { returnDocument: "after" });
  return after ? after.stock : null;
}`,
    ex: [["MUG-1", 12]],
    hid: [
      ["MUG-1", 3],
      ["NOPE", 1],
      ["PEN-1", 0],
    ],
    h: [
      "`$inc` adds.",
      '`findOneAndUpdate` with `returnDocument: "after"`.',
      "Missing sku gives `null`.",
    ],
    m: ["Reading the stock first and writing it back"],
  },
  {
    s: "sell-item",
    t: "Sell without overselling",
    d: "hard",
    g: ["update", "atomic"],
    data: "catalog",
    f: "sell(sku, qty)",
    x: [
      "Sell `qty` of `sku`. If there is enough stock, take it away and return `{ ok: true, left: <stock now> }`. Otherwise (not enough, or no such product) change nothing and return `{ ok: false }`. Use one atomic update.",
    ],
    sol: `function sell(sku, qty) {
  const after = db.products.findOneAndUpdate(
    { sku, stock: { $gte: qty } },
    { $inc: { stock: -qty } },
    { returnDocument: "after" }
  );
  return after ? { ok: true, left: after.stock } : { ok: false };
}`,
    ex: [
      ["BAG-2", 4],
      ["BAG-2", 4],
    ],
    hid: [
      ["BAG-2", 2],
      ["MUG-1", 1],
      ["NOPE", 1],
    ],
    h: [
      "Put the stock test in the filter.",
      "`$inc: { stock: -qty }`",
      "No match means not enough.",
    ],
    m: ["Checking the stock in JavaScript first"],
  },
  {
    s: "mark-down",
    t: "A price cut",
    d: "medium",
    g: ["update", "inc"],
    data: "catalog",
    f: "markDown(tag, amount)",
    x: [
      "Lower the price of every product with the tag `tag` by `amount`. Return `{ sku, price }` for the products with that tag afterwards, A to Z by sku.",
    ],
    sol: `function markDown(tag, amount) {
  db.products.updateMany({ tags: tag }, { $inc: { price: -amount } });
  return db.products.find({ tags: tag }, { _id: 0, sku: 1, price: 1 }).sort({ sku: 1 }).toArray();
}`,
    ex: [["gift", 50]],
    hid: [
      ["paper", 10],
      ["toys", 5],
    ],
    h: [
      "`updateMany` and `$inc` with a negative number.",
      "Read the products back with a projection.",
      "Sort by sku.",
    ],
    m: ["Changing only the first matching product"],
  },
  {
    s: "tag-counts",
    t: "Tag counts",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "catalog",
    f: "tagCounts(min)",
    x: [
      "Return `{ tag, products }` for every tag used by **at least `min`** products, most first; ties A to Z by tag.",
    ],
    sol: `function tagCounts(min) {
  return db.products
    .aggregate([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", products: { $sum: 1 } } },
      { $match: { products: { $gte: min } } },
      { $sort: { products: -1, _id: 1 } },
      { $project: { _id: 0, tag: "$_id", products: 1 } }
    ])
    .toArray();
}`,
    ex: [[4]],
    hid: [[3], [2], [20]],
    h: ["Unwind the tags.", "Group by tag.", "Filter, sort and rename."],
    m: ["Grouping by the whole tags list"],
  },
  {
    s: "cheapest-tagged",
    t: "Cheapest with a tag",
    d: "medium",
    g: ["find", "sort", "limit"],
    data: "catalog",
    f: "cheapest(tag)",
    x: ["Return the name of the cheapest product with the tag `tag`, or `null` if there is none."],
    sol: `function cheapest(tag) {
  const [first] = db.products.find({ tags: tag }).sort({ price: 1 }).limit(1).toArray();
  return first ? first.name : null;
}`,
    ex: [["gift"]],
    hid: [["travel"], ["toys"], ["school"]],
    h: [
      "Sort by price ascending and keep one.",
      "`toArray()` then take the first element.",
      "An empty list gives `null`.",
    ],
    m: ["Taking the most expensive"],
  },
];

export const BLOG = [
  {
    s: "by-author",
    t: "An author's posts",
    d: "easy",
    g: ["find", "sort"],
    data: "blog",
    f: "byAuthor(name)",
    x: ["Return the titles of the posts written by `name`, A to Z."],
    sol: `function byAuthor(name) {
  return db.posts.find({ author: name }).sort({ title: 1 }).toArray().map((p) => p.title);
}`,
    ex: [["Asha"]],
    hid: [["Divya"], ["Nobody"]],
    h: ["Match on `author`.", "Sort by title.", "Map to titles."],
    m: ["Not sorting"],
  },
  {
    s: "with-tag",
    t: "Posts with a tag",
    d: "easy",
    g: ["find", "arrays", "sort"],
    data: "blog",
    f: "withTag(tag)",
    x: ["Return the titles of the posts that have the tag `tag`, most viewed first."],
    sol: `function withTag(tag) {
  return db.posts.find({ tags: tag }).sort({ views: -1 }).toArray().map((p) => p.title);
}`,
    ex: [["db"]],
    hid: [["design"], ["ops"], ["go"]],
    h: ["Match a list field against one value.", "Sort by `views` descending.", "Map to titles."],
    m: ["Sorting by views ascending"],
  },
  {
    s: "popular-posts",
    t: "Popular posts",
    d: "easy",
    g: ["find", "operators"],
    data: "blog",
    f: "popular(minViews)",
    x: ["Return the titles of posts with **at least `minViews`** views, most viewed first."],
    sol: `function popular(minViews) {
  return db.posts.find({ views: { $gte: minViews } }).sort({ views: -1 }).toArray().map((p) => p.title);
}`,
    ex: [[150]],
    hid: [[300], [0], [1000]],
    h: ["`$gte` on `views`.", "Sort descending.", "Map to titles."],
    m: ["Using $gt"],
  },
  {
    s: "comment-count",
    t: "How many comments",
    d: "medium",
    g: ["find", "arrays"],
    data: "blog",
    f: "commentCount(id)",
    x: ["Return how many comments the post `id` has, or `null` if there is no such post."],
    sol: `function commentCount(id) {
  const post = db.posts.findOne({ _id: id });
  return post ? post.comments.length : null;
}`,
    ex: [[2]],
    hid: [[3], [99], [1]],
    h: [
      "Find the post, then the length of its `comments` list.",
      "A missing post gives `null`.",
      "An empty list has length 0.",
    ],
    m: ["Returning 0 for a missing post"],
  },
  {
    s: "commenters",
    t: "Who commented",
    d: "medium",
    g: ["find", "arrays"],
    data: "blog",
    f: "commenters(id)",
    x: [
      "Return the names of the people who commented on the post `id`, A to Z, each name once. A missing post gives an empty list.",
    ],
    sol: `function commenters(id) {
  const post = db.posts.findOne({ _id: id });
  if (!post) return [];
  return [...new Set(post.comments.map((c) => c.by))].sort();
}`,
    ex: [[2]],
    hid: [[5], [3], [99]],
    h: ["Read the `by` of each comment.", "A `Set` removes repeats.", "`sort()` puts them A to Z."],
    m: ["Listing a person once for each comment"],
  },
  {
    s: "most-liked",
    t: "The most liked comment",
    d: "hard",
    g: ["find", "arrays"],
    data: "blog",
    f: "mostLiked(id)",
    x: [
      "Return the `text` of the comment with the most `likes` on the post `id` (ties: the first one). Return `null` if the post has no comments or does not exist.",
    ],
    sol: `function mostLiked(id) {
  const post = db.posts.findOne({ _id: id });
  if (!post || !post.comments.length) return null;
  let best = post.comments[0];
  for (const comment of post.comments) if (comment.likes > best.likes) best = comment;
  return best.text;
}`,
    ex: [[2]],
    hid: [[1], [3], [99], [5]],
    h: [
      "Read the post and loop through its comments.",
      "Keep the one with the most likes so far.",
      "Empty or missing gives `null`.",
    ],
    m: ["Returning the number of likes instead of the text"],
  },
  {
    s: "uncommented",
    t: "Nobody commented",
    d: "medium",
    g: ["find", "arrays"],
    data: "blog",
    f: "uncommented(author)",
    x: ["Return the titles of `author`'s posts that have **no comments**, A to Z."],
    sol: `function uncommented(author) {
  return db.posts
    .find({ author, comments: { $size: 0 } })
    .sort({ title: 1 })
    .toArray()
    .map((p) => p.title);
}`,
    ex: [["Asha"]],
    hid: [["Divya"], ["Karan"], ["Nobody"]],
    h: ["`$size: 0` matches an empty list.", "Combine it with the author.", "Sort by title."],
    m: ["Testing { comments: null }, which does not match an empty list"],
  },
  {
    s: "author-likes",
    t: "Likes an author earned",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "blog",
    f: "likesFor(author)",
    x: [
      "Return the total `likes` on all comments of all posts by `author`. An author with no comments gives 0.",
    ],
    sol: `function likesFor(author) {
  const [row] = db.posts
    .aggregate([
      { $match: { author } },
      { $unwind: "$comments" },
      { $group: { _id: null, likes: { $sum: "$comments.likes" } } }
    ])
    .toArray();
  return row ? row.likes : 0;
}`,
    ex: [["Asha"]],
    hid: [["Ravi"], ["Divya"], ["Nobody"]],
    h: [
      "Unwind the comments of the author's posts.",
      "Sum their likes in a group.",
      "An author with no comments leaves no group.",
    ],
    m: ["Adding the views"],
  },
  {
    s: "tag-cloud",
    t: "A tag cloud",
    d: "hard",
    g: ["aggregate", "unwind"],
    data: "blog",
    f: "tagCloud(min)",
    x: [
      "Return `{ tag, posts }` for tags used on **at least `min`** posts, most first; ties A to Z by tag.",
    ],
    sol: `function tagCloud(min) {
  return db.posts
    .aggregate([
      { $unwind: "$tags" },
      { $group: { _id: "$tags", posts: { $sum: 1 } } },
      { $match: { posts: { $gte: min } } },
      { $sort: { posts: -1, _id: 1 } },
      { $project: { _id: 0, tag: "$_id", posts: 1 } }
    ])
    .toArray();
}`,
    ex: [[2]],
    hid: [[1], [4], [9]],
    h: ["`$unwind` the tags.", "Group and count.", "Filter, sort, rename."],
    m: ["Not unwinding"],
  },
  {
    s: "add-comment",
    t: "Add a comment",
    d: "hard",
    g: ["update", "push"],
    data: "blog",
    f: "comment(id, by, text)",
    x: [
      "Add `{ by, text, likes: 0 }` to the end of the post's comments. Return how many comments the post has now, or `null` if there is no such post.",
    ],
    sol: `function comment(id, by, text) {
  const after = db.posts.findOneAndUpdate(
    { _id: id },
    { $push: { comments: { by, text, likes: 0 } } },
    { returnDocument: "after" }
  );
  return after ? after.comments.length : null;
}`,
    ex: [[3, "Meena", "First!"]],
    hid: [
      [3, "Ravi", "Second"],
      [99, "x", "y"],
      [6, "Asha", "Hi"],
    ],
    h: [
      "`$push` adds to the end of a list.",
      '`findOneAndUpdate` with `returnDocument: "after"` gives the new post.',
      "No post gives `null`.",
    ],
    m: ["Replacing the whole comments list with $set"],
  },
  {
    s: "tag-post",
    t: "Tag a post",
    d: "medium",
    g: ["update", "arrays"],
    data: "blog",
    f: "addTag(id, tag)",
    x: [
      "Add `tag` to the post's tags unless it already has it. Return the tags afterwards, or `null` for a missing post.",
    ],
    sol: `function addTag(id, tag) {
  const after = db.posts.findOneAndUpdate({ _id: id }, { $addToSet: { tags: tag } }, { returnDocument: "after" });
  return after ? after.tags : null;
}`,
    ex: [[3, "mongo"]],
    hid: [
      [3, "mongo"],
      [3, "db"],
      [99, "x"],
    ],
    h: ["`$addToSet`.", '`returnDocument: "after"`.', "Missing post is `null`."],
    m: ["Using $push"],
  },
  {
    s: "untag-post",
    t: "Remove a tag",
    d: "medium",
    g: ["update", "arrays"],
    data: "blog",
    f: "removeTag(id, tag)",
    x: [
      "Remove `tag` from the post's tags. Return the tags afterwards, or `null` for a missing post.",
    ],
    sol: `function removeTag(id, tag) {
  const after = db.posts.findOneAndUpdate({ _id: id }, { $pull: { tags: tag } }, { returnDocument: "after" });
  return after ? after.tags : null;
}`,
    ex: [[1, "intro"]],
    hid: [
      [1, "intro"],
      [2, "db"],
      [99, "x"],
    ],
    h: [
      "`$pull` removes matching values from a list.",
      '`returnDocument: "after"`.',
      "Missing post is `null`.",
    ],
    m: ["Using $pop, which removes the last item whatever it is"],
  },
  {
    s: "view-post",
    t: "Count a view",
    d: "medium",
    g: ["update", "inc"],
    data: "blog",
    f: "view(id)",
    x: [
      "Someone reads the post `id`: add 1 to its `views` and return the new number, or `null` if there is no such post.",
    ],
    sol: `function view(id) {
  const after = db.posts.findOneAndUpdate({ _id: id }, { $inc: { views: 1 } }, { returnDocument: "after" });
  return after ? after.views : null;
}`,
    ex: [[6], [6]],
    hid: [[2], [99]],
    h: ["`$inc` adds 1.", '`returnDocument: "after"`.', "Missing post gives `null`."],
    m: ["Reading views, adding in JavaScript and saving it back"],
  },
  {
    s: "commented-by",
    t: "Posts a person commented on",
    d: "hard",
    g: ["find", "arrays", "elemMatch"],
    data: "blog",
    f: "commentedBy(name)",
    x: ["Return the titles of posts where **someone called `name`** left a comment, A to Z."],
    sol: `function commentedBy(name) {
  return db.posts.find({ "comments.by": name }).sort({ title: 1 }).toArray().map((p) => p.title);
}`,
    ex: [["Ravi"]],
    hid: [["Asha"], ["Karan"], ["Nobody"]],
    h: [
      "A dotted name reaches into a list of embedded documents.",
      '`{ "comments.by": name }`',
      "Sort by title.",
    ],
    m: ["Searching the author field"],
  },
];
