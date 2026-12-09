import type { Task } from "@witness/shared";
import { p, refuses, rows, sql } from "../helpers.js";
import { USES_INDEX } from "./intermediate-tasks.js";

const answer = (code: string) => ({ "answer.sql": code });

/** A canteen's orders in one flat table, with the customer's details repeated on every row. */
export const ORDERS_FLAT = `create table orders_flat (order_id integer, customer_name text, customer_email text, product text, qty integer);
insert into orders_flat values
  (1, 'Asha', 'asha@school.in', 'Tea', 2),
  (2, 'Asha', 'asha@school.in', 'Biscuits', 1),
  (3, 'Ravi', 'ravi@school.in', 'Tea', 1),
  (4, 'Meena', 'meena@school.in', 'Samosa', 3),
  (5, 'Ravi', 'ravi@school.in', 'Samosa', 2);`;

/** Four students to soft-delete from. */
export const STUDENTS_MARKS = `create table students (id integer primary key, name text not null, marks integer not null);
insert into students values (1, 'Asha', 78), (2, 'Ravi', 91), (3, 'Meena', 64), (4, 'Karan', 55);`;

/** Grades to give rights on, and to keep a history of. */
export const GRADES = `create table grades (id integer primary key, student text not null, marks integer not null);
insert into grades values (1, 'Asha', 70), (2, 'Ravi', 80), (3, 'Meena', 60);`;

/** Thirty thousand orders, of which only thirty are new. */
export const ORDERS_MOSTLY_DONE = `create table orders (id integer primary key, status text not null, created_at date not null);
insert into orders select g, case when g % 1000 = 0 then 'new' else 'done' end, date '2025-01-01' + (g % 365) from generate_series(1, 30000) g;`;

/** Three thousand orders spread over ten days. */
export const ORDERS_BY_DAY = `create table orders (id integer primary key, created_at date not null, amount integer not null);
insert into orders select g, date '2025-01-01' + (g % 10), 100 from generate_series(1, 3000) g;`;

/** Three hundred orders, for paging through. */
export const ORDERS_TO_PAGE = `create table orders (id integer primary key, created_at date not null);
insert into orders select g, date '2025-01-01' + (g % 30) from generate_series(1, 300) g;`;

