import type { Files, TaskPrivate } from "@witness/shared";
import { request } from "../helpers.js";
import { generatedPrivate } from "./generator.private.js";
import { REPO_TASKS } from "./rounds.js";

const starterOf = (id: string): Files => REPO_TASKS.find((task) => task.id === id)?.starter ?? {};

/* ------------------------------------------------------------------ 1: coupon codes */

const SHOP_PRICING = `const { products, coupons } = require("../data/store");

function priceOrder(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Add at least one item");
  }
  let subtotal = 0;
  for (const item of items) {
    const product = products.find((entry) => entry.id === item.productId);
    if (!product) throw new Error("Unknown product " + item.productId);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Quantity must be 1 or more");
    subtotal += product.price * quantity;
  }
  return { subtotal };
}

function findCoupon(code) {
  if (typeof code !== "string") return undefined;
  return coupons.find((coupon) => coupon.code === code.trim().toUpperCase());
}

function discountFor(subtotal, code) {
  const coupon = findCoupon(code);
  if (!coupon) throw new Error("Invalid coupon");
  const today = new Date().toISOString().slice(0, 10);
  if (coupon.expires < today) throw new Error("Coupon has expired");
  if (subtotal < coupon.minTotal) throw new Error("Order total too low for this coupon");
  const raw = coupon.type === "percent" ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  return { code: coupon.code, discount: Math.min(raw, subtotal) };
}

module.exports = { priceOrder, findCoupon, discountFor };
`;

const SHOP_ORDERS = `const express = require("express");
const { orders } = require("../data/store");
const { priceOrder, discountFor } = require("../services/pricing");

const router = express.Router();

router.post("/", (req, res) => {
  const { items, couponCode } = req.body;
  let subtotal;
  let coupon = null;
  try {
    subtotal = priceOrder(items).subtotal;
    if (couponCode !== undefined && couponCode !== null && couponCode !== "") {
      coupon = discountFor(subtotal, couponCode);
    }
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  const discount = coupon ? coupon.discount : 0;
  const order = {
    id: orders.length + 1,
    items,
    ...(coupon ? { couponCode: coupon.code } : {}),
    subtotal,
    discount,
    total: subtotal - discount,
  };
  orders.push(order);
  res.status(201).json(order);
});

router.get("/:id", (req, res) => {
  const order = orders.find((entry) => entry.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

module.exports = router;
`;

const SHOP_COUPONS = `const express = require("express");
const { findCoupon } = require("../services/pricing");

const router = express.Router();

router.get("/:code", (req, res) => {
  const coupon = findCoupon(req.params.code);
  if (!coupon) return res.status(404).json({ error: "Coupon not found" });
  const { code, type, value, minTotal } = coupon;
  res.json({ code, type, value, minTotal });
});

module.exports = router;
`;

const SHOP_SERVER = `const express = require("express");
const ordersRouter = require("./routes/orders");
const couponsRouter = require("./routes/coupons");

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/orders", ordersRouter);
app.use("/coupons", couponsRouter);

app.listen(3000, () => console.log("ShopKart API on 3000"));
`;

/* -------------------------------------------------------------- 2: late fines bug */

const LIB_FINES = `const { daysBetween } = require("../utils/dates");

const FINE_PER_DAY = 5;
const MAX_FINE = 200;

/** ₹5 for each day after the due date, never below 0 and never above ₹200. */
function fineFor(loan, returnedOn) {
  const late = Math.max(0, daysBetween(loan.dueOn, returnedOn));
  return Math.min(late * FINE_PER_DAY, MAX_FINE);
}

module.exports = { fineFor, FINE_PER_DAY, MAX_FINE };
`;

