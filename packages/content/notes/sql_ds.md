# 4

tasks: pb-dedupe-latest

## 12 | A question inside a question

Which orders are above average? You can't write `WHERE amount > AVG(amount)`: `WHERE` looks at one row at a time, and the average needs all of them. So ask two questions, one inside the other.

```run Show the orders above their own customer's average.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INT, customer TEXT, amount INT);
INSERT INTO orders VALUES (1,'Asha',100),(2,'Asha',500),(3,'Dev',250),(4,'Dev',150),(5,'Mira',900);
""")
print(db.execute("SELECT id, amount FROM orders WHERE amount > (SELECT AVG(amount) FROM orders)").fetchall())
print(db.execute("""SELECT id, customer FROM orders o
WHERE amount > (SELECT AVG(amount) FROM orders WHERE customer = o.customer)""").fetchall())
```

The first inner query runs once. The second mentions `o.customer` from outside, so in principle it runs for each row: that's a **correlated** subquery. It reads well and can be slow.

### Is there one? EXISTS

“Customers with at least one order” needs no join and no counting: `WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)`. A join would show a customer with three orders three times.

! `NOT IN (subquery)` gives **no rows at all** if the subquery holds a single NULL. Use `NOT EXISTS`.

? Why does `WHERE amount > AVG(amount)` fail?

- WHERE looks at single rows, before anything is averaged

* AVG works on text only
* It needs GROUP BY after it
* The names are the same
  = The groups are made after WHERE. A subquery works the average out beforehand.

## 12 | CTEs: give each step a name

A query with three levels of brackets is read from the inside out. `WITH` turns it round: name each step, and read from top to bottom. The name is for a **common table expression**, a CTE.

```run Add a step `best` that keeps only customers with more than 300 in total.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INT, customer TEXT, amount INT, status TEXT);
INSERT INTO orders VALUES (1,'Asha',100,'paid'),(2,'Asha',500,'paid'),(3,'Dev',250,'paid'),(4,'Dev',150,'refunded');
""")
for row in db.execute("""
WITH paid AS (
SELECT customer, amount FROM orders WHERE status = 'paid'
),
totals AS (
SELECT customer, SUM(amount) AS total, COUNT(*) AS orders FROM paid GROUP BY customer
)
SELECT customer, total, total * 1.0 / orders AS average FROM totals ORDER BY total DESC
"""):
print(row)

````

You can test one step at a time: put `SELECT * FROM paid` at the end and look. In an interview, that's also how you think aloud: “first the paid ones, then a total for each customer, then…”

- One step, one job, and a name that says what a **row** stands for.
- The same step can be used twice, for example to compare a month with the one before.
- `WITH RECURSIVE` follows chains, such as who reports to whom.

? What's the main gain of a CTE over a nested subquery?
* It's read from top to bottom, and each step can be tested by itself
- It's always faster
- It saves the result for tomorrow
- It needs no FROM
= Databases often run both the same way. The gain is for people.

# 5
## 12 | Look at your neighbours
`GROUP BY` presses many rows into one. A **window function** works something out over several rows and keeps every row.

```run Rank by amount within each customer: ORDER BY amount DESC.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(customer TEXT, day TEXT, amount INT);
INSERT INTO orders VALUES ('Asha','01',100),('Asha','05',500),('Asha','09',300),('Dev','02',250),('Dev','07',150);
""")
for row in db.execute("""
SELECT customer, day, amount,
       ROW_NUMBER() OVER (PARTITION BY customer ORDER BY day) AS nth,
       SUM(amount)  OVER (PARTITION BY customer ORDER BY day) AS so_far,
       LAG(amount)  OVER (PARTITION BY customer ORDER BY day) AS before