/** PostgreSQL Advanced: designing a schema, backups and safety, and scaling. */
export const pgAdvancedTasks: Task[] = [
  /* ------------------------------------------------------------ Module 7: designing a schema */
  {
    id: "pg-7-easy",
    moduleId: "pg-7",
    difficulty: "easy",
    title: "Split the spreadsheet",
    language: "sql",
    statement: [
      p(
        "The canteen keeps every order in one flat table, with the customer's name and email written out on every row:",
      ),
      sql(
        "orders_flat (order_id, customer_name, customer_email, product, qty)\n  1 | Asha  | asha@school.in  | Tea      | 2\n  2 | Asha  | asha@school.in  | Biscuits | 1\n  3 | Ravi  | ravi@school.in  | Tea      | 1\n  ...",
        "Asha's details are repeated for each of her orders",
      ),
      p(
        "Split it into two tables, and copy the data across. `customers (id integer primary key, name text not null, email text not null unique)` holds each customer **once**. `orders (id integer primary key, customer_id integer not null references customers (id), product text not null, qty integer not null)` keeps the order's own number as its `id`.",
      ),
      p(
        "You may give the customers any ids you like (`row_number()` is handy). Every order must point at the right customer.",
      ),
    ],
    examples: [{ input: "5 flat rows, 3 different customers", output: "3 customers, 5 orders" }],
    starter: answer("-- orders_flat already exists. Make customers and orders, and fill them.\n"),
    visibleChecks: [
      rows(
        "Each customer is there once",
        [
          ["Asha", "asha@school.in"],
          ["Meena", "meena@school.in"],
          ["Ravi", "ravi@school.in"],
        ],
        {
          setup: ORDERS_FLAT,
          query: "select name, email from customers order by name;",
          ordered: true,
        },
      ),
      rows(
        "Joined back together, the orders match the flat table",
        [
          [1, "Asha", "Tea", 2],
          [2, "Asha", "Biscuits", 1],
          [3, "Ravi", "Tea", 1],
          [4, "Meena", "Samosa", 3],
          [5, "Ravi", "Samosa", 2],
        ],
        {
          setup: ORDERS_FLAT,
          query:
            "select o.id, c.name, o.product, o.qty from orders o join customers c on c.id = o.customer_id order by o.id;",
          ordered: true,
        },
      ),
      rows("An order for a customer that does not exist is refused", [[true]], {
        setup: ORDERS_FLAT,
        query: refuses("insert into orders values (99, 12345, 'Tea', 1);", "foreign_key_violation"),
      }),
    ],
    hints: [
      "Two create tables, then two inserts. Fill customers first, because orders points at it.",
      "Fill customers from select distinct customer_name, customer_email from orders_flat. Fill orders by joining orders_flat to customers on the email.",
      "insert into customers select row_number() over (order by email), name, email from (select distinct customer_name as name, customer_email as email from orders_flat) c; then insert into orders select f.order_id, c.id, f.product, f.qty from orders_flat f join customers c on c.email = f.customer_email;",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-7-medium",
    moduleId: "pg-7",
    difficulty: "medium",
    title: "Money, time and rules",
    language: "sql",
    statement: [
      p("Create the table `payments` so that bad data cannot get in:"),
      {
        type: "list",
        items: [
          "`id` an `integer` primary key.",
          "`amount` a `numeric(12, 2)` that is required, and must be **more than 0**.",
          "`status` text, required, `'pending'` unless said otherwise, and only ever `'pending'`, `'paid'` or `'failed'`.",
          "`reference` text, required, and **unique**.",
          "`created_at` a `timestamptz`, required, set to `now()` unless given.",
          "`paid_at` a `timestamptz` that may be empty, but a payment with the status `'paid'` **must** have it.",
        ],
      },
    ],
    examples: [
      { input: "insert (1, 250.50, 'R1')", output: "status pending, created_at set" },
      { input: "amount 0, or status 'refunded'", output: "refused" },
    ],
    starter: answer("-- create table payments (...)\n"),
    visibleChecks: [
      rows(
        "The columns have the right types",
        [
          ["amount", "numeric"],
          ["created_at", "timestamp with time zone"],
          ["id", "integer"],
          ["paid_at", "timestamp with time zone"],
          ["reference", "text"],
          ["status", "text"],
        ],
        {
          query:
            "select column_name::text, data_type::text from information_schema.columns where table_name = 'payments' order by column_name;",
          ordered: true,
        },
      ),
      rows("A new payment is pending, and keeps its amount", [["pending", "250.50"]], {
        query:
          "insert into payments (id, amount, reference) values (1, 250.50, 'R1'); select status, amount::text from payments;",
      }),
      rows("An amount of zero is refused", [[true]], {
        query: refuses(
          "insert into payments (id, amount, reference) values (1, 0, 'R1');",
          "check_violation",
        ),
      }),
    ],
    hints: [
      "Each rule has a place: types and not null in the column, check for conditions, unique for the reference, default for the starting values.",
      "The paid rule compares two columns, so it is a table-level check: check (status <> 'paid' or paid_at is not null).",
      "amount numeric(12, 2) not null check (amount > 0), status text not null default 'pending' check (status in (...)), created_at timestamptz not null default now().",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-7-hard",
    moduleId: "pg-7",
    difficulty: "hard",
    title: "A library that keeps its rules",
    language: "sql",
    statement: [
      p(
        "Design the tables of a small library. Every `id` is an `integer primary key`, with no automatic numbering.",
      ),
      {
        type: "list",
        items: [
          "`members (id, name text not null, email text not null unique)`.",
          "`books (id, title text not null)`.",
          "`copies (id, book_id, barcode text not null unique)`: a copy belongs to a book (required). If a book is deleted, its copies go with it.",
          "`loans (id, copy_id, member_id, borrowed_on date, returned_on date)`: a loan needs a copy and a member that exist. `borrowed_on` is required and today unless given. `returned_on` is empty while the book is out, and can never be **before** `borrowed_on`.",
          "A copy can be out on **one loan at a time**. Once it is returned it may be lent again.",
        ],
      },
    ],
    examples: [
      { input: "Lend copy 1 twice, with the first not returned", output: "The second is refused" },
    ],
    starter: answer(
      "-- members, books, copies and loans, with every rule written into the tables\n",
    ),
    visibleChecks: [
      rows("A loan can be made", [[1]], {
        query: `${LIBRARY_ROWS()}
insert into loans (id, copy_id, member_id, borrowed_on) values (1, 1, 1, '2025-03-01');
select count(*)::int from loans;`,
      }),
      rows("A copy that is already out cannot be lent again", [[true]], {
        query: `${LIBRARY_ROWS()}
insert into loans (id, copy_id, member_id, borrowed_on) values (1, 1, 1, '2025-03-01');
${refuses(
  "insert into loans (id, copy_id, member_id, borrowed_on) values (2, 1, 2, '2025-03-02');",
  "unique_violation",
)}`,
      }),
      rows("A book cannot be returned before it was borrowed", [[true]], {
        query: `${LIBRARY_ROWS()}
${refuses(
  "insert into loans (id, copy_id, member_id, borrowed_on, returned_on) values (1, 1, 1, '2025-03-10', '2025-03-01');",
  "check_violation",
)}`,
      }),
      rows("A returned copy can be lent again", [[2]], {
        query: `${LIBRARY_ROWS()}
insert into loans (id, copy_id, member_id, borrowed_on, returned_on) values (1, 1, 1, '2025-03-01', '2025-03-05');
insert into loans (id, copy_id, member_id, borrowed_on) values (2, 1, 2, '2025-03-06');
select count(*)::int from loans;`,
      }),
    ],
    hints: [
      "Four tables. Make the ones that others point at (members, books) first, then copies, then loans.",
      "The one-loan-at-a-time rule is a unique index on copy_id, but only for rows where returned_on is null.",
      "copies: book_id integer not null references books (id) on delete cascade. loans: check (returned_on is null or returned_on >= borrowed_on), and create unique index ... on loans (copy_id) where returned_on is null.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Module 8: backups and safety */
  {
    id: "pg-8-easy",
    moduleId: "pg-8",
    difficulty: "easy",
    title: "Delete without destroying",
    language: "sql",
    statement: [
      p(
        "The `students` table (`id`, `name`, `marks`) should never lose a row by accident. Do three things:",
      ),
      {
        type: "list",
        ordered: true,
        items: [
          "Add a column `deleted_at` (`timestamptz`) to `students`.",
          "Make a view `active_students` with the columns `id`, `name` and `marks`, of the students whose `deleted_at` is empty.",
          "**Soft delete** Ravi (`id` 2): set his `deleted_at` to `now()`. Do not delete his row.",
        ],
      },
    ],
    examples: [
      { input: "After the soft delete", output: "active_students has 3 rows, students has 4" },
    ],
    starter: answer("-- students already exists\n"),
    visibleChecks: [
      rows(
        "The view hides Ravi",
        [
          [1, "Asha"],
          [3, "Meena"],
          [4, "Karan"],
        ],
        {
          setup: STUDENTS_MARKS,
          query: "select id, name from active_students order by id;",
          ordered: true,
        },
      ),
      rows("Ravi's row is still there", [[4]], {
        setup: STUDENTS_MARKS,
        query: "select count(*)::int from students;",
      }),
      rows("And it is marked as deleted", [[true]], {
        setup: STUDENTS_MARKS,
        query: "select deleted_at is not null from students where id = 2;",
      }),
    ],
    hints: [
      "alter table can add a column. A view is a saved select.",
      "The view's where is deleted_at is null. The soft delete is an update, not a delete.",
      "alter table students add column deleted_at timestamptz; create view active_students as select id, name, marks from students where deleted_at is null; update students set deleted_at = now() where id = 2;",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-8-medium",
    moduleId: "pg-8",
    difficulty: "medium",
    title: "Read only, and nothing more",
    language: "sql",
    statement: [
      p(
        "The `grades` table is read by two kinds of people. Make a role for each, with **only** the rights they need:",
      ),
      {
        type: "list",
        items: [
          "`reporter` may **read** grades (`select`), and do nothing else.",
          "`teacher` may read, **add** and **change** grades, but not delete them.",
        ],
      },
      p("Neither role is a superuser. Start from no rights at all, then `grant`."),
    ],
    examples: [{ input: "reporter tries an insert", output: "permission denied" }],
    starter: answer("-- grades already exists. Make the two roles, and grant them rights.\n"),
    visibleChecks: [
      rows("A reporter can read", [[3]], {
        setup: GRADES,
        query: "set role reporter; select count(*)::int from grades;",
      }),
      rows("A reporter has no other rights", [[true, false, false, false]], {
        setup: GRADES,
        query:
          "select has_table_privilege('reporter', 'grades', 'select'), has_table_privilege('reporter', 'grades', 'insert'), has_table_privilege('reporter', 'grades', 'update'), has_table_privilege('reporter', 'grades', 'delete');",
      }),
      rows("A teacher can read, add and change, but not delete", [[true, true, true, false]], {
        setup: GRADES,
        query:
          "select has_table_privilege('teacher', 'grades', 'select'), has_table_privilege('teacher', 'grades', 'insert'), has_table_privilege('teacher', 'grades', 'update'), has_table_privilege('teacher', 'grades', 'delete');",
      }),
    ],
    hints: [
      "create role makes a role with no rights. grant gives some, on a table, to a role.",
      "One create role and one grant for each of the two roles. List only the rights each needs.",
      "create role reporter; grant select on grades to reporter; create role teacher; grant select, insert, update on grades to teacher;",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-8-hard",
    moduleId: "pg-8",
    difficulty: "hard",
    title: "Remember who changed what",
    language: "sql",
    statement: [
      p(
        "Keep an **audit trail** of the marks in `grades`. Make a table `grades_log` with the columns `grade_id`, `old_marks`, `new_marks` (all integers, required) and `changed_at` (a `timestamptz`, required, set to `now()` unless given).",
      ),
      p(
        "Then write a **trigger**: whenever a row of `grades` is updated and its `marks` really changed, add a row to `grades_log` with the grade's id, the marks before and the marks after. An update that leaves the marks as they were (or changes only the name) writes nothing.",
      ),
    ],
    examples: [
      { input: "update grades set marks = 75 where id = 1", output: "log row (1, 70, 75)" },
    ],
    starter: answer(
      "-- grades already exists. Make grades_log, a trigger function and the trigger.\n",
    ),
    visibleChecks: [
      rows(
        "Changing marks leaves a trail",
        [
          [1, 70, 75],
          [2, 80, 90],
        ],
        {
          setup: GRADES,
          query:
            "update grades set marks = 75 where id = 1; update grades set marks = 90 where id = 2; select grade_id, old_marks, new_marks from grades_log order by grade_id;",
          ordered: true,
        },
      ),
      rows("An update that changes nothing leaves no trail", [[0]], {
        setup: GRADES,
        query:
          "update grades set marks = 70 where id = 1; update grades set student = 'Asha K' where id = 1; select count(*)::int from grades_log;",
      }),
    ],
    hints: [
      "A trigger needs two things: a function that returns trigger, and a create trigger that attaches it to the table.",
      "Use an after update trigger, for each row. In the function, compare new.marks with old.marks and insert only when they differ.",
      "create function ... returns trigger language plpgsql as $$ begin if new.marks is distinct from old.marks then insert into grades_log (grade_id, old_marks, new_marks) values (old.id, old.marks, new.marks); end if; return new; end $$; then create trigger ... after update on grades for each row execute function ...;",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Module 9: scaling */
  {
    id: "pg-9-easy",
    moduleId: "pg-9",
    difficulty: "easy",
    title: "An index for just the new ones",
    language: "sql",
    statement: [
      p(
        "`orders` has 30,000 rows, and only 30 have `status = 'new'`. The app keeps asking for them, oldest first:",
      ),
      sql(
        "select id from orders where status = 'new' order by created_at;",
        "Today this reads the whole table",
      ),
      p(
        "Create an index that makes this query use it, and that is **small**: it should hold only the rows the query wants, not all 30,000.",
      ),
    ],
    examples: [{ input: "30 new orders in 30,000", output: "An index of 30 entries" }],
    starter: answer("-- orders already exists\n"),
    visibleChecks: [
      rows("The query now uses an index", [[true]], {
        setup: ORDERS_MOSTLY_DONE,
        query: USES_INDEX(
          "orders",
          "select id from orders where status = 'new' order by created_at",
        ),
      }),
      rows("It is a partial index", [[true]], {
        setup: ORDERS_MOSTLY_DONE,
        query:
          "select count(*) >= 1 from pg_indexes where tablename = 'orders' and indexdef like '% WHERE %';",
      }),
    ],
    hints: [
      "An index can have a where, so it only holds the rows that match.",
      "Index the column you sort by, created_at, and put the same condition as the query on the index.",
      "create index with any name, on orders (created_at), where status = 'new'.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-9-medium",
    moduleId: "pg-9",
    difficulty: "medium",
    title: "Summaries that are ready",
    language: "sql",
    statement: [
      p(
        "A dashboard asks for each day's sales all day long, and `orders` (`id`, `created_at`, `amount`) is big. Keep the answer ready, instead of working it out every time.",
      ),
      p(
        "Make a **materialized view** `daily_sales` with the columns `day` (the order's `created_at`), `orders` (how many orders that day) and `revenue` (the sum of `amount`), one row per day. Also make a **unique index** on `day`, so it can be refreshed without blocking readers.",
      ),
    ],
    examples: [{ input: "300 orders of 100 on each of 10 days", output: "day, 300, 30000" }],
    starter: answer("-- orders already exists\n"),
    visibleChecks: [
      rows(
        "One row for each day, worked out ahead of time",
        [
          ["2025-01-01", 300, 30000],
          ["2025-01-02", 300, 30000],
          ["2025-01-03", 300, 30000],
          ["2025-01-04", 300, 30000],
          ["2025-01-05", 300, 30000],
          ["2025-01-06", 300, 30000],
          ["2025-01-07", 300, 30000],
          ["2025-01-08", 300, 30000],
          ["2025-01-09", 300, 30000],
          ["2025-01-10", 300, 30000],
        ],
        {
          setup: ORDERS_BY_DAY,
          query: "select day::text, orders::int, revenue::int from daily_sales order by day;",
          ordered: true,
        },
      ),
      rows("It is a materialized view", [[1]], {
        setup: ORDERS_BY_DAY,
        query: "select count(*)::int from pg_matviews where matviewname = 'daily_sales';",
      }),
      rows("A refresh brings in a new order, without blocking readers", [[301, 30500]], {
        setup: ORDERS_BY_DAY,
        query:
          "insert into orders values (99999, '2025-01-01', 500); refresh materialized view concurrently daily_sales; select orders::int, revenue::int from daily_sales where day = '2025-01-01';",
      }),
    ],
    hints: [
      "create materialized view is like create view, but the answer is stored.",
      "Group orders by created_at. A refresh with the word concurrently needs a unique index on the view.",
      "create materialized view daily_sales as select created_at as day, count(*) as orders, sum(amount) as revenue from orders group by created_at; then create unique index on daily_sales (day);",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-9-hard",
    moduleId: "pg-9",
    difficulty: "hard",
    title: "Split a table by month",
    language: "sql",
    statement: [
      p(
        "`events` will grow without end, so split it by month. Make `events` a **partitioned** table, partitioned by range of `created_at`, with the columns `id bigint not null`, `created_at date not null` and `note text`.",
      ),
      p(
        "Add three partitions: `events_2025_01` for January 2025, `events_2025_02` for February 2025, and `events_other` for **everything else** (the default). Rows must land in the right one, with the first day of a month in its own month.",
      ),
    ],
    examples: [{ input: "A row dated 2025-02-01", output: "goes into events_2025_02" }],
    starter: answer("-- create the partitioned table events, and its three partitions\n"),
    visibleChecks: [
      rows(
        "Each row lands in its month, and the rest in the default",
        [
          ["events_2025_01", 1],
          ["events_2025_02", 2],
          ["events_other", 2],
        ],
        {
          query:
            "insert into events values (1, '2025-01-15', 'a'), (2, '2025-02-01', 'b'), (3, '2025-02-28', 'c'), (4, '2025-03-01', 'd'), (5, '2024-12-31', 'e'); select tableoid::regclass::text, count(*)::int from events group by 1 order by 1;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "create table ... partition by range (created_at) makes the parent. Each partition is create table ... partition of events for values from (...) to (...).",
      "The to value is not included, so January is from '2025-01-01' to '2025-02-01'. The last partition says default instead of a range.",
      "The parent table has the three columns and partition by range (created_at). Then events_2025_01, events_2025_02, and create table events_other partition of events default.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------ Test questions */
  {
    id: "pg-at-1",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "The next page",
    language: "sql",
    statement: [
      p(
        "`orders` has `id` and `created_at`. The newest-first list is ordered by `created_at` and then `id`, both descending. The last order shown was `created_at = '2025-01-11'` and `id = 100`. Show the `id` of the **next 3 orders** after it, in that order, without using `offset`.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("The three after the last one shown", [[70], [40], [10]], {
        setup: ORDERS_TO_PAGE,
        ordered: true,
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-at-2",
    moduleId: "pg-test",
    difficulty: "easy",
    title: "Open tickets",
    language: "sql",
    statement: [
      p(
        "`tickets` has `id`, `title` and `closed_at` (empty while a ticket is open). Make a view `open_tickets` with the `id` and `title` of the tickets that are not closed.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows(
        "Only the open tickets show",
        [
          [1, "Printer"],
          [3, "Wi-Fi"],
        ],
        {
          setup: TICKETS_SETUP(),
          query: "select id, title from open_tickets order by id;",
          ordered: true,
        },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-at-3",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Trips that end after they start",
    language: "sql",
    statement: [
      p(
        "`trips` has `id`, `start_date` and `end_date`. Change the table so that a trip can never end **before** it starts. Trips already there are fine.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("A trip that ends before it starts is refused", [[true]], {
        setup: TRIPS_SETUP(),
        query: refuses(
          "insert into trips values (9, '2025-05-10', '2025-05-01');",
          "check_violation",
        ),
      }),
      rows("A one-day trip is fine", [[3]], {
        setup: TRIPS_SETUP(),
        query:
          "insert into trips values (9, '2025-05-10', '2025-05-10'); select count(*)::int from trips;",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-at-4",
    moduleId: "pg-test",
    difficulty: "easy",
    title: "A viewer",
    language: "sql",
    statement: [
      p("Make a role `viewer` that can read the `notes` table, and cannot add, change or delete."),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("Read only", [[true, false, false, false]], {
        setup: NOTES_SETUP(),
        query:
          "select has_table_privilege('viewer', 'notes', 'select'), has_table_privilege('viewer', 'notes', 'insert'), has_table_privilege('viewer', 'notes', 'update'), has_table_privilege('viewer', 'notes', 'delete');",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-at-5",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "One live subscription",
    language: "sql",
    statement: [
      p(
        "`subscriptions` has `id`, `user_id` and `active` (true or false). A user may have **many** old subscriptions, but only **one active** one. Make the database enforce it.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("A second active subscription is refused", [[true]], {
        setup: SUBSCRIPTIONS_SETUP(),
        query: refuses("insert into subscriptions values (9, 1, true);", "unique_violation"),
      }),
      rows("More old subscriptions are fine", [[4]], {
        setup: SUBSCRIPTIONS_SETUP(),
        query:
          "insert into subscriptions values (9, 1, false); select count(*)::int from subscriptions;",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-at-6",
    moduleId: "pg-test",
    difficulty: "hard",
    title: "Last updated, always",
    language: "sql",
    statement: [
      p(
        "`articles` has `id`, `title`, `created_at` and `updated_at` (all set). Write a **trigger** so that every update of a row sets its `updated_at` to `now()`, even when the person updating forgets to.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("An update moves updated_at forward", [[true]], {
        setup: ARTICLES_SETUP(),
        query:
          "update articles set title = 'Changed' where id = 1; select updated_at > '2020-01-01' from articles where id = 1;",
      }),
      rows("Other rows are left alone", [[false]], {
        setup: ARTICLES_SETUP(),
        query:
          "update articles set title = 'Changed' where id = 1; select updated_at > '2020-01-01' from articles where id = 2;",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];

/** Library rows to try loans on: two members, a book with two copies. */
function LIBRARY_ROWS() {
  return `insert into members values (1, 'Asha', 'asha@school.in'), (2, 'Ravi', 'ravi@school.in');
insert into books values (1, 'Learning React');
insert into copies values (1, 1, 'B-001'), (2, 1, 'B-002');`;
}

export function TICKETS_SETUP() {
  return `create table tickets (id integer primary key, title text not null, closed_at timestamptz);
insert into tickets values (1, 'Printer', null), (2, 'Login', now()), (3, 'Wi-Fi', null);`;
}

export function TRIPS_SETUP() {
  return `create table trips (id integer primary key, start_date date not null, end_date date not null);
insert into trips values (1, '2025-01-01', '2025-01-05'), (2, '2025-02-01', '2025-02-01');`;
}

export function NOTES_SETUP() {
  return `create table notes (id integer primary key, body text not null);
insert into notes values (1, 'Buy milk');`;
}

export function SUBSCRIPTIONS_SETUP() {
  return `create table subscriptions (id integer primary key, user_id integer not null, active boolean not null);
insert into subscriptions values (1, 1, false), (2, 1, false), (3, 1, true);`;
}

export function ARTICLES_SETUP() {
  return `create table articles (id integer primary key, title text not null, created_at timestamptz not null, updated_at timestamptz not null);
insert into articles values (1, 'First', '2020-01-01', '2020-01-01'), (2, 'Second', '2020-01-01', '2020-01-01');`;
}
