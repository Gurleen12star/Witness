import { cell, lesson, list, p, quiz, steps, tip, warn } from "./kit.js";
import { OUTLINES, type Outline } from "./outlines.js";

/**
 * SQL for data science, Foundation. Queries run on SQLite through Python's sqlite3, which ships
 * with Python itself, so every query runs in the browser and on the server with no database to
 * install. The data is a small shop of Witness's own: customers, orders and cities.
 */

export const SHOP_SETUP = `
import sqlite3
conn = sqlite3.connect(":memory:")
conn.executescript("""
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, joined TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount REAL, placed TEXT, status TEXT);
INSERT INTO customers VALUES
  (1, 'Asha', 'Pune', '2025-01-10'), (2, 'Ravi', 'Delhi', '2025-02-03'),
  (3, 'Meera', 'Pune', '2025-02-20'), (4, 'Kabir', 'Chennai', '2025-03-05'),
  (5, 'Zoya', 'Delhi', '2025-03-18'), (6, 'Ishan', 'Jaipur', '2025-04-01');
INSERT INTO orders VALUES
  (1, 1, 450, '2025-04-02', 'delivered'), (2, 1, 1200, '2025-04-09', 'delivered'),
  (3, 2, 300, '2025-04-10', 'cancelled'), (4, 3, 820, '2025-04-11', 'delivered'),
  (5, 2, 990, '2025-04-15', 'delivered'), (6, 4, 150, '2025-04-18', 'delivered'),
  (7, 5, 2100, '2025-04-20', 'delivered'), (8, 3, 640, '2025-04-22', 'returned'),
  (9, 5, 75, '2025-04-25', 'delivered'), (10, 1, 980, '2025-04-28', 'delivered');
""")
`;