const LIB_LOANS = `const express = require("express");
const { loans } = require("../data/store");
const { fineFor } = require("../services/fines");
const { isDate } = require("../utils/dates");

const router = express.Router();

router.get("/:id", (req, res) => {
  const loan = loans.find((entry) => entry.id === Number(req.params.id));
  if (!loan) return res.status(404).json({ error: "Loan not found" });
  res.json(loan);
});

router.post("/:id/return", (req, res) => {
  const loan = loans.find((entry) => entry.id === Number(req.params.id));
  if (!loan) return res.status(404).json({ error: "Loan not found" });
  if (loan.returnedOn) return res.status(409).json({ error: "Loan already returned" });
  const { returnedOn } = req.body || {};
  if (!isDate(returnedOn)) return res.status(400).json({ error: "returnedOn must be YYYY-MM-DD" });
  loan.returnedOn = returnedOn;
  loan.fine = fineFor(loan, returnedOn);
  res.json({ id: loan.id, returnedOn, fine: loan.fine });
});

module.exports = router;
`;

/* ------------------------------------------------------- 3: pagination and filters */

const EATS_SERVICE = `const { menu } = require("../data/store");

const CATEGORIES = ["meals", "snacks", "drinks"];
const WHOLE = /^[1-9]\\d*$/;

/** Reads the query: the clean values, or null when anything in it is invalid. */
function readQuery(query) {
  const text = (value) => (value === undefined ? undefined : String(value));
  const page = text(query.page) ?? "1";
  const limit = text(query.limit) ?? "5";
  const category = text(query.category);
  const veg = text(query.veg);
  const maxPrice = text(query.maxPrice);
  if (!WHOLE.test(page) || !WHOLE.test(limit) || Number(limit) > 20) return null;
  if (category !== undefined && !CATEGORIES.includes(category)) return null;
  if (veg !== undefined && veg !== "true" && veg !== "false") return null;
  if (maxPrice !== undefined && (maxPrice.trim() === "" || Number.isNaN(Number(maxPrice)))) return null;
  return {
    page: Number(page),
    limit: Number(limit),
    category,
    veg: veg === undefined ? undefined : veg === "true",
    maxPrice: maxPrice === undefined ? undefined : Number(maxPrice),
  };
}

function findMenu({ page, limit, category, veg, maxPrice }) {
  const matches = menu.filter(
    (item) =>
      (category === undefined || item.category === category) &&
      (veg === undefined || item.veg === veg) &&
      (maxPrice === undefined || item.price <= maxPrice),
  );
  const total = matches.length;
  return {
    items: matches.slice((page - 1) * limit, page * limit),
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}

module.exports = { readQuery, findMenu };
`;

const EATS_MENU = `const express = require("express");
const { menu } = require("../data/store");
const { readQuery, findMenu } = require("../services/menu");

const router = express.Router();

router.get("/", (req, res) => {
  const query = readQuery(req.query);
  if (!query) return res.status(400).json({ error: "Invalid query" });
  res.json(findMenu(query));
});

router.get("/:id", (req, res) => {
  const item = menu.find((entry) => entry.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "Item not found" });
  res.json(item);
});

module.exports = router;
`;

const DOSA = { id: 1, name: "Masala dosa", category: "meals", veg: true, price: 60 };
const THALI = { id: 4, name: "Veg thali", category: "meals", veg: true, price: 90 };
const BIRYANI = { id: 9, name: "Chicken biryani", category: "meals", veg: false, price: 120 };
const ROLL = { id: 3, name: "Chicken roll", category: "snacks", veg: false, price: 70 };
const PUFF = { id: 6, name: "Egg puff", category: "snacks", veg: false, price: 25 };
const CHAI = { id: 8, name: "Masala chai", category: "drinks", veg: true, price: 12 };
const SAMOSA = { id: 2, name: "Samosa", category: "snacks", veg: true, price: 15 };
const VADA = { id: 10, name: "Vada pav", category: "snacks", veg: true, price: 20 };
const INVALID = { status: 400, body: { error: "Invalid query" } };

