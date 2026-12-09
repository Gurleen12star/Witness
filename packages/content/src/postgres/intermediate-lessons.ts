import type { Lesson } from "@witness/shared";
import { check, list, p, sql, tip, warn } from "../helpers.js";

/** PostgreSQL, Intermediate: relationships, indexes, transactions. */
export const pgIntermediateLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 4: relationships */
  {
    id: "pg-4-1",
    title: "Linking tables with foreign keys",
    minutes: 12,
    blocks: [
      p(
        "Real data is about **things that belong to other things**: a student belongs to a department, an order belongs to a customer. You don't repeat the department's details in every student row. You keep departments in their own table, and each student **points at** one.",
      ),
      sql(
        "create table departments (\n  id integer primary key,\n  name text not null\n);\n\ncreate table students (\n  id integer primary key,\n  name text not null,\n  dept_id integer references departments (id)\n);",
        "dept_id points at a row of departments",
      ),
      p(
        "`references departments (id)` makes `dept_id` a **foreign key**. PostgreSQL now guarantees that every `dept_id` is the id of a department that exists, or null. This is called **referential integrity**, and it is why you can trust the data.",
      ),
      sql(
        "insert into departments values (1, 'Computer Science');\ninsert into students values (1, 'Asha', 1);   -- fine\ninsert into students values (2, 'Ravi', 9);    -- error: there is no department 9",
        "A row can't point at something that doesn't exist",
      ),
      p(
        "This shape, one department with many students, is called **one to many**. The 'many' side holds the foreign key.",
      ),
      p(
        "What should happen when a department is deleted but students still point at it? You decide, on the foreign key:",
      ),
      list([
        "By default the delete is **refused**, so no student is left pointing at nothing.",
        "`on delete cascade` deletes the students along with the department.",
        "`on delete set null` keeps the students, and clears their `dept_id`.",
      ]),
      sql(
        "dept_id integer references departments (id) on delete set null",
        "Choosing what a delete does",
      ),
      warn(
        "`cascade` is powerful and quiet. Deleting one parent row can remove thousands of children with no warning. Use it only when a child can't make sense without its parent (an order's lines, a post's comments), and not for something like a student.",
      ),
      tip(
        "A foreign key can be null: a student with no department yet has `dept_id` null. Add `not null` when every row must have a parent.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table authors (id integer primary key, name text not null);\ncreate table books (\n  id integer primary key,\n  title text not null,\n  author_id integer not null references authors (id)\n);\n\ninsert into authors values (1, 'R. K. Narayan');\ninsert into books values (1, 'Malgudi Days', 1);\n\nselect * from books;",
        prompt: "Try adding a book with author_id 5, and read the error PostgreSQL gives.",
      },
      check(
        "pg-4-1-a",
        "A table has `dept_id integer references departments (id)`. Which insert is refused?",
        [
          "dept_id = 1, and department 1 exists",
          "dept_id = null",
          "dept_id = 9, and department 9 does not exist",
          "dept_id = 1, for a second student",
        ],
        2,
        "A foreign key must match an existing row, or be null. Many rows can point at the same parent.",
      ),
      check(
        "pg-4-1-b",
        "Which delete rule is best for the lines of an order, which are meaningless without the order?",
        ["on delete set null", "on delete cascade", "No rule at all", "on delete refuse"],
        1,
        "Order lines can't exist without their order, so removing the order should remove them too.",
      ),
    ],
  },
  {
    id: "pg-4-2",
    title: "Joining tables back together",
    minutes: 12,
    blocks: [
      p(
        "Splitting data across tables keeps it tidy, but you often want it back **together** in one answer: each student with their department's name. That is a **join**.",
      ),
      sql(
        "select students.name, departments.name as department\nfrom students\njoin departments on departments.id = students.dept_id;",
        "Each student, with the name of their department",
      ),
      p(
        "`join ... on` pairs up rows: for each student, find the department whose `id` equals the student's `dept_id`. Two columns are both called `name`, so you write the table in front of each, and rename one with `as`.",
      ),
      p("Long names get tiring. Give each table a short **alias**:"),
      sql(
        "select s.name, d.name as department\nfrom students s\njoin departments d on d.id = s.dept_id;",
        "The same query, shorter",
      ),
      p(
        "A plain `join` (also written `inner join`) **drops** rows with no match: a student with no department disappears from the result. To keep them, use a **left join**: every row from the left table, with nulls where nothing matched.",
      ),
      sql(
        "select d.name, count(s.id) as students\nfrom departments d\nleft join students s on s.dept_id = d.id\ngroup by d.name\norder by d.name;",
        "Every department, even those with no students",
      ),
      warn(
        "When counting with a left join, count a column of the **right** table (`count(s.id)`), not `count(*)`. `count(*)` counts the department's own row even when no student matched, and would give 1 instead of 0.",
      ),
      p(
        "Many to many, such as students and courses (a student takes many courses, a course has many students), needs a third table in the middle, a **junction table**, with a foreign key to each side:",
      ),
      sql(
        "create table enrollments (\n  student_id integer references students (id),\n  course_id integer references courses (id),\n  primary key (student_id, course_id)\n);",
        "The primary key is the pair, so a student can't enrol twice in the same course",
      ),
      tip(
        "Read a join aloud: 'from students, join departments, where the department's id is the student's dept_id'. If you can't say it, the `on` condition is probably wrong, and the result will have far too many rows.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table teams (id integer primary key, name text);\ncreate table players (id integer primary key, name text, team_id integer references teams (id));\ninsert into teams values (1, 'Chennai'), (2, 'Mumbai'), (3, 'Delhi');\ninsert into players values (1, 'Dhoni', 1), (2, 'Rohit', 2), (3, 'Jadeja', 1);\n\nselect t.name, count(p.id) as players\nfrom teams t\nleft join players p on p.team_id = t.id\ngroup by t.name\norder by t.name;",
        prompt: "Change left join to a plain join, and see which team disappears.",
      },
      check(
        "pg-4-2-a",
        "Which join keeps a department that has no students?",
        ["join", "inner join", "left join from departments", "cross join"],
        2,
        "A left join keeps every row of the table on its left, matched or not.",
      ),
      check(
        "pg-4-2-b",
        "Why is `count(s.id)` right and `count(*)` wrong, in a left join from departments?",
        [
          "count(*) is slower",
          "count(*) counts the department's row even with no student",
          "count(s.id) counts the departments",
          "There is no difference",
        ],
        1,
        "With no match, the student columns are null, so count(s.id) skips them and gives 0.",
      ),
    ],
  },

  /* ---------------------------------------------------------------- Module 5: indexes */
  {
    id: "pg-5-1",
    title: "Why queries get slow, and what an index does",
    minutes: 12,
    blocks: [
      p(
        "With ten rows, every query is fast. With ten million, a query that looks the same can take seconds. The reason is how PostgreSQL finds rows. Without help, to answer `where email = 'asha@x.in'` it must read **every row** and compare. That is a **sequential scan**.",
      ),
      p(
        "An **index** is the help. It is a second structure, sorted by the column, that the database can search quickly, the way you find a word in a dictionary without reading every page. You make one with `create index`:",
      ),
      sql(
        "create index users_email_idx on users (email);",
        "Now looking up by email jumps straight to the row",
      ),
      p(
        "You never mention the index in your queries. PostgreSQL decides whether to use it. You can ask what it decided with `explain`:",
      ),
      sql(
        "explain select * from users where email = 'asha@x.in';",
        "Look for 'Index Scan' (used the index) or 'Seq Scan' (read every row)",
      ),
      p("An index isn't free, so don't add one for every column:"),
      list([
        "It takes **disk space**, sometimes as much as the table.",
        "Every `insert`, `update` and `delete` must also update each index, so **writes get slower**.",
        "On a small table, reading everything is already fast, and PostgreSQL will ignore the index.",
      ]),
      p(
        "Add an index for the columns you **search or join on often**, in a table that has many rows.",
      ),
      p("Some things indexes do besides speeding up reads:"),
      list([
        "`create unique index` also **enforces uniqueness**, the way `unique` does. In fact `primary key` and `unique` make an index for you.",
        "An index on **several columns**, `(customer_id, created_at)`, serves queries that filter on the first column and sort or filter by the second. Order matters: it helps `where customer_id = 5`, but not `where created_at > ...` alone.",
      ]),
      warn(
        "Some queries can't use a plain index even when one exists. `where lower(email) = 'asha@x.in'` can't use an index on `email`, because the index holds the original values, not lower-case ones. Index the expression you search by: `create index on users (lower(email))`.",
      ),
      tip(
        "A foreign key does **not** create an index on the column that holds it. Joins and deletes by `dept_id` are slow on a big table until you index `dept_id` yourself.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table items (id integer primary key, sku text, price integer);\ninsert into items select g, 'SKU-' || g, g % 500 from generate_series(1, 20000) g;\ncreate index items_sku_idx on items (sku);\nanalyze items;\n\nexplain select * from items where sku = 'SKU-777';",
        prompt:
          "Remove the create index line and run it again. Does the plan change from an Index Scan to a Seq Scan?",
      },
      check(
        "pg-5-1-a",
        "What is the main price of adding an index?",
        [
          "Queries get slower",
          "Writes get slower, and it uses disk space",
          "It changes your data",
          "You must rewrite your queries",
        ],
        1,
        "Every insert, update and delete must keep the index up to date too.",
      ),
      check(
        "pg-5-1-b",
        "You have an index on `email`. Will `where lower(email) = 'asha@x.in'` use it?",
        [
          "Yes, always",
          "No, the index holds the original values, not lower-case ones",
          "Only for short emails",
          "Only on Mondays",
        ],
        1,
        "An index serves the exact expression it was built on. Build one on lower(email) to serve that query.",
      ),
    ],
  },
  {
    id: "pg-5-2",
    title: "Reading a query plan",
    minutes: 12,
    blocks: [
      p(
        "You don't have to guess whether an index helps. `explain` shows the **plan**: the steps PostgreSQL will take, from the bottom up.",
      ),
      sql(
        "explain select * from orders where customer_id = 42;\n\n-- Index Scan using orders_customer_idx on orders  (cost=0.29..8.31 rows=1 width=40)\n--   Index Cond: (customer_id = 42)",
        "A plan that uses an index",
      ),
      list([
        "**Seq Scan**: read every row. Fine for small tables, slow for large ones.",
        "**Index Scan** or **Bitmap Index Scan**: used an index to find the rows.",
        "**Sort**: put rows in order. An index in the right order can avoid it.",
        "`cost` and `rows` are the planner's **estimates**, so use them to compare plans, not to measure seconds.",
      ]),
      p(
        "The planner relies on **statistics** about your data, such as how many rows and how spread out the values are. `analyze orders;` refreshes them. On a table that just got a lot of new rows, plans can be wrong until you run it (PostgreSQL does it in the background too).",
      ),
      p("Indexes can also remove a **sort**. For this query:"),
      sql(
        "select * from orders\nwhere customer_id = 42\norder by created_at desc\nlimit 5;",
        "The five latest orders of one customer",
      ),
      p(
        "an index on `(customer_id, created_at)` finds that customer's rows **already in date order**, so the plan has no Sort and reads only five rows. Without it, PostgreSQL finds all of the customer's orders and sorts them.",
      ),
      sql(
        "create index orders_customer_created_idx on orders (customer_id, created_at);",
        "One index that serves the filter and the order",
      ),
      warn(
        "Don't trust a plan on a tiny table. With a few hundred rows PostgreSQL correctly prefers a Seq Scan, even with the perfect index. Test with realistic amounts of data, as `generate_series` lets you do.",
      ),
      tip(
        "`explain analyze` actually **runs** the query and adds real timings. Never use it on an `update` or `delete` you don't want to run, unless it is inside a transaction you roll back (the next module).",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table orders (id integer primary key, customer_id integer, created_at date);\ninsert into orders\nselect g, g % 500, date '2025-01-01' + (g % 365) from generate_series(1, 30000) g;\ncreate index orders_customer_created_idx on orders (customer_id, created_at);\nanalyze orders;\n\nexplain select * from orders where customer_id = 42 order by created_at desc limit 5;",
        prompt:
          "Drop the index (delete the create index line) and look for the Sort that appears in the plan.",
      },
      check(
        "pg-5-2-a",
        "In a plan, what does 'Seq Scan' on a big table usually tell you?",
        [
          "The query is perfect",
          "Every row is being read, so an index may help",
          "The table is empty",
          "The query has an error",
        ],
        1,
        "A sequential scan reads the whole table. On a large table, that is the first thing to look at.",
      ),
      check(
        "pg-5-2-b",
        "Which index lets `where customer_id = 5 order by created_at desc limit 5` skip the sort?",
        [
          "An index on (created_at) only",
          "An index on (customer_id, created_at)",
          "An index on (id)",
          "No index can",
        ],
        1,
        "The first column filters the rows, and the second keeps those rows in date order.",
      ),
    ],
  },

  /* ----------------------------------------------------------------- Module 6: transactions */
  {
    id: "pg-6-1",
    title: "All or nothing: transactions",
    minutes: 12,
    blocks: [
      p(
        "Moving ₹500 from Asha's account to Ravi's is **two** changes: take 500 from Asha, add 500 to Ravi. If the server crashes between the two, ₹500 has vanished. The two steps must **both** happen, or **neither**. A **transaction** gives you that.",
      ),
      sql(
        "begin;\n  update accounts set balance = balance - 500 where id = 1;\n  update accounts set balance = balance + 500 where id = 2;\ncommit;",
        "Both changes are saved together at commit",
      ),
      list([
        "`begin` starts the transaction. Nothing you do is visible to anyone else yet.",
        "`commit` makes every change permanent, all at once.",
        "`rollback` throws every change away, as if it never happened.",
      ]),
      p(
        "If any statement inside fails (a constraint is broken, say), PostgreSQL marks the whole transaction as failed, and the only thing left to do is `rollback`. That is what makes it safe: a half-done transfer can never be saved.",
      ),
      p("The four promises of a transaction are called **ACID**:"),
      list([
        "**Atomic**: all of it, or none of it.",
        "**Consistent**: your rules (constraints) hold before and after.",
        "**Isolated**: transactions running at the same time don't see each other's half-finished work.",
        "**Durable**: once committed, it survives a crash.",
      ]),
      p(
        "Every single statement you run on its own is already a tiny transaction. You write `begin ... commit` when **several** statements must succeed together.",
      ),
      p(
        "Constraints are the safety net underneath. If you add `check (balance >= 0)` to the table, then a transfer that would overdraw Asha fails on the first update, and the transaction can't commit.",
      ),
      sql(
        "alter table accounts\n  add constraint balance_not_negative check (balance >= 0);",
        "The database refuses an overdraft, whatever the application does",
      ),
      warn(
        "Forgetting `commit` leaves the transaction open, and your changes are invisible to everyone else and are lost when the connection closes. In an app, a connection that stays 'in transaction' also keeps rows locked, which makes other requests wait.",
      ),
      tip(
        "Keep transactions **short**: do your thinking before `begin`, and commit as soon as the changes are done. A long transaction holds locks that block others.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table accounts (id integer primary key, owner text, balance integer check (balance >= 0));\ninsert into accounts values (1, 'Asha', 1000), (2, 'Ravi', 200);\n\nbegin;\nupdate accounts set balance = balance - 300 where id = 1;\nupdate accounts set balance = balance + 300 where id = 2;\ncommit;\n\nselect * from accounts order by id;",
        prompt: "Replace commit with rollback and run it again. Where did the money go?",
      },
      check(
        "pg-6-1-a",
        "What happens to the changes in a transaction that ends with `rollback`?",
        [
          "They are saved",
          "They are thrown away, as if they never happened",
          "Half are saved",
          "They are saved after a delay",
        ],
        1,
        "rollback undoes everything since begin.",
      ),
      check(
        "pg-6-1-b",
        "Why is a transfer written as ONE transaction?",
        [
          "It runs faster",
          "So both updates are saved, or neither, even after a crash",
          "It avoids needing a table",
          "So other users can see the first half",
        ],
        1,
        "Atomicity: money can't be taken from one account without being added to the other.",
      ),
    ],
  },
  {
    id: "pg-6-2",
    title: "Two people at once",
    minutes: 12,
    blocks: [
      p(
        "A real app has many users at the same time. Two people trying to book the **last seat** at the same moment is the classic trouble. Here is the **wrong** way:",
      ),
      sql(
        "select taken from seats where id = 7;          -- Asha sees: false\nselect taken from seats where id = 7;          -- Ravi sees: false\nupdate seats set taken = true where id = 7;    -- Asha books it\nupdate seats set taken = true where id = 7;    -- Ravi books it too!",
        "Both checked, both booked: one seat, two owners",
      ),
      p(
        "The mistake is **checking and changing in two separate steps**. Between them, someone else can change the row. This is a **race condition**.",
      ),
      p(
        "The fix is to check and change in **one statement**, which PostgreSQL does atomically. Put the check into the `where`:",
      ),
      sql(
        "update seats\nset taken = true\nwhere id = 7 and taken = false\nreturning id;",
        "Books the seat only if it is still free",
      ),
      p(
        "If the seat is free, one row is updated, and `returning` hands back its id. If someone got there first, **no row matches**, nothing changes, and you get zero rows back: that tells your app the booking failed. `returning` gives back the rows that were changed, so you don't need a second query.",
      ),
      p(
        "When you really must read first and then write, based on what you read, **lock the row** while you do:",
      ),
      sql(
        "begin;\nselect balance from accounts where id = 1 for update;   -- others wait here\n-- decide in your app, then:\nupdate accounts set balance = balance - 500 where id = 1;\ncommit;",
        "for update holds the row until commit",
      ),
      list([
        "`for update` makes anyone else who wants to change or lock that row **wait** until you commit or roll back.",
        "Lock rows in the **same order** everywhere. If one transaction locks account 1 then 2, and another locks 2 then 1, each waits for the other forever: a **deadlock**. PostgreSQL notices and cancels one of them.",
      ]),
      warn(
        "Don't add `for update` everywhere 'to be safe'. Locks make other users wait. A conditional `update ... where` is simpler, faster, and needs no lock at all in your code.",
      ),
      tip(
        "Ask of any 'read, then write' code: could someone change this row between the two? If yes, join them into one statement, or lock the row.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table seats (id integer primary key, taken boolean not null default false);\ninsert into seats values (7, false), (8, true);\n\nupdate seats set taken = true where id = 7 and taken = false returning id;",
        prompt:
          "Run it twice in a row, by pressing Run again. What does the second run return? Then try seat 8.",
      },
      check(
        "pg-6-2-a",
        "What is wrong with 'select the seat to see it's free, then update it'?",
        [
          "Nothing, it is the standard way",
          "Someone else can book it between your two steps",
          "update can't change a boolean",
          "select locks the table",
        ],
        1,
        "A race condition: the world can change between checking and changing.",
      ),
      check(
        "pg-6-2-b",
        "What do you get from `update ... where id = 7 and taken = false returning id` if the seat was already taken?",
        ["An error", "One row", "Zero rows, and nothing is changed", "Every seat"],
        2,
        "No row matches the where, so nothing changes and nothing is returned. That is how you know it failed.",
      ),
    ],
  },
];
