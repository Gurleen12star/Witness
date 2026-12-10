import type { TaskPrivate } from "@witness/shared";
import { practiceId, routeSecret, type RouteSecret } from "./build.js";
import { BOOKS_DATA, POSTS_DATA, PRODUCTS_DATA, TODOS_DATA_2 } from "./node-2.js";

/** The hidden requests run after the visible ones, against the same running app. */
const secrets: Record<string, RouteSecret> = {
  about: {
    hidden: [["GET", "/about", { status: 200, body: { app: "Witness", courses: 6 } }]],
    routes: 'app.get("/about", (req, res) => {\n  res.json({ app: "Witness", courses: 6 });\n});\n',
    mistakes: ['Sending "6" as text instead of the number 6'],
  },
  square: {
    hidden: [
      ["GET", "/square/-3", { status: 200, body: { n: -3, square: 9 } }],
      ["GET", "/square/1.5", { status: 200, body: { n: 1.5, square: 2.25 } }],
      ["GET", "/square/x2", { status: 400, body: { error: "n must be a number" } }],
    ],
    routes:
      'app.get("/square/:n", (req, res) => {\n  const n = Number(req.params.n);\n  if (Number.isNaN(n)) return res.status(400).json({ error: "n must be a number" });\n  res.json({ n, square: n * n });\n});\n',
    mistakes: ["Answering n as text, so it comes back in quotes"],
  },
  echo: {
    hidden: [
      [
        "POST",
        "/echo",
        { status: 200, body: { list: [1, 2, 3], nested: { ok: true } } },
        { list: [1, 2, 3], nested: { ok: true } },
      ],
      ["POST", "/echo", { status: 200, body: {} }, {}],
    ],
    routes: 'app.post("/echo", (req, res) => {\n  res.json(req.body);\n});\n',
    mistakes: ["Using app.get, so a POST finds no route"],
  },
  "reverse-text": {
    hidden: [
      ["GET", "/reverse?text=Witty", { status: 200, body: { reversed: "yttiW" } }],
      ["GET", "/reverse?text=a%20b", { status: 200, body: { reversed: "b a" } }],
      ["GET", "/reverse?text=", { status: 400, body: { error: "text is required" } }],
    ],
    routes:
      'app.get("/reverse", (req, res) => {\n  const { text } = req.query;\n  if (!text) return res.status(400).json({ error: "text is required" });\n  res.json({ reversed: [...text].reverse().join("") });\n});\n',
    mistakes: ["Calling reverse on the string itself, which strings don't have"],
  },
  "count-books": {
    hidden: [["GET", "/books/count", { status: 200, body: { count: 5 } }]],
    routes: `${BOOKS_DATA}\n\napp.get("/books/count", (req, res) => {\n  res.json({ count: books.length });\n});\n`,
    mistakes: ["Typing 5 instead of counting, which breaks when a book is added"],
  },
  "book-titles": {
    hidden: [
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
    routes: `${BOOKS_DATA}\n\napp.get("/books/titles", (req, res) => {\n  res.json(books.map((book) => book.title).sort());\n});\n`,
    mistakes: ["Answering the whole objects instead of just the titles"],
  },
  "by-author": {
    hidden: [
      ["GET", "/authors/Martin%20Fowler/books", { status: 200, body: ["Refactoring"] }],
      ["GET", "/authors/Nobody/books", { status: 200, body: [] }],
    ],
    routes: `${BOOKS_DATA}\n\napp.get("/authors/:name/books", (req, res) => {\n  res.json(books.filter((book) => book.author === req.params.name).map((book) => book.title));\n});\n`,
    mistakes: ["Answering 404 for an author with no books, instead of an empty list"],
  },
  cheapest: {
    hidden: [
      ["GET", "/products/cheapest", { status: 200, body: { id: 3, name: "Pen", price: 20 } }],
    ],
    routes: `${PRODUCTS_DATA}\n\napp.get("/products/cheapest", (req, res) => {\n  res.json(products.reduce((best, p) => (p.price < best.price ? p : best)));\n});\n`,
    mistakes: ["Sorting the array itself, which changes its order for every later request"],
  },
  "price-range": {
    hidden: [
      [
        "GET",
        "/products",
        {
          status: 200,
          body: [
            { id: 1, name: "Notebook", price: 120 },
            { id: 2, name: "Backpack", price: 1500 },
            { id: 3, name: "Pen", price: 20 },
            { id: 4, name: "Calculator", price: 650 },
          ],
        },
      ],
      [
        "GET",
        "/products?max=120",
        {
          status: 200,
          body: [
            { id: 1, name: "Notebook", price: 120 },
            { id: 3, name: "Pen", price: 20 },
          ],
        },
      ],
      ["GET", "/products?min=2000", { status: 200, body: [] }],
    ],
    routes: `${PRODUCTS_DATA}\n\napp.get("/products", (req, res) => {\n  const min = req.query.min === undefined ? -Infinity : Number(req.query.min);\n  const max = req.query.max === undefined ? Infinity : Number(req.query.max);\n  res.json(products.filter((p) => p.price >= min && p.price <= max));\n});\n`,
    mistakes: ['Comparing the text "1000" with numbers without Number()'],
  },
  "sort-products": {
    hidden: [
      [
        "GET",
        "/products?sort=name",
        { status: 200, body: ["Backpack", "Calculator", "Notebook", "Pen"] },
      ],
      [
        "GET",
        "/products?sort=price",
        { status: 200, body: ["Pen", "Notebook", "Calculator", "Backpack"] },
      ],
      ["GET", "/products", { status: 400, body: { error: "sort must be price or name" } }],
    ],
    routes: `${PRODUCTS_DATA}\n\napp.get("/products", (req, res) => {\n  const { sort } = req.query;\n  if (sort !== "price" && sort !== "name") {\n    return res.status(400).json({ error: "sort must be price or name" });\n  }\n  const sorted = [...products].sort((a, b) =>\n    sort === "price" ? a.price - b.price : a.name.localeCompare(b.name),\n  );\n  res.json(sorted.map((p) => p.name));\n});\n`,
    mistakes: ["sort() with no compare function, which sorts 1500 before 20"],
  },
  "books-page": {
    hidden: [
      [
        "GET",
        "/books",
        {
          status: 200,
          body: { page: 1, total: 5, titles: ["Clean Code", "The Pragmatic Programmer"] },
        },
      ],
      [
        "GET",
        "/books?page=3",
        { status: 200, body: { page: 3, total: 5, titles: ["Clean Architecture"] } },
      ],
      [
        "GET",
        "/books?page=1&limit=4",
        {
          status: 200,
          body: {
            page: 1,
            total: 5,
            titles: [
              "Clean Code",
              "The Pragmatic Programmer",
              "Refactoring",
              "Eloquent JavaScript",
            ],
          },
        },
      ],
    ],
    routes: `${BOOKS_DATA}\n\napp.get("/books", (req, res) => {\n  const page = Number(req.query.page ?? 1);\n  const limit = Number(req.query.limit ?? 2);\n  const start = (page - 1) * limit;\n  res.json({ page, total: books.length, titles: books.slice(start, start + limit).map((b) => b.title) });\n});\n`,
    mistakes: ["Starting page 1 at page × limit, which skips the first page"],
  },
  "add-book": {
    hidden: [
      [
        "POST",
        "/books",
        { status: 201, body: { id: 7, title: "Grokking Algorithms", author: "Aditya Bhargava" } },
        { title: "Grokking Algorithms", author: "Aditya Bhargava" },
      ],
      [
        "POST",
        "/books",
        { status: 400, body: { error: "title and author are required" } },
        { author: "No title" },
      ],
    ],
    routes: `${BOOKS_DATA}\n\napp.post("/books", (req, res) => {\n  const { title, author } = req.body;\n  if (!title || !author) return res.status(400).json({ error: "title and author are required" });\n  const book = { id: Math.max(...books.map((b) => b.id)) + 1, title, author };\n  books.push(book);\n  res.status(201).json(book);\n});\n`,
    mistakes: ["Using books.length + 1 for the id, which repeats an id after a delete"],
  },
  "update-price": {
    hidden: [
      [
        "PATCH",
        "/products/9",
        { status: 404, body: { error: "Product not found" } },
        { price: 10 },
      ],
      [
        "PATCH",
        "/products/1",
        { status: 400, body: { error: "price must be a positive number" } },
        { price: "100" },
      ],
      [
        "PATCH",
        "/products/1",
        { status: 200, body: { id: 1, name: "Notebook", price: 99.5 } },
        { price: 99.5 },
      ],
    ],
    routes: `${PRODUCTS_DATA}\n\napp.patch("/products/:id", (req, res) => {\n  const product = products.find((p) => p.id === Number(req.params.id));\n  if (!product) return res.status(404).json({ error: "Product not found" });\n  const { price } = req.body;\n  if (typeof price !== "number" || !(price > 0)) {\n    return res.status(400).json({ error: "price must be a positive number" });\n  }\n  product.price = price;\n  res.json(product);\n});\n`,
    mistakes: ['Accepting the text "100" as a price'],
  },
  "delete-book": {
    hidden: [
      ["GET", "/books/count", { status: 200, body: { count: 4 } }],
      ["DELETE", "/books/1", { status: 200, body: { deleted: "Clean Code" } }],
      ["GET", "/books/count", { status: 200, body: { count: 3 } }],
    ],
    routes: `${BOOKS_DATA}\n\napp.delete("/books/:id", (req, res) => {\n  const index = books.findIndex((b) => b.id === Number(req.params.id));\n  if (index === -1) return res.status(404).json({ error: "Book not found" });\n  const [book] = books.splice(index, 1);\n  res.json({ deleted: book.title });\n});\n\napp.get("/books/count", (req, res) => {\n  res.json({ count: books.length });\n});\n`,
    mistakes: ["Using filter into a new variable, so the book list never changes"],
  },
  "not-found": {
    hidden: [
      ["POST", "/ping", { status: 404, body: { error: "Not found" } }],
      ["DELETE", "/anything/at/all", { status: 404, body: { error: "Not found" } }],
    ],
    routes:
      'app.get("/ping", (req, res) => {\n  res.json({ pong: true });\n});\n\napp.use((req, res) => {\n  res.status(404).json({ error: "Not found" });\n});\n',
    mistakes: ["Putting the catch-all before the routes, so every request is a 404"],
  },
  "word-lengths": {
    hidden: [
      ["POST", "/lengths", { status: 200, body: { lengths: [] } }, { words: [] }],
      ["POST", "/lengths", { status: 400, body: { error: "words must be an array" } }, {}],
    ],
    routes:
      'app.post("/lengths", (req, res) => {\n  const { words } = req.body;\n  if (!Array.isArray(words)) return res.status(400).json({ error: "words must be an array" });\n  res.json({ lengths: words.map((word) => word.length) });\n});\n',
    mistakes: ['Checking typeof words === "object", which null and plain objects pass'],
  },
  "top-books": {
    hidden: [
      [
        "GET",
        "/books/newest",
        { status: 200, body: ["Clean Architecture", "Eloquent JavaScript", "Clean Code"] },
      ],
      ["GET", "/books/newest?n=1", { status: 200, body: ["Clean Architecture"] }],
    ],
    routes: `${BOOKS_DATA}\n\napp.get("/books/newest", (req, res) => {\n  const n = Number(req.query.n ?? 3);\n  const newest = [...books].sort((a, b) => b.year - a.year).slice(0, n);\n  res.json(newest.map((b) => b.title));\n});\n`,
    mistakes: ["Sorting oldest first"],
  },
  "count-vowels": {
    hidden: [
      ["POST", "/vowels", { status: 200, body: { count: 0 } }, { text: "rhythm" }],
      ["POST", "/vowels", { status: 200, body: { count: 5 } }, { text: "AEIOU" }],
    ],
    routes:
      'app.post("/vowels", (req, res) => {\n  const found = String(req.body.text ?? "").toLowerCase().match(/[aeiou]/g) ?? [];\n  res.json({ count: found.length });\n});\n',
    mistakes: ["Calling .length on null when there are no vowels"],
  },
  palindrome: {
    hidden: [
      ["GET", "/palindrome/Racecar", { status: 200, body: { word: "Racecar", palindrome: true } }],
      ["GET", "/palindrome/a", { status: 200, body: { word: "a", palindrome: true } }],
    ],
    routes:
      'app.get("/palindrome/:word", (req, res) => {\n  const { word } = req.params;\n  const lower = word.toLowerCase();\n  res.json({ word, palindrome: lower === [...lower].reverse().join("") });\n});\n',
    mistakes: ["Answering the lower-cased word instead of the word as sent"],
  },
  "cart-total": {
    hidden: [
      ["POST", "/cart/total", { status: 200, body: { total: 0 } }, { items: [] }],
      [
        "POST",
        "/cart/total",
        { status: 400, body: { error: "items must be an array" } },
        { items: "pen" },
      ],
    ],
    routes:
      'app.post("/cart/total", (req, res) => {\n  const { items } = req.body;\n  if (!Array.isArray(items)) return res.status(400).json({ error: "items must be an array" });\n  res.json({ total: items.reduce((sum, item) => sum + item.price * item.qty, 0) });\n});\n',
    mistakes: ["reduce without a starting 0, which fails on an empty cart"],
  },
  "like-post": {
    hidden: [
      ["POST", "/posts/1/like", { status: 200, body: { id: 1, likes: 2 } }],
      ["POST", "/posts/2/like", { status: 200, body: { id: 2, likes: 4 } }],
    ],
    routes: `${POSTS_DATA}\n\napp.post("/posts/:id/like", (req, res) => {\n  const post = posts.find((p) => p.id === Number(req.params.id));\n  if (!post) return res.status(404).json({ error: "Post not found" });\n  post.likes += 1;\n  res.json({ id: post.id, likes: post.likes });\n});\n`,
    mistakes: ["Answering likes + 1 without saving it, so it never passes 1"],
  },
  "unique-email": {
    hidden: [
      [
        "POST",
        "/users",
        { status: 409, body: { error: "Email already registered" } },
        { email: "ASHA@college.in" },
      ],
      [
        "POST",
        "/users",
        { status: 201, body: { id: 2, email: "ravi@college.in" } },
        { email: "ravi@college.in" },
      ],
      ["POST", "/users", { status: 400, body: { error: "email is required" } }, {}],
    ],
    routes:
      'const users = [];\n\napp.post("/users", (req, res) => {\n  const { email } = req.body;\n  if (!email) return res.status(400).json({ error: "email is required" });\n  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {\n    return res.status(409).json({ error: "Email already registered" });\n  }\n  const user = { id: users.length + 1, email };\n  users.push(user);\n  res.status(201).json(user);\n});\n',
    mistakes: ["Comparing emails as typed, so ASHA@ and asha@ make two accounts"],
  },
  "all-done": {
    hidden: [
      [
        "PATCH",
        "/todos",
        {
          status: 200,
          body: [
            { id: 1, text: "Revise joins", done: false },
            { id: 2, text: "Push to GitHub", done: false },
            { id: 3, text: "Read about JWT", done: false },
          ],
        },
        { done: false },
      ],
      ["PATCH", "/todos", { status: 400, body: { error: "done must be true or false" } }, {}],
    ],
    routes: `${TODOS_DATA_2}\n\napp.patch("/todos", (req, res) => {\n  const { done } = req.body;\n  if (typeof done !== "boolean") return res.status(400).json({ error: "done must be true or false" });\n  for (const todo of todos) todo.done = done;\n  res.json(todos);\n});\n`,
    mistakes: ['Accepting "yes", which is truthy but not a boolean'],
  },
  "search-books": {
    hidden: [
      ["GET", "/books/search?q=JAVASCRIPT", { status: 200, body: ["Eloquent JavaScript"] }],
      ["GET", "/books/search", { status: 200, body: [] }],
      ["GET", "/books/search?q=python", { status: 200, body: [] }],
    ],
    routes: `${BOOKS_DATA}\n\napp.get("/books/search", (req, res) => {\n  const q = String(req.query.q ?? "").toLowerCase();\n  if (!q) return res.json([]);\n  res.json(books.filter((b) => b.title.toLowerCase().includes(q)).map((b) => b.title));\n});\n`,
    mistakes: ['Answering every book when q is missing, because every title includes ""'],
  },
  convert: {
    hidden: [
      ["GET", "/convert?c=-40", { status: 200, body: { c: -40, f: -40 } }],
      ["GET", "/convert?c=0", { status: 200, body: { c: 0, f: 32 } }],
      ["GET", "/convert", { status: 400, body: { error: "c must be a number" } }],
    ],
    routes:
      'app.get("/convert", (req, res) => {\n  const c = Number(req.query.c);\n  if (req.query.c === undefined || req.query.c === "" || Number.isNaN(c)) {\n    return res.status(400).json({ error: "c must be a number" });\n  }\n  res.json({ c, f: (c * 9) / 5 + 32 });\n});\n',
    mistakes: ['Forgetting the missing case: Number(undefined) is NaN, but Number("") is 0'],
  },
};

export const nodePractice2Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("node_express", slug),
    routeSecret(secret),
  ]),
);