FROM orders"""):
    print(row)
````

`PARTITION BY` says who your neighbours are, `ORDER BY` in which order they stand.

- `ROW_NUMBER` counts 1, 2, 3 whatever comes.
- `RANK` gives equal ones the same place and leaves a gap: 1, 1, 3.
- `DENSE_RANK` leaves none: 1, 1, 2.
- `LAG` and `LEAD` look one row back or ahead.

? Two orders share the largest amount. What do `RANK` and `DENSE_RANK` give the next one?

- 3 and 2

* 2 and 3
* 3 and 3
* 2 and 2
  = RANK counts the rows ahead of it, DENSE_RANK the different values.

## 12 | The newest row for each customer

One pattern solves a third of all SQL interview questions: **the top n in each group**. Number the rows within each group, then keep the first ones.

```run Give the two newest for each customer.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE visits(customer TEXT, day TEXT, page TEXT);
INSERT INTO visits VALUES ('Asha','01','home'),('Asha','09','cart'),('Dev','02','home'),('Dev','07','help'),('Dev','08','pay');
""")
print(db.execute("""
WITH numbered AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer ORDER BY day DESC) AS nth FROM visits
)
SELECT customer, day, page FROM numbered WHERE nth = 1
""").fetchall())
```

Why the extra step? Windows are worked out **after** `WHERE`, so `WHERE ROW_NUMBER() … = 1` isn't allowed. Name the column in one step, filter in the next.

### A frame: the last three rows

`AVG(amount) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)` is a moving average over three rows. Mind the word **rows**: if a day is missing, it's three rows and not three days. Fill in the missing days first.

! With `ORDER BY` in the window and no frame, `SUM` runs up to the current row _and all that are equal to it_. Two orders on the same day get the same running total. Add the id to the order.

? Why can't you write `WHERE ROW_NUMBER() OVER (…) = 1`?

- WHERE runs before window functions are worked out

* ROW_NUMBER starts at 0
* It needs a GROUP BY
* Only MySQL allows it
  = FROM, WHERE, GROUP BY, HAVING, then windows, then ORDER BY. Use a CTE in between.

# 6

tasks: pb-sessions

## 11 | Dates are where reports go wrong

“Sales in March” sounds simple. `BETWEEN '2026-03-01' AND '2026-03-31'` loses nearly the whole last day if the column has a time: `2026-03-31 14:00` comes _after_ `2026-03-31`.

```run Count March orders with BETWEEN as well. Which one is lost?
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders(id INT, placed TEXT);
INSERT INTO orders VALUES (1,'2026-02-28 23:50:00'),(2,'2026-03-01 00:00:00'),(3,'2026-03-31 14:00:00'),(4,'2026-04-01 00:00:00');
""")
print(db.execute("""SELECT id FROM orders
WHERE placed >= '2026-03-01' AND placed < '2026-04-01'""").fetchall())
print(db.execute("SELECT strftime('%Y-%m', placed) AS month, COUNT(*) FROM orders GROUP BY month").fetchall())
```

Always write **from, and before the next**: `>= start AND < end`. It works for days, months and seconds, and never counts a moment twice.

- PostgreSQL: `date_trunc('month', placed)`. SQLite: `strftime`. The names differ, the idea is the same.
- Time zones: a column in UTC has to be turned into Indian time **before** you cut off the day.
- A month without orders gives no row. Join from a list of all months if you want to see the 0.

? Which filter catches all of 31 March, and nothing of April?

- `placed >= '2026-03-31' AND placed < '2026-04-01'`

* `placed = '2026-03-31'`
* `placed <= '2026-03-31'`
* `placed BETWEEN '2026-03-31' AND '2026-04-01'`
  = The last one also takes the first moment of April.

## 13 | Cohorts: do people come back?

10,000 users this month, and 10,000 last month. Healthy? Perhaps they're the same people, or all new ones who leave at once. A **cohort** groups people by the month they joined, and follows each group.

```run Turn the counts into shares of month 0.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE visits(user INT, month INT);
INSERT INTO visits VALUES (1,1),(1,2),(1,3),(2,1),(3,1),(3,3),(4,2),(4,3),(5,2);
""")
for row in db.execute("""
WITH first AS (SELECT user, MIN(month) AS joined FROM visits GROUP BY user)
SELECT joined, month - joined AS after, COUNT(DISTINCT v.user) AS people
FROM visits v JOIN first f ON f.user = v.user
GROUP BY joined, after ORDER BY joined, after"""):
    print(row)
