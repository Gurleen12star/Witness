import type { PairRound } from "./types.js";

export const WEB_ROUNDS: PairRound[] = [
  {
    id: "pair-cart",
    title: "A Cart With Coupons",
    track: "full_stack",
    language: "javascript",
    level: "easy",
    about: "Discounts with a limit, doubled lines in a cart, and delivery costs.",
    brief:
      "A small shop sells pens, bags and books. The cart works, and now marketing wants coupons. You have an assistant that writes the code. You decide what goes in.",
    code: `const PRICES = { pen: 10, bag: 900, book: 250 };

// items looks like [{ id: "pen", qty: 2 }]
function subtotal(items) {
  return items.reduce((sum, item) => sum + PRICES[item.id] * item.qty, 0);
}

function total(items) {
  return subtotal(items);
}
`,
    explain:
      "`subtotal` walks through the items and adds price times quantity, beginning with 0. `total` only hands that number on, so it's the place where discounts and delivery will go.",
    read: [
      {
        ask: 'What does `subtotal([{ id: "cap", qty: 1 }])` give?',
        options: ["NaN", "0", "undefined", "An error that stops the page"],
        answer: 0,
        why: "`PRICES.cap` is undefined, and undefined times 1 is NaN. Nothing stops, which makes it worse: the shop shows “₹NaN”.",
      },
      {
        ask: "What does `subtotal([])` give?",
        options: ["0", "undefined", "An error", "NaN"],
        answer: 0,
        why: "`reduce` has a start value of 0. Without it, an empty list would be an error.",
      },
      {
        ask: "Does `subtotal` change the cart it's given?",
        options: [
          "No, it only reads it",
          "Yes, it removes the items",
          "Yes, it writes prices into the items",
          "Only for an empty cart",
        ],
        answer: 0,
        why: "It reads `id` and `qty` and builds a new number. Keep that in mind when you judge the changes: the next function should be just as careful.",
      },
    ],
    steps: [
      {
        id: "coupon",
        title: "Add coupons",
        ask: "Write `applyCoupon(amount, code)`. It returns the new amount.",
        rules: [
          "SAVE10 takes 10 percent off.",
          "FLAT100 takes 100 off, for amounts of 500 or more.",
          "Any other code changes nothing.",
        ],
        piece: "applyCoupon",
        tests: [
          { name: "SAVE10 on 900", expr: 'applyCoupon(900, "SAVE10")', want: "810" },
          { name: "FLAT100 on 900", expr: 'applyCoupon(900, "FLAT100")', want: "800" },
          { name: "FLAT100 on 200", expr: 'applyCoupon(200, "FLAT100")', want: "200" },
          { name: "an unknown code", expr: 'applyCoupon(900, "HELLO")', want: "900" },
        ],
        final: [
          { name: "FLAT100 on exactly 500", expr: 'applyCoupon(500, "FLAT100")', want: "400" },
          { name: "no code at all", expr: "applyCoupon(900)", want: "900" },
        ],
        offers: [
          {
            say: "Here's `applyCoupon`. All four tests pass.",
            code: `function applyCoupon(amount, code) {
  if (code === "SAVE10") return amount * 0.9;
  if (code === "FLAT100" && amount > 500) return amount - 100;
  return amount;
}`,
            fault: {
              words: ["500", "exactly", "equal", ">=", "or more", "boundary", "border", "edge"],
              what: "“500 or more” includes 500. The code says more than 500, so an order of exactly 500 gets no discount.",
              line: 'if (code === "FLAT100" && amount > 500) return amount - 100;',
              shows: {
                name: "FLAT100 on exactly 500",
                expr: 'applyCoupon(500, "FLAT100")',
                want: "400",
              },
            },
          },
          {
            say: "You're right, 500 itself belongs in. I've changed the comparison.",
            code: `function applyCoupon(amount, code) {
  if (code === "SAVE10") return amount * 0.9;
  if (code === "FLAT100" && amount >= 500) return amount - 100;
  return amount;
}`,
          },
        ],
      },
      {
        id: "merge",
        title: "Join doubled lines",
        ask: "Write `mergeLines(items)`. Two lines of the same product become one.",
        rules: [
          "Quantities are added up, and the order of first appearance stays.",
          "The cart that's passed in must not change: the page still shows it.",
        ],
        piece: "mergeLines",
        tests: [
          {
            name: "two lines of pens",
            expr: 'mergeLines([{ id: "pen", qty: 1 }, { id: "bag", qty: 1 }, { id: "pen", qty: 2 }])',
            want: '[{ id: "pen", qty: 3 }, { id: "bag", qty: 1 }]',
          },
          { name: "an empty cart", expr: "mergeLines([])", want: "[]" },
        ],
        final: [
          {
            name: "the given cart stays as it was",
            expr: '(() => { const cart = [{ id: "pen", qty: 1 }, { id: "pen", qty: 2 }]; mergeLines(cart); return cart; })()',
            want: '[{ id: "pen", qty: 1 }, { id: "pen", qty: 2 }]',
          },
        ],
        offers: [
          {
            say: "Done. I go through the items once and add to a line that's already there.",
            code: `function mergeLines(items) {
  const merged = [];
  for (const item of items) {
    const found = merged.find((line) => line.id === item.id);
    if (found) found.qty += item.qty;
    else merged.push(item);
  }
  return merged;
}`,
            fault: {
              words: ["mutat", "change", "original", "copy", "same object", "reference", "input"],
              what: "`merged.push(item)` puts the cart's own object into the new list. Adding to `found.qty` then changes the customer's cart as well.",
              line: "else merged.push(item);",
              shows: {
                name: "the given cart stays as it was",
                expr: '(() => { const cart = [{ id: "pen", qty: 1 }, { id: "pen", qty: 2 }]; mergeLines(cart); return cart; })()',
                want: '[{ id: "pen", qty: 1 }, { id: "pen", qty: 2 }]',
              },
            },
          },
          {
            say: "Good catch: I was adding to the cart's own objects. Now each line is a copy.",
            code: `function mergeLines(items) {
  const merged = [];
  for (const item of items) {
    const found = merged.find((line) => line.id === item.id);
    if (found) found.qty += item.qty;
    else merged.push({ ...item });
  }
  return merged;
}`,
          },
        ],
      },
      {
        id: "delivery",
        title: "Delivery and the total",
        ask: "Change `total(items, code)` so that it uses the coupon and adds delivery.",
        rules: [
          "Delivery costs 50, and is free when the amount after the coupon is 500 or more.",
          "An empty cart costs 0, without delivery.",
        ],
        piece: "total",
        tests: [
          { name: "two pens", expr: 'total([{ id: "pen", qty: 2 }])', want: "70" },
          {
            name: "a bag with SAVE10",
            expr: 'total([{ id: "bag", qty: 1 }], "SAVE10")',
            want: "810",
          },
        ],
        final: [
          { name: "an empty cart", expr: "total([])", want: "0" },
          {
            name: "two books with FLAT100 pay delivery",
            expr: 'total([{ id: "book", qty: 2 }], "FLAT100")',
            want: "450",
          },
        ],
        offers: [
          {
            say: "`total` now takes the coupon first and decides about delivery afterwards. An empty cart stays at 0.",
            code: `function total(items, code) {
  if (items.length === 0) return 0;
  const amount = applyCoupon(subtotal(items), code);
  return amount >= 500 ? amount : amount + 50;
}`,
          },
        ],
      },
    ],
    close: {
      ask: "The shop goes live tomorrow. Which part of this code would you still check or change, and why?",
      points: [
        {
          label: "an unknown product gives NaN",
          any: ["nan", "unknown product", "not in", "undefined", "missing product"],
        },
        {
          label: "the server must work out the price again",
          any: ["server", "backend", "back end", "trust", "client", "browser"],
        },
        {
          label: "money in whole paise, or rounding",
          any: ["round", "paise", "decimal", "float", "integer"],
        },
      ],
      model:
        "An unknown product gives NaN, so I'd reject it or leave it out with a message. Prices and coupons must be worked out again on the server, since anyone can change what the browser sends. And 10 percent can give fractions of a rupee, so I'd count in paise and round once at the end.",
    },
  },
  {
    id: "pair-seats",
    title: "Seat Booking",
    track: "full_stack",
    language: "javascript",
    level: "medium",
    about: "Book several seats or none, find seats side by side, and cancel.",
    brief:
      "A cinema with three rows of four seats. People book for friends, so a booking is for several seats at once. Somebody left you the empty hall.",
    code: `const ROWS = 3;
const SEATS = 4;

// A hall is a list of rows; a seat holds a name, or null when it's free.
function emptyHall() {
  return Array.from({ length: ROWS }, () => Array(SEATS).fill(null));
}

function isFree(hall, row, seat) {
  return hall[row]?.[seat] === null;
}
`,
    explain:
      "`emptyHall` makes three separate rows of four nulls. `isFree` says whether a seat exists and nobody has it; for a row that isn't there, it's simply false.",
    read: [
      {
        ask: "What does `isFree(emptyHall(), 9, 0)` give?",
        options: ["false", "true", "An error", "undefined"],
        answer: 0,
        why: "`hall[9]` is undefined, `?.` stops there and gives undefined, and undefined isn't null.",
      },
      {
        ask: "Why `Array.from(…, () => Array(SEATS).fill(null))` and not `Array(ROWS).fill(Array(SEATS).fill(null))`?",
        options: [
          "With `fill`, all three rows would be the same array",
          "`fill` is slower",
          "`fill` can't hold arrays",
          "There's no difference",
        ],
        answer: 0,
        why: "`fill` puts the same row in three times. A booking in row 0 would show up in every row.",
      },
      {
        ask: "A seat holds an empty text instead of null. Is it free for `isFree`?",
        options: ["No", "Yes", "Only in row 0", "It's an error"],
        answer: 0,
        why: "It asks for exactly null. So whoever cancels must write null and nothing else.",
      },
    ],
    steps: [
      {
        id: "book",
        title: "Book all or nothing",
        ask: "Write `book(hall, name, seats)`, where seats is a list of `[row, seat]`. It answers true or false.",
        rules: [
          "If every seat is free, all of them are booked.",
          "If one isn't, nothing changes at all.",
        ],
        piece: "book",
        tests: [
          {
            name: "two free seats",
            expr: '(() => { const h = emptyHall(); return [book(h, "Asha", [[0, 0], [0, 1]]), h[0]]; })()',
            want: '[true, ["Asha", "Asha", null, null]]',
          },
          {
            name: "a taken seat",
            expr: '(() => { const h = emptyHall(); book(h, "Asha", [[0, 0]]); return book(h, "Ravi", [[0, 0]]); })()',
            want: "false",
          },
        ],
        final: [
          {
            name: "a refused booking leaves every seat as it was",
            expr: '(() => { const h = emptyHall(); book(h, "Asha", [[0, 1]]); book(h, "Ravi", [[0, 0], [0, 1]]); return h[0]; })()',
            want: '[null, "Asha", null, null]',
          },
          {
            name: "a seat that doesn't exist",
            expr: 'book(emptyHall(), "Asha", [[0, 9]])',
            want: "false",
          },
        ],
        offers: [
          {
            say: "`book` goes through the seats and stops at the first one that's taken.",
            code: `function book(hall, name, seats) {
  for (const [row, seat] of seats) {
    if (!isFree(hall, row, seat)) return false;
    hall[row][seat] = name;
  }
  return true;
}`,
            fault: {
              words: [
                "first",
                "partial",
                "half",
                "already",
                "check",
                "before",
                "all or nothing",
                "rollback",
                "undo",
              ],
              what: "It books while it checks. When the second seat is taken, the first one already belongs to somebody whose booking was refused.",
              line: "hall[row][seat] = name;",
              shows: {
                name: "a refused booking leaves every seat as it was",
                expr: '(() => { const h = emptyHall(); book(h, "Asha", [[0, 1]]); book(h, "Ravi", [[0, 0], [0, 1]]); return h[0]; })()',
                want: '[null, "Asha", null, null]',
              },
            },
          },
          {
            say: "Right, that left half a booking behind. Now all seats are checked first, and only then written.",
            code: `function book(hall, name, seats) {
  if (!seats.every(([row, seat]) => isFree(hall, row, seat))) return false;
  for (const [row, seat] of seats) hall[row][seat] = name;
  return true;
}`,
          },
        ],
      },
      {
        id: "together",
        title: "Seats side by side",
        ask: "Write `findTogether(hall, count)`. It returns the first `count` free seats next to each other.",
        rules: [
          "Look row by row, from the left. The answer is a list of `[row, seat]`.",
          "If there's no such place, return null.",
        ],
        piece: "findTogether",
        tests: [
          { name: "an empty hall", expr: "findTogether(emptyHall(), 2)", want: "[[0, 0], [0, 1]]" },
          {
            name: "the first row is full",
            expr: '(() => { const h = emptyHall(); book(h, "A", [[0, 0], [0, 1], [0, 2], [0, 3]]); return findTogether(h, 2); })()',
            want: "[[1, 0], [1, 1]]",
          },
          { name: "more than a row holds", expr: "findTogether(emptyHall(), 5)", want: "null" },
        ],
        final: [
          {
            name: "two free seats with somebody between them",
            expr: '(() => { const h = emptyHall(); book(h, "A", [[0, 1], [0, 3]]); return findTogether(h, 2); })()',
            want: "[[1, 0], [1, 1]]",
          },
        ],
        offers: [
          {
            say: "It collects the free seats of each row and takes the first ones when there are enough.",
            code: `function findTogether(hall, count) {
  for (let row = 0; row < hall.length; row++) {
    const free = [];
    for (let seat = 0; seat < hall[row].length; seat++) {
      if (isFree(hall, row, seat)) free.push([row, seat]);
      if (free.length === count) return free;
    }
  }
  return null;
}`,
            fault: {
              words: [
                "gap",
                "touch",
                "taken seat",
                "between",
                "adjacent",
                "next to",
                "side by side",
                "reset",
                "neighbour",
                "contiguous",
                "together",
              ],
              what: "It counts the free seats of a row, whether or not they touch. A taken seat has to start the counting again.",
              line: "if (isFree(hall, row, seat)) free.push([row, seat]);",
              shows: {
                name: "two free seats with somebody between them",
                expr: '(() => { const h = emptyHall(); book(h, "A", [[0, 1], [0, 3]]); return findTogether(h, 2); })()',
                want: "[[1, 0], [1, 1]]",
              },
            },
          },
          {
            say: "True, a taken seat in between has to break the run. It now begins again there.",
            code: `function findTogether(hall, count) {
  for (let row = 0; row < hall.length; row++) {
    let run = [];
    for (let seat = 0; seat < hall[row].length; seat++) {
      if (isFree(hall, row, seat)) run.push([row, seat]);
      else run = [];
      if (run.length === count) return run;
    }
  }
  return null;
}`,
          },
        ],
      },
      {
        id: "cancel",
        title: "Cancel a booking",
        ask: "Write `cancel(hall, name)`. It frees every seat of that name and returns how many there were.",
        rules: ["A name that isn't there frees nothing and gives 0."],
        piece: "cancel",
        tests: [
          {
            name: "two seats",
            expr: '(() => { const h = emptyHall(); book(h, "Asha", [[0, 0], [2, 3]]); return [cancel(h, "Asha"), h[0][0], h[2][3]]; })()',
            want: "[2, null, null]",
          },
        ],
        final: [
          {
            name: "others keep their seats",
            expr: '(() => { const h = emptyHall(); book(h, "Asha", [[0, 0]]); book(h, "Ravi", [[0, 1]]); return [cancel(h, "Nobody"), cancel(h, "Asha"), h[0]]; })()',
            want: '[0, 1, [null, "Ravi", null, null]]',
          },
        ],
        offers: [
          {
            say: "`cancel` looks at every seat once and writes null where the name fits.",
            code: `function cancel(hall, name) {
  let freed = 0;
  for (const row of hall) {
    for (let seat = 0; seat < row.length; seat++) {
      if (row[seat] === name) {
        row[seat] = null;
        freed += 1;
      }
    }
  }
  return freed;
}`,
          },
        ],
      },
    ],
    close: {
      ask: "Two people book the same seat in the same second, on two phones. What goes wrong with this code on a server, and what would you do?",
      points: [
        {
          label: "both checks can see the seat as free",
          any: ["race", "same time", "both", "concurrent", "at once", "simultan"],
        },
        {
          label: "the database decides, with a transaction or a lock",
          any: ["transaction", "lock", "atomic", "for update"],
        },
        {
          label: "a unique rule for each seat and show",
          any: ["unique", "constraint", "primary key"],
        },
      ],
      model:
        "Between the check and the write, a second request can check as well, and both see a free seat. So the decision belongs in the database: one transaction that locks the seats, or a unique constraint on show and seat, where the second insert fails and that person is told to choose again.",
    },
  },
  {
    id: "pair-search",
    title: "A Search Box",
    track: "full_stack",
    language: "javascript",
    level: "easy",
    about: "Find products by several words, sort them, and show them page by page.",
    brief:
      "The shop has a few hundred products and a search box. It finds one word. Customers type two, and complain. You and the assistant repair it.",
    code: `const PRODUCTS = [
  { name: "Red Cotton Shirt", price: 1200, tags: ["men", "summer"] },
  { name: "Blue Jeans", price: 900, tags: ["men"] },
  { name: "Red Scarf", price: 90, tags: ["winter"] },
  { name: "Cotton Socks", price: 150, tags: ["summer"] },
];

// Everything about a product that can be searched, in small letters.
function textOf(product) {
  return [product.name, ...product.tags].join(" ").toLowerCase();
}

const names = (list) => list.map((product) => product.name);
`,
    explain:
      "`textOf` joins a product's name and its tags into one line of small letters, so that a search only has to look in one place. `names` is a little helper for the tests.",
    read: [
      {
        ask: "What does `textOf(PRODUCTS[1])` give?",
        options: ["blue jeans men", "Blue Jeans men", "blue jeans,men", "blue jeans"],
        answer: 0,
        why: "Name and tags are joined with spaces, and then everything becomes small.",
      },
      {
        ask: 'Somebody types "RED". Why isn\'t `textOf(product).includes("RED")` enough?',
        options: [
          "The text is in small letters, the question isn't",
          "`includes` only finds whole words",
          "`includes` needs a list",
          "It is enough",
        ],
        answer: 0,
        why: "Both sides have to be made small, or capitals never fit.",
      },
      {
        ask: 'Would a search for "sock" find "Cotton Socks" with `includes`?',
        options: [
          "Yes, a part of a word is enough",
          "No, only whole words",
          "Only with a capital S",
          "It's an error",
        ],
        answer: 0,
        why: "`includes` finds any piece of text. That's friendly here, though “men” would also find “women”.",
      },
    ],
    steps: [
      {
        id: "search",
        title: "Search for several words",
        ask: "Write `search(products, text)`. It returns the products that fit.",
        rules: [
          "Every word that was typed must occur in the product, in any order.",
          "Capitals and extra spaces don't matter. An empty text gives all products.",
        ],
        piece: "search",
        tests: [
          {
            name: "one word",
            expr: 'names(search(PRODUCTS, "red"))',
            want: '["Red Cotton Shirt", "Red Scarf"]',
          },
          { name: "capitals", expr: 'names(search(PRODUCTS, "JEANS"))', want: '["Blue Jeans"]' },
          { name: "nothing typed", expr: 'search(PRODUCTS, "  ").length', want: "4" },
        ],
        final: [
          {
            name: "two words",
            expr: 'names(search(PRODUCTS, "red cotton"))',
            want: '["Red Cotton Shirt"]',
          },
          {
            name: "a name and a tag",
            expr: 'names(search(PRODUCTS, "summer  socks"))',
            want: '["Cotton Socks"]',
          },
        ],
        offers: [
          {
            say: "I split the text into words and keep the products that contain them. Tests are green.",
            code: `function search(products, text) {
  const words = text.toLowerCase().split(/\\s+/).filter(Boolean);
  if (words.length === 0) return products;
  return products.filter((product) => words.some((word) => textOf(product).includes(word)));
}`,
            fault: {
              words: ["every", "all words", "both", "two words", "some", "any", "and"],
              what: "`some` is satisfied with one word. “red cotton” also finds a red scarf and cotton socks.",
              line: "words.some((word) => textOf(product).includes(word))",
              shows: {
                name: "two words",
                expr: 'names(search(PRODUCTS, "red cotton"))',
                want: '["Red Cotton Shirt"]',
              },
            },
          },
          {
            say: "Yes, every word has to fit. I've changed `some` to `every`.",
            code: `function search(products, text) {
  const words = text.toLowerCase().split(/\\s+/).filter(Boolean);
  return products.filter((product) => words.every((word) => textOf(product).includes(word)));
}`,
          },
        ],
      },
      {
        id: "sort",
        title: "Sort the results",
        ask: "Write `sortBy(products, key)` for the keys `name` and `price`, smallest first.",
        rules: ["The list that's passed in keeps its order."],
        piece: "sortBy",
        tests: [
          {
            name: "by name",
            expr: 'names(sortBy(PRODUCTS, "name"))',
            want: '["Blue Jeans", "Cotton Socks", "Red Cotton Shirt", "Red Scarf"]',
          },
          {
            name: "two prices",
            expr: 'sortBy([{ price: 300 }, { price: 200 }], "price").map((p) => p.price)',
            want: "[200, 300]",
          },
        ],
        final: [
          {
            name: "all four prices",
            expr: 'sortBy(PRODUCTS, "price").map((p) => p.price)',
            want: "[90, 150, 900, 1200]",
          },
          {
            name: "the given list keeps its order",
            expr: '(() => { sortBy(PRODUCTS, "price"); return PRODUCTS[0].name; })()',
            want: '"Red Cotton Shirt"',
          },
        ],
        offers: [
          {
            say: "One function for both keys: I copy the list and compare the two values as text.",
            code: `function sortBy(products, key) {
  return [...products].sort((a, b) => String(a[key]).localeCompare(String(b[key])));
}`,
            fault: {
              words: ["text", "string", "number", "numeric", "1200", "90", "digits"],
              what: "Prices are compared as text, letter by letter. So 1200 comes before 90, since 1 comes before 9.",
              line: "return [...products].sort((a, b) => String(a[key]).localeCompare(String(b[key])));",
              shows: {
                name: "all four prices",
                expr: 'sortBy(PRODUCTS, "price").map((p) => p.price)',
                want: "[90, 150, 900, 1200]",
              },
            },
          },
          {
            say: "Of course, numbers need to be subtracted. Text is still compared as text.",
            code: `function sortBy(products, key) {
  return [...products].sort((a, b) =>
    typeof a[key] === "number" ? a[key] - b[key] : a[key].localeCompare(b[key]),
  );
}`,
          },
        ],
      },
      {
        id: "page",
        title: "Page by page",
        ask: "Write `page(list, number, size)`. Pages are counted from 1.",
        rules: ["A page after the last one is an empty list."],
        piece: "page",
        tests: [
          { name: "the first page", expr: "page([1, 2, 3, 4, 5], 1, 2)", want: "[1, 2]" },
          { name: "the last page isn't full", expr: "page([1, 2, 3, 4, 5], 3, 2)", want: "[5]" },
        ],
        final: [{ name: "after the end", expr: "page([1, 2, 3], 9, 2)", want: "[]" }],
        offers: [
          {
            say: "Page 1 begins at place 0, so the start is `(number - 1) * size`. `slice` takes care of the end.",
            code: `function page(list, number, size) {
  const start = (number - 1) * size;
  return list.slice(start, start + size);
}`,
          },
        ],
      },
    ],
    close: {
      ask: "The shop grows to two million products. What has to change, and what can stay?",
      points: [
        {
          label: "search and sort move to the server or database",
          any: ["server", "database", "sql", "backend", "back end"],
        },
        {
          label: "an index for the text",
          any: ["index", "full text", "full-text", "elasticsearch", "inverted"],
        },
        {
          label: "wait while the customer is typing",
          any: ["debounce", "typing", "wait", "delay", "cancel"],
        },
      ],
      model:
        "The browser can't hold two million products, so searching, sorting and paging move into the database, with a full-text index instead of looking through every name. The box waits about 300 ms after the last key before it asks, and drops answers to older questions. What a result looks like can stay as it is.",
    },
  },
];