export const sqlLessons = [
  lesson("ai-sql-1-l1", "Asking a table a question", 13, [
    p(
      "**Goal:** read rows with SELECT, filter them with WHERE, and sort and cut them with ORDER BY and LIMIT.",
    ),
    p(
      "A table is a spreadsheet with rules: every row has the same columns, and every column one type. SQL describes **what** you want, not how to fetch it; the database works out the how.",
    ),
    steps(
      ["FROM", "Which table."],
      ["WHERE", "Which rows to keep."],
      ["SELECT", "Which columns to show, and any calculations."],
      ["ORDER BY / LIMIT", "In what order, and how many."],
    ),
    cell(
      `${SHOP_SETUP}
rows = conn.execute("""
SELECT id, amount, status
FROM orders
WHERE status = 'delivered' AND amount >= 500
ORDER BY amount DESC
LIMIT 3
""").fetchall()
print(rows)
`,
      "Show the three smallest delivered orders instead. What two words change?",
    ),
    tip(
      "Write the clauses in the order the database reads them (FROM, WHERE, SELECT) when you plan a query, then type them in SQL's order.",
    ),
  ]),
  lesson("ai-sql-1-l2", "NULLs, text and dates", 12, [
    p("**Goal:** avoid the three filters that silently return the wrong rows."),
    list([
      "**NULL** means unknown. `x = NULL` is never true; write `x IS NULL`.",
      "**Text** comparison is exact: 'Pune' and 'pune ' differ. Use `LOWER(TRIM(city))` when data is messy.",
      "**Dates** stored as 'YYYY-MM-DD' text sort correctly, so `placed >= '2025-04-15'` works.",
    ]),
    warn("A forgotten NULL check is the most common way a SQL answer is wrong without an error."),
    quiz(
      "ai-sql-1-l2-q1",
      "Which finds customers with no city recorded?",
      ["WHERE city IS NULL", "WHERE city = NULL", "WHERE city == ''"],
      0,
      "Nothing equals NULL, not even NULL. IS NULL is the test for unknown.",
    ),
  ]),
  lesson("ai-sql-2-l1", "Grouping and aggregates", 14, [
    p("**Goal:** turn rows into a summary: one row per group, with counts, sums and averages."),
    p(
      "GROUP BY collapses the rows that share a value into one. Every column you SELECT must either be in the GROUP BY or inside an aggregate like COUNT, SUM, AVG, MIN or MAX.",
    ),
    {
      type: "code",
      language: "sql",
      code: "SELECT status, COUNT(*) AS orders, SUM(amount) AS revenue\nFROM orders\nGROUP BY status\nORDER BY revenue DESC;",
    },
    p("**HAVING** filters groups after they're made, the way WHERE filters rows before."),
    cell(
      `${SHOP_SETUP}
print(conn.execute("""
SELECT customer_id, COUNT(*) AS n, ROUND(AVG(amount), 1) AS avg_amount
FROM orders
WHERE status = 'delivered'
GROUP BY customer_id
HAVING COUNT(*) >= 2
ORDER BY n DESC, customer_id
""").fetchall())
`,
      "Move the status filter into HAVING. Why does SQLite refuse, or give something different?",
    ),
  ]),
  lesson("ai-sql-2-l2", "Window functions", 15, [
    p("**Goal:** rank, run totals and compare with the previous row without collapsing rows."),
    p(
      "A **window function** computes over a set of rows related to the current one, but keeps every row. `OVER (PARTITION BY … ORDER BY …)` says which rows and in what order.",
    ),
    cell(
      `${SHOP_SETUP}
for row in conn.execute("""
SELECT customer_id, placed, amount,
       ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY placed) AS nth,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY placed) AS running
FROM orders
ORDER BY customer_id, placed
"""):
    print(row)
`,
      "Add LAG(amount) OVER (PARTITION BY customer_id ORDER BY placed) to see each order's previous amount.",
    ),
    tip(
      '"Second highest", "latest per user" and "running total" questions in interviews are window functions.',
    ),
  ]),
  lesson("ai-sql-3-l1", "Joins that don't lie", 14, [
    p("**Goal:** combine tables, and know when a join adds or drops rows."),
    list([
      "**INNER JOIN** keeps rows that match on both sides.",
      "**LEFT JOIN** keeps every left row; unmatched right columns are NULL.",
      "**Anti join**: LEFT JOIN then `WHERE right.id IS NULL` finds left rows with no match.",
    ]),
    cell(
      `${SHOP_SETUP}
print(conn.execute("""
SELECT c.name, COUNT(o.id) AS orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY orders DESC, c.name
""").fetchall())
`,
      "Change LEFT JOIN to JOIN. Who disappears, and why?",
    ),
    warn(
      "If a join returns more rows than you expected, the key isn't unique on one side: the join fanned out.",
    ),
  ]),
  lesson("ai-sql-3-l2", "From SQL to pandas", 12, [
    p("**Goal:** pull a query's result into pandas for the analysis SQL is bad at."),
    p(
      "Let the database do filtering, joining and grouping, because it is fast at them and moves less data. Then use pandas for reshaping, plotting and modelling. `pd.read_sql(query, conn)` hands you a DataFrame.",
    ),
    cell(
      `${SHOP_SETUP}
import pandas as pd
df = pd.read_sql("SELECT c.city, o.amount FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status = 'delivered'", conn)
print(df.groupby("city")["amount"].agg(["count", "sum"]).sort_values("sum", ascending=False))
`,
      "Do the same grouping in SQL instead. Which reads more clearly to you?",
    ),
  ]),
];

export const SQL_OUTLINE: Outline = {
  foundation: [
    [
      "Asking a table a question",
      "SELECT, WHERE, ORDER BY and LIMIT on real tables.",
      ["ai-sql-1-l1", "ai-sql-1-l2"],
    ],
    [
      "Grouping and aggregates",
      "GROUP BY, HAVING and the shape of a summary report.",
      ["ai-sql-2-l1", "ai-sql-2-l2"],
    ],
    [
      "Joins that don't lie",
      "Inner, left and anti joins, and the duplicates they create.",
      ["ai-sql-3-l1", "ai-sql-3-l2"],
    ],
  ],
  intermediate: OUTLINES.sql_ds.intermediate,
  advanced: OUTLINES.sql_ds.advanced,
};