export const REPO_PRIVATE: Record<string, TaskPrivate> = {
  ...generatedPrivate(),
  "r-shopkart-coupons": {
    hiddenChecks: [
      request(
        "POST",
        "/orders",
        {
          status: 201,
          body: {
            id: 3,
            items: [{ productId: 3, quantity: 1 }],
            couponCode: "FLAT100",
            subtotal: 1300,
            discount: 100,
            total: 1200,
          },
        },
        { items: [{ productId: 3, quantity: 1 }], couponCode: "flat100" },
        "FLAT100 takes ₹100, in any case",
      ),
      request(
        "POST",
        "/orders",
        {
          status: 201,
          body: {
            id: 4,
            items: [
              { productId: 3, quantity: 1 },
              { productId: 1, quantity: 1 },
              { productId: 4, quantity: 1 },
            ],
            couponCode: "SAVE10",
            subtotal: 2319,
            discount: 231,
            total: 2088,
          },
        },
        {
          items: [
            { productId: 3, quantity: 1 },
            { productId: 1, quantity: 1 },
            { productId: 4, quantity: 1 },
          ],
          couponCode: "save10",
        },
        "Percent discounts round down to a whole rupee",
      ),
      request(
        "POST",
        "/orders",
        { status: 400, body: { error: "Coupon has expired" } },
        { items: [{ productId: 3, quantity: 1 }], couponCode: "DIWALI" },
        "An expired coupon is refused",
      ),
      request(
        "POST",
        "/orders",
        { status: 400, body: { error: "Order total too low for this coupon" } },
        { items: [{ productId: 1, quantity: 1 }], couponCode: "SAVE10" },
        "Under the minimum is refused",
      ),
      request(
        "POST",
        "/orders",
        { status: 400, body: { error: "Order total too low for this coupon" } },
        { items: [{ productId: 4, quantity: 1 }], couponCode: "FLAT100" },
        "₹899 is under FLAT100's ₹1,000",
      ),
      request(
        "GET",
        "/orders/5",
        { status: 404, body: { error: "Order not found" } },
        null,
        "Refused orders aren't saved",
      ),
      request(
        "GET",
        "/coupons/nope",
        { status: 404, body: { error: "Coupon not found" } },
        null,
        "An unknown coupon is 404",
      ),
      request(
        "GET",
        "/coupons/DIWALI",
        { status: 200, body: { code: "DIWALI", type: "percent", value: 20, minTotal: 0 } },
        null,
        "A coupon's expiry date isn't shown",
      ),
      request(
        "POST",
        "/orders",
        { status: 400, body: { error: "Add at least one item" } },
        { items: [], couponCode: "SAVE10" },
        "The old checks still run",
      ),
    ],
    solution: {
      ...starterOf("r-shopkart-coupons"),
      "services/pricing.js": SHOP_PRICING,
      "routes/orders.js": SHOP_ORDERS,
      "routes/coupons.js": SHOP_COUPONS,
      "server.js": SHOP_SERVER,
    },
    commonMistakes: [
      "Putting the coupon rules in the route instead of services/",
      "Comparing codes with their case, so save10 is refused",
      "Rounding a percent discount instead of rounding down",
      "Saving the order before checking the coupon, so a refused order still takes an id",
      "Sending the coupon's expiry date from GET /coupons/:code",
    ],
  },
  "r-libraryhub-fines": {
    hiddenChecks: [
      request(
        "POST",
        "/loans/3/return",
        { status: 200, body: { id: 3, returnedOn: "2026-04-15", fine: 200 } },
        { returnedOn: "2026-04-15" },
        "Very late fines stop at ₹200",
      ),
      request(
        "POST",
        "/loans/1/return",
        { status: 409, body: { error: "Loan already returned" } },
        { returnedOn: "2026-03-20" },
        "A second return is refused",
      ),
      request(
        "GET",
        "/loans/1",
        {
          status: 200,
          body: {
            id: 1,
            bookId: 1,
            student: "Asha",
            dueOn: "2026-03-10",
            returnedOn: "2026-03-10",
            fine: 0,
          },
        },
        null,
        "A refused return changes nothing",
      ),
      request(
        "POST",
        "/loans/4/return",
        { status: 409, body: { error: "Loan already returned" } },
        { returnedOn: "2026-02-18" },
        "A loan returned before today's changes is already returned",
      ),
      request(
        "GET",
        "/loans/99",
        { status: 404, body: { error: "Loan not found" } },
        null,
        "An unknown loan is 404",
      ),
    ],
    solution: {
      ...starterOf("r-libraryhub-fines"),
      "services/fines.js": LIB_FINES,
      "routes/loans.js": LIB_LOANS,
    },
    commonMistakes: [
      "Removing the + 1 but not stopping early returns from going negative",
      "Capping the fine in the route rather than in fineFor",
      "Reading loan.returnedOn before checking the loan exists",
      "Saving returnedOn before checking the date",
    ],
  },
  "r-campuseats-pages": {
    hiddenChecks: [
      request(
        "GET",
        "/menu",
        {
          status: 200,
          body: {
            items: [
              DOSA,
              SAMOSA,
              ROLL,
              THALI,
              { id: 5, name: "Cold coffee", category: "drinks", veg: true, price: 40 },
            ],
            page: 1,
            limit: 5,
            total: 11,
            pages: 3,
          },
        },
        null,
        "No query: page 1 of 5",
      ),
      request(
        "GET",
        "/menu?category=meals&limit=2&page=2",
        { status: 200, body: { items: [BIRYANI], page: 2, limit: 2, total: 3, pages: 2 } },
        null,
        "A filtered second page",
      ),
      request(
        "GET",
        "/menu?veg=false",
        {
          status: 200,
          body: { items: [ROLL, PUFF, BIRYANI], page: 1, limit: 5, total: 3, pages: 1 },
        },
        null,
        "veg=false keeps only non-veg",
      ),
      request(
        "GET",
        "/menu?maxPrice=20",
        {
          status: 200,
          body: { items: [SAMOSA, CHAI, VADA], page: 1, limit: 5, total: 3, pages: 1 },
        },
        null,
        "maxPrice includes its own price",
      ),
      request(
        "GET",
        "/menu?category=meals&veg=true&maxPrice=100",
        { status: 200, body: { items: [DOSA, THALI], page: 1, limit: 5, total: 2, pages: 1 } },
        null,
        "Three filters together",
      ),
      request(
        "GET",
        "/menu?category=drinks&maxPrice=5",
        { status: 200, body: { items: [], page: 1, limit: 5, total: 0, pages: 0 } },
        null,
        "No matches: pages is 0",
      ),
      request(
        "GET",
        "/menu?page=9",
        { status: 200, body: { items: [], page: 9, limit: 5, total: 11, pages: 3 } },
        null,
        "A page past the end is empty",
      ),
      request("GET", "/menu?page=0", INVALID, null, "Page 0 is refused"),
      request("GET", "/menu?limit=2.5", INVALID, null, "A fractional limit is refused"),
      request("GET", "/menu?veg=yes", INVALID, null, "veg must be true or false"),
      request("GET", "/menu?category=desserts", INVALID, null, "An unknown category is refused"),
      request("GET", "/menu?maxPrice=cheap", INVALID, null, "maxPrice must be a number"),
      request("GET", "/menu/4", { status: 200, body: THALI }, null, "GET /menu/:id still works"),
    ],
    solution: {
      ...starterOf("r-campuseats-pages"),
      "services/menu.js": EATS_SERVICE,
      "routes/menu.js": EATS_MENU,
    },
    commonMistakes: [
      "Counting total after slicing the page",
      'Comparing veg to the text "true" without checking for other values',
      "Using parseInt, which reads 2.5 as 2 and 5abc as 5",
      "Answering 400 for a page past the end",
    ],
  },
};