```

Read a row across: of 3 who joined in month 1, how many were there 1 and 2 months later? Read a column down: do newer groups stay better than older ones? That's how you see whether the product improves.

: First month | For each user, `MIN(month)`.
: Distance | The month of a visit minus the first month.
: Count | Different users, never visits.

! The newest groups haven't had their third month yet. Leave those cells empty: 0 would look like everybody left.

? Total users grow every month, but each cohort loses 90% after a month. What's going on?

- New sign-ups hide that nobody stays

* The product is healthy
* The query is wrong
* Old users come back
  = A leaking bucket under an open tap. Only cohorts show the hole.

# 7

tasks: pb-funnel

## 12 | Where do they drop out?

Visited, put in the cart, paid. For each step, count the people who got there **after** the step before. Counting each step by itself lets somebody “pay” who never had a cart.

```run User 3 paid without a cart. Is he counted?
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE events(user INT, step TEXT, at INT);
INSERT INTO events VALUES (1,'visit',1),(1,'cart',2),(1,'pay',3),(2,'visit',1),(2,'cart',5),(3,'visit',2),(3,'pay',4);
""")
print(db.execute("""
WITH v AS (SELECT user, MIN(at) AS at FROM events WHERE step='visit' GROUP BY user),
     c AS (SELECT e.user, MIN(e.at) AS at FROM events e JOIN v ON v.user=e.user AND e.at>v.at WHERE step='cart' GROUP BY e.user),
     p AS (SELECT e.user, MIN(e.at) AS at FROM events e JOIN c ON c.user=e.user AND e.at>c.at WHERE step='pay' GROUP BY e.user)
SELECT (SELECT COUNT(*) FROM v), (SELECT COUNT(*) FROM c), (SELECT COUNT(*) FROM p)""").fetchone())
```

Give the funnel a time limit as well: “paid within 7 days of the visit”. Otherwise older groups always look better, since they had more time.

The largest drop isn't always the one to repair. If 90% leave after the first page, most were never going to buy. Ask where people drop out who **wanted** to go on.

? Step 1 has 1,000 people, step 2 has 300, step 3 has 240. Where's the largest drop in share?

- From step 1 to 2: 70% leave

* From step 2 to 3
* Both are equal
* It can't be known
  = From 2 to 3, only 20% leave.

## 12 | Metrics that can't be misread

“Active users: 50,000” means nothing until you say what _active_ is. Opened the app? Did something useful? A good metric comes with its definition, its time and its unit.

```run Which day had most active users? Which had most orders per active user?
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE days(day INT, user INT, orders INT);
INSERT INTO days VALUES (1,1,1),(1,2,0),(1,3,0),(1,4,1),(2,1,2),(2,2,1);
""")
for row in db.execute("""SELECT day, COUNT(DISTINCT user) AS active, SUM(orders) AS orders,
ROUND(1.0 * SUM(orders) / COUNT(DISTINCT user), 2) AS per_user FROM days GROUP BY day"""):
    print(row)
