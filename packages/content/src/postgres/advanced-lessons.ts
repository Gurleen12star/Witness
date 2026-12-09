import type { Lesson } from "@witness/shared";
import { check, list, p, sql, tip, warn } from "../helpers.js";

/** PostgreSQL, Advanced: designing a schema, backups and safety, and scaling. */
export const pgAdvancedLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 7: designing a schema */
  {
    id: "pg-7-1",
    title: "From a story to tables",
    minutes: 14,
    blocks: [
      p(
        "Designing a schema is deciding **what the things are**, and how they relate, before you type any `create table`. A good design makes the right answers easy to get and the wrong data impossible to store. A bad one is slow, confusing, and full of data that disagrees with itself.",
      ),
      p(
        "Start with the story, in plain words. Say a school wants to track orders for its canteen:",
      ),
      list([
        "A **customer** has a name and an email, and places many orders.",
        "An **order** belongs to one customer, and has several products with a quantity each.",
        "A **product** has a name and a price.",
      ]),
      p(
        "The nouns become **tables**. The facts about each noun become its **columns**. 'Has many' and 'belongs to' become **foreign keys**.",
      ),
      sql(
        "create table customers (\n  id integer generated always as identity primary key,\n  name text not null,\n  email text not null unique\n);\n\ncreate table orders (\n  id integer generated always as identity primary key,\n  customer_id integer not null references customers (id),\n  placed_at timestamptz not null default now()\n);",
        "An order points at its customer, so a customer's details are written down once",
      ),
      p(
        "That is the heart of **normalisation**: write each fact **once**, in the one place it belongs. Imagine instead a single table with a row for every product ordered, repeating the customer's name and email on each row. Change an email and you must find every copy. Miss one and the data now disagrees with itself. This is called an *update anomaly*.",
      ),
      p("Three rules of thumb take you most of the way:"),
      list([
        "**One value in each cell.** Not `'tea, biscuits'` in one column. If a thing can have several values, it needs its own table.",
        "**Every column depends on the whole key.** Product name does not belong on an order line: it depends on the product, not the order.",
        "**Nothing depends on a non-key column.** If city depends on pincode, not on the customer, it belongs elsewhere.",
      ]),
      p(
        "What about **many to many**? An order has many products, and a product is in many orders. Neither table can hold the other's key. A third table, a **join table**, holds one row for each pairing, and anything that belongs to the pairing itself, like the quantity.",
      ),
      sql(
        "create table products (\n  id integer generated always as identity primary key,\n  name text not null,\n  price_paise integer not null check (price_paise >= 0)\n);\n\ncreate table order_items (\n  order_id integer not null references orders (id) on delete cascade,\n  product_id integer not null references products (id),\n  quantity integer not null check (quantity > 0),\n  primary key (order_id, product_id)\n);",
        "The primary key is the pair, so a product appears once in an order",
      ),
      warn(
        "Normalising is not always the answer. A report that is read thousands of times and written once may be faster from a table that repeats some data. Start normalised, then break the rule on purpose, where you have measured a reason.",
      ),
      tip(
        "Money is the classic trap. Use `numeric(12, 2)`, or whole paise in an `integer`. Never `real` or `double precision`: they are approximate, and cents go missing.",
      ),
      check(
        "pg-7-1-a",
        "A `products` table repeats the supplier's phone number on every row. What goes wrong?",
        [
          "Nothing: repeating data is faster",
          "Changing the phone number means finding every row, and missing one leaves the data disagreeing",
          "The table cannot have a primary key",
          "Queries get an error",
        ],
        1,
        "Data written in many places drifts apart. Putting suppliers in their own table means a phone number is stored, and changed, once.",
      ),
      check(
        "pg-7-1-b",
        "Students can join many clubs, and clubs have many students. How do you store it?",
        [
          "A `clubs` column in students, holding a list in text",
          "A third table with a row for each student and club pairing",
          "A column of the first club only",
          "Two copies of both tables",
        ],
        1,
        "A join table keeps one row per pairing, with foreign keys to both sides, and can hold facts about the pairing, like the date joined.",
      ),
    ],
  },
  {
    id: "pg-7-2",
    title: "Rules the database keeps for you",
    minutes: 13,
    blocks: [
      p(
        "Your app will check its input. But apps have bugs, there are several apps, and someone will one day type SQL by hand. The only place that **cannot** be got around is the database itself. So write the rules down there, as **constraints**.",
      ),
      list([
        "`not null`: a value is always required.",
        "`unique`: no two rows may share a value (or a combination of values).",
        "`check (...)`: any condition on the row must be true.",
        "`references`: a foreign key. The row it points at must exist.",
        "`default`: what to store when nothing is given.",
      ]),
      sql(
        "create table loans (\n  id integer generated always as identity primary key,\n  member_id integer not null references members (id),\n  borrowed_on date not null default current_date,\n  returned_on date,\n  check (returned_on is null or returned_on >= borrowed_on)\n);",
        "A table-level check can compare two columns, here that a book is not returned before it was borrowed",
      ),
      p(
        "A constraint can be **partial**. Suppose a copy of a book may be on loan to only one member **at a time**, but over the years it is lent many times. A plain `unique (copy_id)` would be too strict. A *partial unique index* applies only to the rows that match a condition:",
      ),
      sql(
        "create unique index one_open_loan_per_copy\n  on loans (copy_id)\n  where returned_on is null;",
        "Only loans that are still open count, so past loans of the same copy are fine",
      ),
      p(
        "You choose what happens to a row's children when the row goes. That is the foreign key's `on delete`:",
      ),
      list([
        "`restrict` (the default is `no action`): refuse to delete a parent that still has children. Safest.",
        "`cascade`: delete the children too. Right for things that mean nothing alone, like the lines of an order.",
        "`set null`: keep the children, and clear their link.",
      ]),
      p(
        "**Types are constraints too.** A `date` cannot hold 'next Tuesday'. A `numeric(12, 2)` cannot hold a letter. For a small set of fixed choices, a text column with a check keeps things readable, and a custom `enum` type is also fine:",
      ),
      sql(
        "create table payments (\n  id integer generated always as identity primary key,\n  amount numeric(12, 2) not null check (amount > 0),\n  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),\n  paid_at timestamptz\n);",
        "Wrong values are refused at the door, whoever sends them",
      ),
      p(
        "Always store times as `timestamptz` (a time with its zone). `timestamp` without a zone is a bug waiting for the first user in another country.",
      ),
      warn(
        "Adding a constraint to a table that already has bad rows fails. Find and fix the rows first, or add it as `not valid`, and clean the data, and then `validate constraint`. It is much easier to start with the rules than to add them later.",
      ),
      tip(
        "Name your constraints (`constraint paid_has_time check (...)`). The error message then tells you which rule was broken, instead of an automatic name.",
      ),
      check(
        "pg-7-2-a",
        "A book copy may be on loan to one person at a time, but can be lent again after it is returned. What enforces this?",
        [
          "unique (copy_id) on the loans table",
          "A partial unique index on copy_id where returned_on is null",
          "A check that returned_on is not null",
          "Nothing: the app has to do it",
        ],
        1,
        "Only open loans should be unique per copy. A partial index covers exactly those rows, and the database enforces it for every app.",
      ),
      check(
        "pg-7-2-b",
        "Which `on delete` is best for the lines of an order, when the order is deleted?",
        ["restrict", "set null", "cascade", "There is no way to say"],
        2,
        "An order line means nothing without its order, so it should go with it. Cascade does that.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 8: backups and safety */
  {
    id: "pg-8-1",
    title: "Not losing data, ever",
    minutes: 13,
    blocks: [
      p(
        "Data is lost in boring ways: a `delete` with the wrong `where`, a bad deploy, a disk that dies, a person with too much access. A good system does not depend on nobody making a mistake. It makes mistakes **recoverable**.",
      ),
      p(
        "Start with the smallest tool, a **transaction**. Try a change, look at the result, and only then keep it:",
      ),
      sql(
        "begin;\n  delete from students where marks < 35;\n  select count(*) from students;   -- how many are left? is it what you expected?\nrollback;                          -- or commit; once you are sure",
        "rollback undoes everything since begin, as if it never ran",
      ),
      p(
        "**Soft delete** is the next layer. Instead of removing a row, mark it as gone, and hide it with a view. Nothing is lost, and 'undelete' is one update. The cost is that every query must remember the marker, which is what the view is for.",
      ),
      sql(
        "alter table students add column deleted_at timestamptz;\n\ncreate view active_students as\n  select * from students where deleted_at is null;\n\nupdate students set deleted_at = now() where id = 7;",
        "The app reads active_students, and never sees the deleted rows",
      ),
      p(
        "Then **backups**: copies of the data kept somewhere else. There are two kinds, and real systems use both:",
      ),
      list([
        "A **logical backup** (`pg_dump`) is a file of SQL or data that rebuilds the database. Simple, portable, good for small databases and for moving between versions. Restoring means replaying it, so it is slow for large ones.",
        "A **physical backup** with the **write-ahead log** (WAL) copies the files, and keeps every change since. This allows **point-in-time recovery**: restore to 2:59 p.m., a minute before the bad delete. Managed services do this for you.",
      ]),
      warn(
        "A backup you have never restored is only a hope. Try a restore on a different machine on a schedule, and time it. Many teams discover their backups are empty on the day they need them.",
      ),
      p("A few rules that experienced people follow:"),
      list([
        "**3-2-1**: three copies, on two kinds of storage, with one somewhere else (another region).",
        "**Keep a history**, not just last night. A mistake noticed a week later needs the backup from a week ago.",
        "**Write down the restore steps**, and who can do them, before they are needed.",
        "**Encrypt** backups, and keep them as protected as the database itself.",
      ]),
      p(
        "Finally, **audit trails** answer 'who changed this, and from what?'. A trigger can record every change to a table in another table. Even if the row is later changed again, the history remains.",
      ),
      check(
        "pg-8-1-a",
        "You need to undo a bad `delete` that ran an hour ago. Which backup kind lets you restore to just before it?",
        [
          "A nightly logical dump only",
          "A physical backup with the write-ahead log (point-in-time recovery)",
          "A copy of the app's code",
          "None: a delete cannot be undone",
        ],
        1,
        "The WAL records every change, so you can replay the database up to any moment, such as a minute before the mistake.",
      ),
      check(
        "pg-8-1-b",
        "Why is a soft delete often safer than `delete`?",
        [
          "It is faster",
          "The row is only marked, so it can be restored with an update",
          "It saves disk space",
          "It needs no where clause",
        ],
        1,
        "Nothing is destroyed. Setting the marker back to null restores the row.",
      ),
    ],
  },
  {
    id: "pg-8-2",
    title: "Who may do what, and who did what",
    minutes: 13,
    blocks: [
      p(
        "Not everyone who connects to the database should be able to do everything. A report page only needs to **read**. A support person needs to read and fix a few things. Only the app's migration job should change tables. This is the **principle of least privilege**: give each person or program only what it needs.",
      ),
      p(
        "In PostgreSQL, a **role** is a user or a group. You make roles, and `grant` them rights on tables:",
      ),
      sql(
        "create role reporter;\ngrant select on grades to reporter;     -- may read, nothing else\n\ncreate role teacher;\ngrant select, insert, update on grades to teacher;   -- may not delete",
        "Each role gets exactly the rights its work needs",
      ),
      p(
        "Try it by pretending to be the role. `set role reporter` makes the rest of the session act as that role, and `reset role` goes back.",
      ),
      sql(
        "set role reporter;\nselect count(*) from grades;        -- works\ninsert into grades values (9, 90);   -- error: permission denied for table grades\nreset role;",
        "Test the rights you gave, and the ones you did not",
      ),
      p(
        "You can limit rights to **columns** (`grant select (name, marks) on students to reporter` hides the email), and to **rows** with *row-level security*, which adds a rule such as 'a teacher sees only their own classes'. Both stop a mistake in the app from leaking someone else's data.",
      ),
      warn(
        "Never let the app connect as the database owner or `postgres`. If someone finds a hole in the app, they inherit every right the connection has, and can drop everything.",
      ),
      p(
        "A **trigger** runs a function automatically when rows change. A classic use is an **audit trail**: whenever a row is updated, write the old and new values into a history table, with a timestamp.",
      ),
      sql(
        "create function log_marks() returns trigger language plpgsql as $$\nbegin\n  insert into grades_log (grade_id, old_marks, new_marks)\n  values (old.id, old.marks, new.marks);\n  return new;\nend $$;\n\ncreate trigger grades_audit\n  after update on grades\n  for each row execute function log_marks();",
        "old and new are the row before and after the change",
      ),
      p(
        "In a `before` trigger you can also **change** the row (`new.updated_at := now()`) before it is saved, so a column such as *last updated* can never be forgotten by the app.",
      ),
      tip(
        "Triggers are powerful and invisible. Keep them small and boring, and document them: surprising magic in a database is a bad day for the next person.",
      ),
      check(
        "pg-8-2-a",
        "A reporting tool must read grades but never change them. What do you do?",
        [
          "Give it the owner's password",
          "Make a role with only `select` on grades, and connect the tool as that role",
          "Trust the tool not to write",
          "Delete the insert command from PostgreSQL",
        ],
        1,
        "Least privilege: the role cannot write, whatever bugs or attackers the tool has.",
      ),
      check(
        "pg-8-2-b",
        "Inside an update trigger, what are `old` and `new`?",
        [
          "The old and new names of the table",
          "The row as it was before the update, and as it will be after",
          "Two different databases",
          "The previous and next triggers",
        ],
        1,
        "They are the two versions of the row, so a trigger can record exactly what changed.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 9: scaling */
  {
    id: "pg-9-1",
    title: "Making reads cheaper",
    minutes: 14,
    blocks: [
      p(
        "When a database slows down, the first fix is almost never a bigger server. It is **asking better questions** and **keeping answers ready**. Learn these before anything else, because a bigger machine only postpones the day.",
      ),
      p(
        "First, **look at the plan**. `explain` shows how PostgreSQL will run a query. 'Seq Scan' means it reads the whole table. 'Index Scan' means it jumped straight to the rows. If a slow query shows a seq scan on a big table, an index is the usual answer.",
      ),
      p(
        "An index does not have to cover every row. A **partial index** covers only the rows you search for. If 99% of orders are finished and your app keeps asking for the few that are still `new`, index just those: the index is tiny, quick to keep up to date, and just what the query wants.",
      ),
      sql(
        "create index orders_new_idx on orders (created_at) where status = 'new';\n\nselect * from orders where status = 'new' order by created_at;",
        "The query must contain the same condition as the index, or PostgreSQL cannot use it",
      ),
      p(
        "Paging is the next trap. `limit 20 offset 100000` must read and throw away 100,000 rows before it returns the 20, so page 5,000 is much slower than page 1. **Keyset pagination** remembers where the last page ended and starts after it, using an index:",
      ),
      sql(
        "-- the next page, after the last row we showed: (created_at, id) = ('2025-06-01', 500)\nselect id, created_at\nfrom orders\nwhere (created_at, id) < ('2025-06-01', 500)\norder by created_at desc, id desc\nlimit 20;",
        "Compare the pair of columns together, and order by the same pair",
      ),
      p(
        "Some answers are expensive to work out and cheap to keep, like 'sales for each day'. A **materialized view** stores the result of a query as a real table, which you refresh when you want it up to date. Reading it is as quick as reading any table.",
      ),
      sql(
        "create materialized view daily_sales as\n  select created_at::date as day, count(*) as orders\n  from orders\n  group by 1;\n\ncreate unique index on daily_sales (day);\n\nrefresh materialized view concurrently daily_sales;",
        "A unique index lets you refresh without blocking readers",
      ),
      list([
        "**Select only the columns you need.** `select *` drags every column across the network.",
        "**Avoid doing the same query for each row** from the app: that is the N+1 problem again. Join, or ask for all the rows at once.",
        "**Do the work in the database** when it is good at it: filtering, joining and counting are far faster there than in your code.",
      ]),
      warn(
        "More indexes are not free. Each one slows down every insert and update on the table, and takes space. Add the ones your slow queries need, check with `explain`, and remove the rest.",
      ),
      check(
        "pg-9-1-a",
        "A table has 10 million orders, and only 200 are `new`. The app often lists the new ones. What is the best index?",
        [
          "An index on every column",
          "A partial index on the sort column, where status = 'new'",
          "No index: it is only 200 rows",
          "An index on status alone",
        ],
        1,
        "A partial index contains only the 200 rows that matter, so it is tiny and fast, while an index on status alone would still hold 10 million entries.",
      ),
      check(
        "pg-9-1-b",
        "Why is `offset 100000` slow?",
        [
          "PostgreSQL has to read and discard 100,000 rows first",
          "offset is not supported",
          "It locks the table",
          "It makes a copy of the table",
        ],
        0,
        "The database cannot skip ahead without reading. Keyset pagination starts after a known row using an index, so it stays quick on every page.",
      ),
    ],
  },
  {
    id: "pg-9-2",
    title: "When one server is not enough",
    minutes: 13,
    blocks: [
      p(
        "A single well-tuned PostgreSQL server handles a surprising amount: millions of rows and thousands of requests a second. Most apps never need more. But it helps to know the next steps, in the order people take them.",
      ),
      list(
        [
          "**Tune the queries and indexes.** Free, and often a hundred times faster.",
          "**Cache** answers in the app, or in something like Redis, so the database is asked less.",
          "**Pool connections.** Each connection costs memory. A pooler such as PgBouncer shares a few real connections between thousands of clients.",
          "**Add read replicas.** Copies of the database that follow the main one, to answer reads. Writes still go to one place.",
          "**Partition large tables** into smaller pieces inside one database.",
          "**Scale up** to a bigger machine. Simple, and further than people expect.",
          "**Shard** the data across several databases by a key, such as customer. Powerful, and hard, so it is the last step.",
        ],
        true,
      ),
      p(
        "**Replicas** raise a new question: a replica is a little behind the main database (replication lag). A person who saves a change and then reads it from a replica may not see it yet. Read from the main database for the things a person has just changed, and from replicas for everything else.",
      ),
      p(
        "**Partitioning** splits one huge table into several smaller ones that still look like a single table. A table of events can be split by month. Queries that mention a date range touch only the right partitions, and old months can be dropped in a moment instead of deleted row by row.",
      ),
      sql(
        "create table events (\n  id bigint not null,\n  created_at date not null,\n  note text\n) partition by range (created_at);\n\ncreate table events_2025_01 partition of events\n  for values from ('2025-01-01') to ('2025-02-01');\n\ncreate table events_2025_02 partition of events\n  for values from ('2025-02-01') to ('2025-03-01');\n\ncreate table events_other partition of events default;",
        "Each row goes to the partition whose range holds its date, and a default catches the rest",
      ),
      p(
        "The range is **from (included) to (not included)**, so months join up with no gaps and no overlaps. The default partition catches rows that fit nowhere, so an insert from an unexpected month is not refused.",
      ),
      warn(
        "Partitioning helps when queries filter by the partition key, and when you drop old data. If they do not, it just adds complexity. And a primary key on a partitioned table must include the partition column.",
      ),
      p(
        "**Sharding** is different, since the data really lives on different servers. Joins across shards, transactions across shards and moving data between them are hard. Teams that do it use it because they must, and plan it with care.",
      ),
      tip(
        "Know your numbers before you plan to scale: rows, size on disk, requests per second, and the slowest queries. A graph of last month tells you more than any rule of thumb.",
      ),
      check(
        "pg-9-2-a",
        "What does a connection pooler like PgBouncer do?",
        [
          "Makes queries faster by caching rows",
          "Shares a few real database connections between many clients",
          "Copies the database to another server",
          "Encrypts the data",
        ],
        1,
        "Each connection uses memory. A pooler lets thousands of clients share a small number of real connections.",
      ),
      check(
        "pg-9-2-b",
        "A table is partitioned by month. How does an old month get removed quickly?",
        [
          "delete from the table, row by row",
          "Drop (or detach) that month's partition",
          "Truncate the whole table",
          "It cannot be removed",
        ],
        1,
        "A partition is a table of its own. Dropping it frees the space at once, without touching the rest.",
      ),
    ],
  },
];
