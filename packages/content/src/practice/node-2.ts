import type { Task } from "@witness/shared";
import { routeTask, type RouteSpec } from "./build.js";

export const BOOKS_DATA = `const books = [
  { id: 1, title: "Clean Code", author: "Robert Martin", year: 2008 },
  { id: 2, title: "The Pragmatic Programmer", author: "Andy Hunt", year: 1999 },
  { id: 3, title: "Refactoring", author: "Martin Fowler", year: 1999 },
  { id: 4, title: "Eloquent JavaScript", author: "Marijn Haverbeke", year: 2011 },
  { id: 5, title: "Clean Architecture", author: "Robert Martin", year: 2017 },
];`;

export const PRODUCTS_DATA = `const products = [
  { id: 1, name: "Notebook", price: 120 },
  { id: 2, name: "Backpack", price: 1500 },
  { id: 3, name: "Pen", price: 20 },
  { id: 4, name: "Calculator", price: 650 },
];`;

export const POSTS_DATA = `const posts = [
  { id: 1, text: "First day at college", likes: 0 },
  { id: 2, text: "Finished the HTML course", likes: 3 },
];`;

export const TODOS_DATA_2 = `const todos = [
  { id: 1, text: "Revise joins", done: false },
  { id: 2, text: "Push to GitHub", done: true },
  { id: 3, text: "Read about JWT", done: false },
];`;

type Row = Omit<RouteSpec, "text"> & { text: string };

const rows = (list: Row[]): Task[] =>
  list.map((row) => routeTask({ ...row, text: row.text.split("\n\n") }));