```

- **DAU / MAU**: of those who came this month, how many come on a normal day? 0.5 is a habit, 0.05 an occasional visit.
- **Average or share?** One shop with 10,000 orders lifts the average. Say how many ordered at all, too.
- **A guard beside it**: more orders _and_ more returns isn't a win.

! Never add up daily users to get monthly users. Someone who comes every day would count 30 times.

? Averages per city look fine, but the average of these averages is wrong for the country. Why?

- Small cities count as much as large ones

* Averages can't be negative
* Cities overlap
* SQL rounds
  = Divide the total by the total number of people instead.

# 8

## 12 | Why is this query slow?

Without an index, the database reads the **whole table** to find one customer: like searching for a word in a book by reading every page. An **index** is the alphabetical list at the back.

```run Ask by name instead of by id. What does the plan say?
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE customers(id INT, name TEXT, city TEXT)")
db.executemany("INSERT INTO customers VALUES (?,?,?)", [(i, f"n{i}", "Pune") for i in range(5000)])
ask = "EXPLAIN QUERY PLAN SELECT * FROM customers WHERE id = 4000"
print(db.execute(ask).fetchone()[3])
db.execute("CREATE INDEX by_id ON customers(id)")
print(db.execute(ask).fetchone()[3])
```

`SCAN` reads everything, `SEARCH` jumps to the place. `EXPLAIN` shows which one it is, before you wait for it.

### When the index isn't used

- `WHERE LOWER(name) = 'asha'`: the list is sorted by name and not by its small letters.
- `LIKE '%sha'`: you can't look up a word by its end.
- An index on (city, day) helps with city, and with city and day, but not with day alone.
- If half the table fits, reading all of it is quicker.

! Every index makes writing slower, since the list has to be kept in order. Add one for a query you have, and not for one you might have.

? An index on (city, day) exists. Which filter can't use it well?

- `WHERE day = '2026-03-01'`

* `WHERE city = 'Pune'`
* `WHERE city = 'Pune' AND day = '2026-03-01'`
* `WHERE city = 'Pune' ORDER BY day`
  = It's like a phone book sorted by surname: useless for first names.

## 11 | Read less

The quickest row is the one that's never read.

: Filter early | Before the join and not after it, if the database doesn't do it by itself.
: Only the columns you need | In column stores such as BigQuery, `SELECT *` reads, and bills, every column.
: Group before you join | One row for each customer instead of millions of orders.
: No query in a loop | One query for 500 customers beats 500 queries: each trip costs time.

```run Make it 2,000 customers. How does each of the two times grow?
import sqlite3, time

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders(customer INT, amount INT)")
db.executemany("INSERT INTO orders VALUES (?,?)", [(i % 300, i) for i in range(30000)])
t = time.perf_counter()
one = {c: db.execute("SELECT SUM(amount) FROM orders WHERE customer=?", (c,)).fetchone()[0] for c in range(300)}
slow = time.perf_counter() - t
t = time.perf_counter()
two = dict(db.execute("SELECT customer, SUM(amount) FROM orders GROUP BY customer"))
print(one == two, f"{slow / (time.perf_counter() - t):.0f} times as slow")
```

**Partitions**: huge tables are cut up by day. `WHERE day = '2026-03-01'` then opens one of 1,000 pieces. Wrap the column in a function, and it opens them all.

For a page with a list, don't use `OFFSET 100000`: the database reads and throws away 100,000 rows. Remember the last id and ask for `WHERE id > …` instead.

? A dashboard asks the database once for each of 1,000 shops. What helps most?

- One query with GROUP BY shop

* A faster network
* An index on the amount
* More shops per page
  = A thousand trips become one, and the table is read once.

# 9

tasks: pb-join-left

## 12 | The same question in pandas

You'll use both: SQL where the data lies, pandas for what comes afterwards. The words differ, the thoughts don't.

```run Write "customers with a total above 300" in pandas: SQL's HAVING.
import pandas as pd

orders = pd.DataFrame({"customer": ["Asha", "Asha", "Dev"], "amount": [100, 500, 250], "status": ["paid", "paid", "refunded"]})
paid = orders[orders["status"] == "paid"]                                  # WHERE
totals = paid.groupby("customer", as_index=False).agg(total=("amount", "sum"))  # GROUP BY
print(totals.sort_values("total", ascending=False).head(10))              # ORDER BY … LIMIT
```

- `SELECT a, b` is `df[["a", "b"]]`.
- `JOIN` is `df.merge(other, on="id", how="left")`.
- `ROW_NUMBER() OVER (PARTITION BY c ORDER BY d)` is `df.sort_values("d").groupby("c").cumcount() + 1`.
- `LAG(x)` is `groupby("c")["x"].shift(1)`.

! Three traps. pandas drops rows with an empty key in `groupby`, SQL keeps NULL as a group. pandas joins empty keys with each other, SQL never does. And `COUNT(x)` skips NULL while `len` doesn't.

? Which pandas line is `LAG(amount) OVER (PARTITION BY customer ORDER BY day)`?

- `df.sort_values("day").groupby("customer")["amount"].shift(1)`

* `df["amount"].shift(1)`
* `df.groupby("customer")["amount"].cumsum()`
* `df["amount"].diff()`
  = Without groupby, Dev's first order would look back at Asha's last.

## 11 | Who should do the work?

A table of 200 million rows, and you want a total for each city. Loading it into pandas moves 200 million rows over the network to throw nearly all of them away. Let the database group, and fetch 500 rows.

```run Pass the city as a parameter: WHERE city = ? and params=("Pune",).
import sqlite3
import pandas as pd

