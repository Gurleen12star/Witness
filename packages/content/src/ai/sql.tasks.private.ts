import { p, pyTask, type Built, type PyTest } from "./kit.js";
import { SHOP_SETUP } from "./sql.js";

/** Server only: the SQL tasks. Students write queries as Python strings; tests run them on SQLite. */

const m = (n: number) => `ai-sql-${n}`;
/** Runs a student's query on a fresh copy of the shop and compares every row, in order. */
const rows = (label: string, query: string, expected: string): PyTest => [
  label,
  `${SHOP_SETUP}
got = [tuple(r) for r in conn.execute(${query}).fetchall()]
expect_equal(got, ${expected})
`,
];
const runs = (query: string): PyTest => [
  "The query runs",
  `${SHOP_SETUP}
try:
    conn.execute(${query}).fetchall()
except Exception as error:
    check(False, "SQLite couldn't run the query: " + str(error))
`,
];
const extra = (setup: string, query: string, expected: string, label: string): PyTest => [
  label,
  `${SHOP_SETUP}
conn.executescript("""${setup}""")
got = [tuple(r) for r in conn.execute(${query}).fetchall()]
expect_equal(got, ${expected})
`,
];

export const sqlBuilt: Built[] = [
  pyTask({
    id: "ai-sql-1-easy",
    moduleId: m(1),
    difficulty: "easy",
    title: "Big delivered orders",
    statement: [
      p(
        "Set `QUERY` to SQL that returns the `id` and `amount` of delivered orders of at least 900, largest first.",
      ),
    ],
    examples: [{ input: "orders", output: "[(7, 2100.0), (2, 1200.0), (5, 990.0), (10, 980.0)]" }],
    starter: `
QUERY = """
SELECT
"""
`,
    visible: [
      rows(
        "The four big ones, largest first",
        "QUERY",
        "[(7, 2100.0), (2, 1200.0), (5, 990.0), (10, 980.0)]",
      ),
    ],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO orders VALUES (11, 6, 5000, '2025-05-01', 'cancelled'), (12, 6, 900, '2025-05-02', 'delivered');",
        "QUERY",
        "[(7, 2100.0), (2, 1200.0), (5, 990.0), (10, 980.0), (12, 900.0)]",
        "900 counts; cancelled doesn't",
      ),
    ],
    hints: [
      "Filter with WHERE on two conditions joined by AND.",
      "At least 900 is >= 900.",
      "ORDER BY amount DESC.",
    ],
    solution: `
QUERY = """
SELECT id, amount
FROM orders
WHERE status = 'delivered' AND amount >= 900
ORDER BY amount DESC
"""
`,
    mistakes: ["Using > instead of >=", "Forgetting the status filter"],
    tags: ["select", "where"],
  }),
  pyTask({
    id: "ai-sql-1-medium",
    moduleId: m(1),
    difficulty: "medium",
    title: "Customers who joined in spring",
    statement: [
      p(
        "Set `QUERY` to return the `name` of customers who joined from 1 March 2025 to 31 March 2025 inclusive, alphabetically. Some rows may have no join date: leave them out.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [rows("March joiners", "QUERY", "[('Kabir',), ('Zoya',)]")],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO customers VALUES (7, 'Anu', 'Goa', NULL), (8, 'Dev', 'Goa', '2025-03-31');",
        "QUERY",
        "[('Dev',), ('Kabir',), ('Zoya',)]",
        "The last day counts; unknown dates don't",
      ),
    ],
    hints: [
      "Dates as YYYY-MM-DD text compare correctly.",
      "BETWEEN '2025-03-01' AND '2025-03-31' includes both ends.",
      "ORDER BY name.",
    ],
    solution: `
QUERY = """
SELECT name
FROM customers
WHERE joined BETWEEN '2025-03-01' AND '2025-03-31'
ORDER BY name
"""
`,
    mistakes: ["Using < '2025-03-31', which drops the last day"],
    tags: ["dates", "where"],
  }),
  pyTask({
    id: "ai-sql-1-hard",
    moduleId: m(1),
    difficulty: "hard",
    title: "Clean up messy cities",
    statement: [
      p(
        "City names arrive messy. Set `QUERY` to return the distinct cities of all customers, trimmed of spaces and in lowercase, sorted, ignoring missing cities.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [
      rows("Clean distinct cities", "QUERY", "[('chennai',), ('delhi',), ('jaipur',), ('pune',)]"),
    ],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO customers VALUES (7, 'Anu', '  PUNE ', '2025-05-01'), (8, 'Dev', NULL, '2025-05-02'), (9, 'Tara', 'Goa', '2025-05-03');",
        "QUERY",
        "[('chennai',), ('delhi',), ('goa',), ('jaipur',), ('pune',)]",
        "Spaces, case and NULLs",
      ),
    ],
    hints: [
      "SELECT DISTINCT removes repeats.",
      "LOWER(TRIM(city)) cleans one value.",
      "Filter NULLs with IS NOT NULL.",
    ],
    solution: `
QUERY = """
SELECT DISTINCT LOWER(TRIM(city)) AS city
FROM customers
WHERE city IS NOT NULL
ORDER BY city
"""
`,
    mistakes: ["DISTINCT before cleaning, so 'Pune' and ' pune' both survive"],
    tags: ["text", "distinct"],
  }),
  pyTask({
    id: "ai-sql-2-easy",
    moduleId: m(2),
    difficulty: "easy",
    title: "Revenue by status",
    statement: [
      p(
        "Set `QUERY` to return each `status` with its number of orders and total amount, highest total first.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [
      rows(
        "Three statuses",
        "QUERY",
        "[('delivered', 8, 6765.0), ('returned', 1, 640.0), ('cancelled', 1, 300.0)]",
      ),
    ],
    hidden: [
      runs("QUERY"),
      extra(
        "DELETE FROM orders WHERE status = 'returned';",
        "QUERY",
        "[('delivered', 8, 6765.0), ('cancelled', 1, 300.0)]",
        "Only statuses that exist",
      ),
    ],
    hints: ["GROUP BY status.", "COUNT(*) and SUM(amount).", "ORDER BY the sum, descending."],
    solution: `
QUERY = """
SELECT status, COUNT(*), SUM(amount) AS total
FROM orders
GROUP BY status
ORDER BY total DESC
"""
`,
    mistakes: ["Selecting amount without an aggregate"],
    tags: ["group by"],
  }),
  pyTask({
    id: "ai-sql-2-medium",
    moduleId: m(2),
    difficulty: "medium",
    title: "Repeat buyers",
    statement: [
      p(
        "Set `QUERY` to return `customer_id` and their number of delivered orders, for customers with at least two delivered orders, most orders first, then by id.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [rows("Repeat buyers", "QUERY", "[(1, 3), (5, 2)]")],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO orders VALUES (11, 4, 10, '2025-05-01', 'delivered'), (12, 6, 10, '2025-05-01', 'cancelled'), (13, 6, 10, '2025-05-02', 'cancelled');",
        "QUERY",
        "[(1, 3), (4, 2), (5, 2)]",
        "Cancelled orders don't count",
      ),
    ],
    hints: [
      "Filter delivered rows with WHERE first.",
      "GROUP BY customer_id, count, then HAVING COUNT(*) >= 2.",
      "ORDER BY the count DESC, then customer_id.",
    ],
    solution: `
QUERY = """
SELECT customer_id, COUNT(*) AS n
FROM orders
WHERE status = 'delivered'
GROUP BY customer_id
HAVING COUNT(*) >= 2
ORDER BY n DESC, customer_id
"""
`,
    mistakes: ["Filtering groups with WHERE instead of HAVING"],
    tags: ["group by", "having"],
  }),
  pyTask({
    id: "ai-sql-2-hard",
    moduleId: m(2),
    difficulty: "hard",
    title: "Each customer's latest order",
    statement: [
      p(
        "Set `QUERY` to return `customer_id`, `id` and `amount` of each customer's most recent order (by `placed`), ordered by `customer_id`. Use a window function.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [
      rows(
        "Latest per customer",
        "QUERY",
        "[(1, 10, 980.0), (2, 5, 990.0), (3, 8, 640.0), (4, 6, 150.0), (5, 9, 75.0)]",
      ),
    ],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO orders VALUES (11, 4, 60, '2025-06-01', 'delivered');",
        "QUERY",
        "[(1, 10, 980.0), (2, 5, 990.0), (3, 8, 640.0), (4, 11, 60.0), (5, 9, 75.0)]",
        "A new latest order wins",
      ),
      ["Uses a window function", "check('OVER' in QUERY.upper(), 'Use ROW_NUMBER() OVER (...)')"],
    ],
    hints: [
      "ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed DESC) numbers each customer's orders.",
      "Do that in a subquery.",
      "Keep the rows where the number is 1.",
    ],
    solution: `
QUERY = """
SELECT customer_id, id, amount
FROM (
  SELECT customer_id, id, amount,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed DESC) AS rn
  FROM orders
)
WHERE rn = 1
ORDER BY customer_id
"""
`,
    mistakes: ["MAX(placed) with GROUP BY, then picking a mismatched amount"],
    tags: ["window functions"],
  }),
  pyTask({
    id: "ai-sql-3-easy",
    moduleId: m(3),
    difficulty: "easy",
    title: "Orders with names",
    statement: [
      p(
        "Set `QUERY` to return the customer `name` and order `amount` for every cancelled or returned order, ordered by order id.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [rows("Two problem orders", "QUERY", "[('Ravi', 300.0), ('Meera', 640.0)]")],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO orders VALUES (11, 6, 99, '2025-05-01', 'returned');",
        "QUERY",
        "[('Ravi', 300.0), ('Meera', 640.0), ('Ishan', 99.0)]",
        "A new return shows",
      ),
    ],
    hints: [
      "JOIN customers ON customers.id = orders.customer_id.",
      "status IN ('cancelled', 'returned').",
      "ORDER BY orders.id.",
    ],
    solution: `
QUERY = """
SELECT c.name, o.amount
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.status IN ('cancelled', 'returned')
ORDER BY o.id
"""
`,
    mistakes: ["Joining on the wrong key, orders.id = customers.id"],
    tags: ["joins"],
  }),
  pyTask({
    id: "ai-sql-3-medium",
    moduleId: m(3),
    difficulty: "medium",
    title: "Customers who never ordered",
    statement: [
      p(
        "Set `QUERY` to return the `name` of customers with no orders at all, alphabetically. Use an anti join.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [rows("Only Ishan", "QUERY", "[('Ishan',)]")],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO customers VALUES (7, 'Anu', 'Goa', '2025-05-01');",
        "QUERY",
        "[('Anu',), ('Ishan',)]",
        "A new customer with no orders",
      ),
      ["Uses a LEFT JOIN", "check('LEFT' in QUERY.upper(), 'Use LEFT JOIN with IS NULL')"],
    ],
    hints: [
      "LEFT JOIN orders onto customers.",
      "Unmatched customers have NULL order columns.",
      "WHERE o.id IS NULL.",
    ],
    solution: `
QUERY = """
SELECT c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL
ORDER BY c.name
"""
`,
    mistakes: ["Inner join, which can never return a customer without orders"],
    tags: ["joins", "anti join"],
  }),
  pyTask({
    id: "ai-sql-3-hard",
    moduleId: m(3),
    difficulty: "hard",
    title: "City revenue league",
    statement: [
      p(
        "Set `QUERY` to return every city with its delivered revenue (0 for a city with none) and its rank by revenue (1 is highest, ties share a rank), ordered by rank then city.",
      ),
    ],
    starter: `
QUERY = """
"""
`,
    visible: [
      rows(
        "League table",
        "QUERY",
        "[('Pune', 3450.0, 1), ('Delhi', 3165.0, 2), ('Chennai', 150.0, 3), ('Jaipur', 0.0, 4)]",
      ),
    ],
    hidden: [
      runs("QUERY"),
      extra(
        "INSERT INTO orders VALUES (11, 6, 150, '2025-05-01', 'delivered');",
        "QUERY",
        "[('Pune', 3450.0, 1), ('Delhi', 3165.0, 2), ('Chennai', 150.0, 3), ('Jaipur', 150.0, 3)]",
        "Ties share a rank",
      ),
    ],
    hints: [
      "LEFT JOIN orders with the delivered filter in the ON clause, so cities without sales stay.",
      "COALESCE(SUM(o.amount), 0) turns no sales into 0.",
      "RANK() OVER (ORDER BY revenue DESC) on the grouped result.",
    ],
    solution: `
QUERY = """
SELECT city, revenue, RANK() OVER (ORDER BY revenue DESC) AS rnk
FROM (
  SELECT c.city, COALESCE(SUM(o.amount), 0.0) AS revenue
  FROM customers c
  LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'delivered'
  GROUP BY c.city
)
ORDER BY rnk, city
"""
`,
    mistakes: ["Putting the status filter in WHERE, which drops cities with no delivered orders"],
    tags: ["joins", "window functions"],
  }),
];