/** Node.js and Express practice, second set: more routes, parameters, bodies and status codes. */
export const nodePractice2: Task[] = rows([
  {
    slug: "about",
    title: "About the app",
    difficulty: "easy",
    tags: ["routes", "json"],
    text: 'Add `GET /about`, answering `{ "app": "Witness", "courses": 6 }`.',
    calls: [["GET", "/about", { status: 200, body: { app: "Witness", courses: 6 } }]],
    hints: [
      "One GET route.",
      "res.json sends an object.",
      'app.get("/about", (req, res) => res.json({ app: "Witness", courses: 6 }));',
    ],
  },
  {
    slug: "square",
    title: "Square a number",
    difficulty: "easy",
    tags: ["route parameters", "validation"],
    text: 'Add `GET /square/:n`, answering `{ "n": 4, "square": 16 }` for `/square/4`. If n isn\'t a number, answer 400 with `{ "error": "n must be a number" }`.',
    calls: [
      ["GET", "/square/4", { status: 200, body: { n: 4, square: 16 } }],
      ["GET", "/square/abc", { status: 400, body: { error: "n must be a number" } }],
    ],
    hints: [
      "The :n part arrives in req.params.n, as text.",
      "Number(text) is NaN when it isn't a number.",
      "const n = Number(req.params.n); check Number.isNaN(n).",
    ],
  },
  {
    slug: "echo",
    title: "Echo the body",
    difficulty: "easy",
    tags: ["post", "json bodies"],
    text: "Add `POST /echo`, which answers with exactly the JSON it was sent.",
    calls: [["POST", "/echo", { status: 200, body: { hello: "Witty" } }, { hello: "Witty" }]],
    hints: [
      "The JSON a client sends arrives in req.body.",
      "express.json() is already set up for you.",
      "res.json(req.body)",
    ],
  },
  {
    slug: "reverse-text",
    title: "Reverse some text",
    difficulty: "easy",
    tags: ["query strings", "strings", "validation"],
    text: 'Add `GET /reverse?text=abc`, answering `{ "reversed": "cba" }`. Without text, answer 400 with `{ "error": "text is required" }`.',
    calls: [
      ["GET", "/reverse?text=abc", { status: 200, body: { reversed: "cba" } }],
      ["GET", "/reverse", { status: 400, body: { error: "text is required" } }],
    ],
    hints: [
      "The text is in req.query.text.",
      "split, reverse, join reverses a string.",
      "Return the 400 early when there's no text.",
    ],
  },
  {
    slug: "count-books",
    title: "How many books?",
    difficulty: "easy",
    tags: ["arrays", "json"],
    given: BOOKS_DATA,
    text: 'Add `GET /books/count`, answering `{ "count": 5 }` with the number of books.',
    calls: [["GET", "/books/count", { status: 200, body: { count: 5 } }]],
    hints: ["Arrays know their own length.", "books.length", "res.json({ count: books.length })"],
  },
  {
    slug: "book-titles",
    title: "Titles A to Z",
    difficulty: "easy",
    tags: ["sorting", "arrays"],
    given: BOOKS_DATA,
    text: "Add `GET /books/titles`, answering an array of just the titles, in alphabetical order.",
    calls: [
      [
        "GET",
        "/books/titles",
        {
          status: 200,
          body: [
            "Clean Architecture",
            "Clean Code",
            "Eloquent JavaScript",
            "Refactoring",
            "The Pragmatic Programmer",
          ],
        },
      ],
    ],
    hints: [
      "map picks one field from each object.",
      "sort() sorts text alphabetically.",
      "books.map((b) => b.title).sort()",
    ],
  },
  {
    slug: "by-author",
    title: "Books by an author",
    difficulty: "medium",
    tags: ["route parameters", "arrays"],
    given: BOOKS_DATA,
    text: "Add `GET /authors/:name/books`, answering the titles of that author's books in the order they're listed. An author with no books gets an empty array.",
    calls: [
      [
        "GET",
        "/authors/Robert%20Martin/books",
        { status: 200, body: ["Clean Code", "Clean Architecture"] },
      ],
    ],
    hints: [
      "Express decodes %20 into a space for you.",
      "filter by author, then map to titles.",
      "books.filter((b) => b.author === req.params.name).map((b) => b.title)",
    ],
  },
  {
    slug: "cheapest",
    title: "The cheapest product",
    difficulty: "medium",
    tags: ["arrays", "json"],
    given: PRODUCTS_DATA,
    text: "Add `GET /products/cheapest`, answering the whole product with the lowest price.",
    calls: [
      ["GET", "/products/cheapest", { status: 200, body: { id: 3, name: "Pen", price: 20 } }],
    ],
    hints: [
      "Walk the products keeping the cheapest so far.",
      "reduce can do that in one line.",
      "products.reduce((a, b) => (b.price < a.price ? b : a))",
    ],
  },
  {
    slug: "price-range",
    title: "Between two prices",
    difficulty: "medium",
    tags: ["query strings", "arrays"],
    given: PRODUCTS_DATA,
    text: "Add `GET /products`. With `?min=100&max=1000` it answers the products priced from 100 to 1000, both included. Either limit can be left out; with neither, every product comes back.",
    calls: [
      [
        "GET",
        "/products?min=100&max=1000",
        {
          status: 200,
          body: [
            { id: 1, name: "Notebook", price: 120 },
            { id: 4, name: "Calculator", price: 650 },
          ],
        },
      ],
      [
        "GET",
        "/products?min=1000",
        { status: 200, body: [{ id: 2, name: "Backpack", price: 1500 }] },
      ],
    ],
    hints: [
      "Missing limits mean no limit.",
      "Use -Infinity and Infinity when a limit is missing.",
      "const min = req.query.min === undefined ? -Infinity : Number(req.query.min);",
    ],
  },
  {
    slug: "sort-products",
    title: "Sort by a field",
    difficulty: "medium",
    tags: ["sorting", "query strings", "validation"],
    given: PRODUCTS_DATA,
    text: 'Add `GET /products?sort=price` (cheapest first) and `?sort=name` (A to Z), answering the product names in that order. Any other sort answers 400 with `{ "error": "sort must be price or name" }`. Don\'t change the array itself.',
    calls: [
      [
        "GET",
        "/products?sort=price",
        { status: 200, body: ["Pen", "Notebook", "Calculator", "Backpack"] },
      ],
      [
        "GET",
        "/products?sort=colour",
        { status: 400, body: { error: "sort must be price or name" } },
      ],
    ],
    hints: [
      "Copy before sorting: [...products].",
      "Numbers sort with (a, b) => a.price - b.price; text with localeCompare.",
      "Then map to names.",
    ],
  },
  {
    slug: "books-page",
    title: "Pages of books",
    difficulty: "medium",
    tags: ["pagination", "query strings"],
    given: BOOKS_DATA,
    text: 'Add `GET /books?page=2&limit=2`, answering `{ "page": 2, "total": 5, "titles": [...] }` with that page\'s titles. page defaults to 1 and limit to 2.',
    calls: [
      [
        "GET",
        "/books?page=2&limit=2",
        {
          status: 200,
          body: { page: 2, total: 5, titles: ["Refactoring", "Eloquent JavaScript"] },
        },
      ],
    ],
    hints: [
      "Page p starts at (p - 1) × limit.",
      "slice(start, start + limit)",
      "Number(req.query.page ?? 1)",
    ],
  },
  {
    slug: "add-book",
    title: "Add a book",
    difficulty: "medium",
    tags: ["post", "validation", "status codes"],
    given: BOOKS_DATA,
    text: 'Add `POST /books` taking `{ "title", "author" }`. It adds the book with the next id (one more than the largest) and answers 201 with the new book. Without a title or author, answer 400 with `{ "error": "title and author are required" }`.',
    calls: [
      [
        "POST",
        "/books",
        { status: 201, body: { id: 6, title: "You Don't Know JS", author: "Kyle Simpson" } },
        { title: "You Don't Know JS", author: "Kyle Simpson" },
      ],
      [
        "POST",
        "/books",
        { status: 400, body: { error: "title and author are required" } },
        { title: "No author" },
      ],
    ],
    hints: [
      "Created things answer 201.",
      "Math.max(...books.map((b) => b.id)) + 1 is the next id.",
      "Push the book, then res.status(201).json(book).",
    ],
  },
  {
    slug: "update-price",
    title: "Change a price",
    difficulty: "medium",
    tags: ["patch", "validation", "route parameters"],
    given: PRODUCTS_DATA,
    text: 'Add `PATCH /products/:id` taking `{ "price" }`, answering the updated product. Answer 404 `{ "error": "Product not found" }` for an unknown id, and 400 `{ "error": "price must be a positive number" }` unless price is a number above 0.',
    calls: [
      [
        "PATCH",
        "/products/3",
        { status: 200, body: { id: 3, name: "Pen", price: 25 } },
        { price: 25 },
      ],
      [
        "PATCH",
        "/products/3",
        { status: 400, body: { error: "price must be a positive number" } },
        { price: -5 },
      ],
    ],
    hints: [
      "Find the product first; 404 if it isn't there.",
      'typeof price === "number" && price > 0',
      "Change product.price and answer the product.",
    ],
  },
  {
    slug: "delete-book",
    title: "Remove a book",
    difficulty: "medium",
    tags: ["delete", "route parameters"],
    given: BOOKS_DATA,
    text: 'Add `DELETE /books/:id`, removing the book and answering `{ "deleted": "<its title>" }`, and `GET /books/count` answering `{ "count": N }`. Unknown ids answer 404 with `{ "error": "Book not found" }`.',
    calls: [
      ["DELETE", "/books/3", { status: 200, body: { deleted: "Refactoring" } }],
      ["DELETE", "/books/3", { status: 404, body: { error: "Book not found" } }],
    ],
    hints: [
      "findIndex gives the position or -1.",
      "splice(index, 1) removes it and gives it back in an array.",
      "const [book] = books.splice(index, 1);",
    ],
  },
  {
    slug: "not-found",
    title: "A JSON 404",
    difficulty: "medium",
    tags: ["status codes", "routes"],
    text: 'Add `GET /ping` answering `{ "pong": true }`. Every other request should answer 404 with `{ "error": "Not found" }` instead of Express\'s HTML page.',
    calls: [
      ["GET", "/ping", { status: 200, body: { pong: true } }],
      ["GET", "/nothing-here", { status: 404, body: { error: "Not found" } }],
    ],
    hints: [
      "Express tries routes in order.",
      "app.use with no path, after every route, catches the rest.",
      'app.use((req, res) => res.status(404).json({ error: "Not found" }));',
    ],
  },
  {
    slug: "word-lengths",
    title: "Word lengths",
    difficulty: "medium",
    tags: ["json bodies", "arrays", "validation"],
    text: 'Add `POST /lengths` taking `{ "words": ["hi", "there"] }` and answering `{ "lengths": [2, 5] }`. If words isn\'t an array, answer 400 with `{ "error": "words must be an array" }`.',
    calls: [
      ["POST", "/lengths", { status: 200, body: { lengths: [2, 5] } }, { words: ["hi", "there"] }],
      [
        "POST",
        "/lengths",
        { status: 400, body: { error: "words must be an array" } },
        { words: "hi" },
      ],
    ],
    hints: [
      "Array.isArray tells you if something is an array.",
      "map each word to its length.",
      "res.json({ lengths: words.map((w) => w.length) })",
    ],
  },
  {
    slug: "top-books",
    title: "Newest books",
    difficulty: "medium",
    tags: ["sorting", "query strings"],
    given: BOOKS_DATA,
    text: "Add `GET /books/newest?n=2`, answering the titles of the n most recent books, newest first. n defaults to 3.",
    calls: [
      [
        "GET",
        "/books/newest?n=2",
        { status: 200, body: ["Clean Architecture", "Eloquent JavaScript"] },
      ],
    ],
    hints: [
      "Sort a copy by year, highest first.",
      "slice(0, n) keeps the first n.",
      "Number(req.query.n ?? 3)",
    ],
  },
  {
    slug: "count-vowels",
    title: "Count the vowels",
    difficulty: "easy",
    tags: ["strings", "json bodies"],
    text: 'Add `POST /vowels` taking `{ "text": "Witness" }` and answering `{ "count": 2 }`: how many of a, e, i, o, u it has, in either case.',
    calls: [["POST", "/vowels", { status: 200, body: { count: 2 } }, { text: "Witness" }]],
    hints: [
      "Lower-case the text first.",
      "match(/[aeiou]/g) finds every vowel, or null if none.",
      "(text.toLowerCase().match(/[aeiou]/g) ?? []).length",
    ],
  },
  {
    slug: "palindrome",
    title: "Palindrome check",
    difficulty: "easy",
    tags: ["strings", "route parameters"],
    text: 'Add `GET /palindrome/:word`, answering `{ "word": "level", "palindrome": true }`. Ignore case.',
    calls: [
      ["GET", "/palindrome/level", { status: 200, body: { word: "level", palindrome: true } }],
      ["GET", "/palindrome/witty", { status: 200, body: { word: "witty", palindrome: false } }],
    ],
    hints: [
      "Compare the word with itself reversed.",
      "Lower-case both first.",
      'const w = word.toLowerCase(); w === [...w].reverse().join("")',
    ],
  },
  {
    slug: "cart-total",
    title: "Cart total",
    difficulty: "medium",
    tags: ["json bodies", "arrays", "validation"],
    text: 'Add `POST /cart/total` taking `{ "items": [{ "price": 120, "qty": 2 }] }` and answering `{ "total": 240 }`. If items isn\'t an array, answer 400 with `{ "error": "items must be an array" }`.',
    calls: [
      [
        "POST",
        "/cart/total",
        { status: 200, body: { total: 260 } },
        {
          items: [
            { price: 120, qty: 2 },
            { price: 20, qty: 1 },
          ],
        },
      ],
      ["POST", "/cart/total", { status: 400, body: { error: "items must be an array" } }, {}],
    ],
    hints: [
      "Each item adds price × qty.",
      "reduce adds them up, starting at 0.",
      "items.reduce((sum, i) => sum + i.price * i.qty, 0)",
    ],
  },
  {
    slug: "like-post",
    title: "Like a post",
    difficulty: "medium",
    tags: ["post", "route parameters", "status codes"],
    given: POSTS_DATA,
    text: 'Add `POST /posts/:id/like`, adding one like and answering `{ "id": 1, "likes": 1 }`. Unknown ids answer 404 with `{ "error": "Post not found" }`.',
    calls: [
      ["POST", "/posts/1/like", { status: 200, body: { id: 1, likes: 1 } }],
      ["POST", "/posts/7/like", { status: 404, body: { error: "Post not found" } }],
    ],
    hints: [
      "Find the post by Number(req.params.id).",
      "post.likes += 1 changes it for next time.",
      "Answer only id and likes.",
    ],
  },
  {
    slug: "unique-email",
    title: "One account per email",
    difficulty: "hard",
    tags: ["status codes", "validation", "post"],
    text: 'Keep an array of users. Add `POST /users` taking `{ "email" }`: it answers 201 with `{ "id": 1, "email": ... }` (ids count up from 1). An email already registered, in any case, answers 409 with `{ "error": "Email already registered" }`. A missing email answers 400 with `{ "error": "email is required" }`.',
    calls: [
      [
        "POST",
        "/users",
        { status: 201, body: { id: 1, email: "asha@college.in" } },
        { email: "asha@college.in" },
      ],
      [
        "POST",
        "/users",
        { status: 409, body: { error: "Email already registered" } },
        { email: "asha@college.in" },
      ],
    ],
    hints: [
      "409 Conflict means 'that already exists'.",
      "Compare emails in lower case.",
      "users.some((u) => u.email.toLowerCase() === email.toLowerCase())",
    ],
  },
  {
    slug: "all-done",
    title: "Mark everything done",
    difficulty: "medium",
    tags: ["patch", "arrays"],
    given: TODOS_DATA_2,
    text: 'Add `PATCH /todos` taking `{ "done": true }` (or false), setting every to-do\'s done to that value and answering the list. If done isn\'t true or false, answer 400 with `{ "error": "done must be true or false" }`.',
    calls: [
      [
        "PATCH",
        "/todos",
        {
          status: 200,
          body: [
            { id: 1, text: "Revise joins", done: true },
            { id: 2, text: "Push to GitHub", done: true },
            { id: 3, text: "Read about JWT", done: true },
          ],
        },
        { done: true },
      ],
      [
        "PATCH",
        "/todos",
        { status: 400, body: { error: "done must be true or false" } },
        { done: "yes" },
      ],
    ],
    hints: [
      'typeof done === "boolean" checks it.',
      "forEach can change each to-do.",
      "for (const todo of todos) todo.done = done;",
    ],
  },
  {
    slug: "search-books",
    title: "Search titles",
    difficulty: "medium",
    tags: ["query strings", "strings"],
    given: BOOKS_DATA,
    text: "Add `GET /books/search?q=clean`, answering the titles that contain q, ignoring case, in the order listed. Without q, answer an empty array.",
    calls: [
      ["GET", "/books/search?q=clean", { status: 200, body: ["Clean Code", "Clean Architecture"] }],
    ],
    hints: [
      "Lower-case both the title and q.",
      "includes tells you if one string is inside another.",
      "books.filter((b) => b.title.toLowerCase().includes(q)).map((b) => b.title)",
    ],
  },
  {
    slug: "convert",
    title: "Celsius to Fahrenheit",
    difficulty: "easy",
    tags: ["query strings", "validation"],
    text: 'Add `GET /convert?c=100`, answering `{ "c": 100, "f": 212 }`. If c is missing or not a number, answer 400 with `{ "error": "c must be a number" }`.',
    calls: [
      ["GET", "/convert?c=100", { status: 200, body: { c: 100, f: 212 } }],
      ["GET", "/convert?c=hot", { status: 400, body: { error: "c must be a number" } }],
    ],
    hints: [
      "F = C × 9 / 5 + 32.",
      "Query values are text; Number() them.",
      'Check req.query.c === undefined too: Number(undefined) is NaN, but Number("") is 0.',
    ],
  },
]);