db = sqlite3.connect(":memory:")
pd.DataFrame({"city": ["Pune", "Pune", "Agra"], "amount": [10, 20, 5]}).to_sql("orders", db, index=False)
print(pd.read_sql("SELECT city, SUM(amount) AS total FROM orders GROUP BY city", db))
```

- **Database**: filter, join, group. It has indexes, and the data is there.
- **pandas**: reshape, plot, features with awkward rules, anything you try ten times.
- **In between**: DuckDB runs SQL on files and DataFrames on your laptop, often faster than pandas.

! Never build a query with an f-string from user input. `name = "x'; DROP TABLE orders; --"` is an old joke that still works. Use parameters: `WHERE name = ?`.

? Where should 200 million rows be summed up by city?

- In the database

* In pandas
* In Excel
* In a Python loop
  = Move the question to the data. The answer has a few hundred rows.

# 10 | Modelling Data in SQL | Tables that stay right when they grow: keys, types and changes over time.

## 12 | Tables that can't contradict themselves

Put the customer's city into every order, and one day Asha has two cities. Which one is right? Store each fact **once**, and point to it: that's normalising.

```run Try to add an order for customer 99. Then one with a negative amount.
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")
db.executescript("""
CREATE TABLE customers(id INTEGER PRIMARY KEY, phone TEXT NOT NULL UNIQUE);
CREATE TABLE orders(id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  amount INTEGER NOT NULL CHECK (amount >= 0));
INSERT INTO customers VALUES (1, '900');
INSERT INTO orders VALUES (1, 1, 250);
""")
try:
    db.execute("INSERT INTO orders VALUES (2, 99, 100)")
except sqlite3.IntegrityError as error:
    print(error)
```

The database keeps your promises even when a program has a mistake:

- **PRIMARY KEY**: one row, one identity.
- **REFERENCES**: no order without its customer.
- **UNIQUE, NOT NULL, CHECK**: no two accounts with one phone, no empty amounts, none below 0.

Store money as whole paise and never as a float: 0.1 + 0.2 isn't 0.3.

? Where's the best place for the rule “an amount is never negative”?

- In the database as a CHECK, and in the app as well

* Only in the app
* In a comment
* In the monthly report
  = Apps change and scripts go round them. The table is the last guard, and the app gives the friendly message.

## 12 | What was true back then?

Asha moves from Pune to Delhi. Overwrite her city, and last year's sales move to Delhi as well. For reports, keep **versions** with a start and an end.

```run Ask for the city on 2026-09-01.
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE homes(customer INT, city TEXT, since TEXT, until TEXT);
INSERT INTO homes VALUES (1,'Pune','2025-01-01','2026-06-01'),(1,'Delhi','2026-06-01',NULL);
CREATE TABLE orders(id INT, customer INT, day TEXT);
INSERT INTO orders VALUES (1,1,'2026-02-10'),(2,1,'2026-07-01');
""")
print(db.execute("""SELECT o.id, h.city FROM orders o JOIN homes h
ON h.customer = o.customer AND o.day >= h.since AND (h.until IS NULL OR o.day < h.until)""").fetchall())
```

Each order finds the city that was true **on its day**. Data people call it a slowly changing dimension of type 2.

It matters even more for ML. To train on last March, every input must be what you knew **in March**. Today's value would tell the model about the future.

- **Facts**: what happened, such as orders. Many rows, never changed.
- **Dimensions**: who, what and where, such as customers. Few rows, with versions.

? You train a model on last year's loans and join today's income. What's wrong?

- The income may have changed because of what happened afterwards

* Nothing
* Income isn't a number
* Joins lose rows
  = It leaks the future into the past. Join the version that was valid on the day of the loan.
