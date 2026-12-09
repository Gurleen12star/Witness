import type { TaskPrivate } from "@witness/shared";
import { refuses, rows } from "../helpers.js";
import {
  ARTICLES_SETUP,
  GRADES,
  NOTES_SETUP,
  ORDERS_BY_DAY,
  ORDERS_FLAT,
  ORDERS_MOSTLY_DONE,
  STUDENTS_MARKS,
  SUBSCRIPTIONS_SETUP,
  TICKETS_SETUP,
  TRIPS_SETUP,
} from "./advanced-tasks.js";
import { PLAN_FN, USES_INDEX } from "./intermediate-tasks.js";

const answer = (code: string) => ({ "answer.sql": code });

/** Two members and a book with two copies, to try loans on. */
const LIBRARY_ROWS = `insert into members values (1, 'Asha', 'asha@school.in'), (2, 'Ravi', 'ravi@school.in');
insert into books values (1, 'Learning React');
insert into copies values (1, 1, 'B-001'), (2, 1, 'B-002');`;

/** Server-only: hidden checks, reference answers and common mistakes for PostgreSQL Advanced. */
export const pgAdvancedTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------------ Module 7: designing a schema */
  "pg-7-easy": {
    hiddenChecks: [
      rows("Two customers cannot share an email", [[true]], {
        setup: ORDERS_FLAT,
        query: refuses(
          "insert into customers (id, name, email) values (999, 'X', 'asha@school.in');",
          "unique_violation",
        ),
      }),
      rows("A customer needs a name", [[true]], {
        setup: ORDERS_FLAT,
        query: refuses(
          "insert into customers (id, name, email) values (998, null, 'z@school.in');",
          "not_null_violation",
        ),
      }),
      rows("An order needs a customer", [[true]], {
        setup: ORDERS_FLAT,
        query: refuses(
          "insert into orders (id, customer_id, product, qty) values (98, null, 'Tea', 1);",
          "not_null_violation",
        ),
      }),
      rows("Three customers and five orders in all", [[3, 5]], {
        setup: ORDERS_FLAT,
        query: "select (select count(*)::int from customers), (select count(*)::int from orders);",
      }),
    ],
    solution: answer(
      "create table customers (\n  id integer primary key,\n  name text not null,\n  email text not null unique\n);\n\ncreate table orders (\n  id integer primary key,\n  customer_id integer not null references customers (id),\n  product text not null,\n  qty integer not null\n);\n\ninsert into customers\nselect row_number() over (order by email), name, email\nfrom (select distinct customer_name as name, customer_email as email from orders_flat) c;\n\ninsert into orders\nselect f.order_id, c.id, f.product, f.qty\nfrom orders_flat f\njoin customers c on c.email = f.customer_email;\n",
    ),
    commonMistakes: [
      "Copying every flat row into customers, so each customer appears several times",
      "Joining on the name, which two customers could share",
      "Forgetting the foreign key or the unique email",
    ],
  },
  "pg-7-medium": {
    hiddenChecks: [
      rows("A negative amount is refused", [[true]], {
        query: refuses(
          "insert into payments (id, amount, reference) values (1, -5, 'R1');",
          "check_violation",
        ),
      }),
      rows("An unknown status is refused", [[true]], {
        query: refuses(
          "insert into payments (id, amount, reference, status) values (1, 5, 'R1', 'refunded');",
          "check_violation",
        ),
      }),
      rows("A reference cannot be used twice", [[true]], {
        query: `insert into payments (id, amount, reference) values (1, 5, 'R1');\n${refuses(
          "insert into payments (id, amount, reference) values (2, 6, 'R1');",
          "unique_violation",
        )}`,
      }),
      rows("A reference is required", [[true]], {
        query: refuses(
          "insert into payments (id, amount, reference) values (1, 5, null);",
          "not_null_violation",
        ),
      }),
      rows("A payment marked paid needs the time it was paid", [[true]], {
        query: refuses(
          "insert into payments (id, amount, reference, status) values (1, 5, 'R1', 'paid');",
          "check_violation",
        ),
      }),
      rows("A paid payment with a time is fine", [[1]], {
        query:
          "insert into payments (id, amount, reference, status, paid_at) values (1, 5, 'R1', 'paid', now()); select count(*)::int from payments;",
      }),
      rows("The time of creation fills itself in", [[true]], {
        query:
          "insert into payments (id, amount, reference) values (1, 5, 'R1'); select created_at is not null from payments;",
      }),
    ],
    solution: answer(
      "create table payments (\n  id integer primary key,\n  amount numeric(12, 2) not null check (amount > 0),\n  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),\n  reference text not null unique,\n  created_at timestamptz not null default now(),\n  paid_at timestamptz,\n  check (status <> 'paid' or paid_at is not null)\n);\n",
    ),
    commonMistakes: [
      "Using real or float for the amount, which is only approximate",
      "timestamp without a time zone",
      "Forgetting the rule that a paid payment has a time",
    ],
  },
  "pg-7-hard": {
    hiddenChecks: [
      rows("Different copies can be out together", [[2]], {
        query: `${LIBRARY_ROWS}
insert into loans (id, copy_id, member_id, borrowed_on) values (1, 1, 1, '2025-03-01'), (2, 2, 1, '2025-03-01');
select count(*)::int from loans;`,
      }),
      rows("A loan needs a member that exists", [[true]], {
        query: `${LIBRARY_ROWS}\n${refuses(
          "insert into loans (id, copy_id, member_id, borrowed_on) values (1, 1, 99, '2025-03-01');",
          "foreign_key_violation",
        )}`,
      }),
      rows("A loan needs a copy that exists", [[true]], {
        query: `${LIBRARY_ROWS}\n${refuses(
          "insert into loans (id, copy_id, member_id, borrowed_on) values (1, 99, 1, '2025-03-01');",
          "foreign_key_violation",
        )}`,
      }),
      rows("Borrowing is today unless said", [[true]], {
        query: `${LIBRARY_ROWS}
insert into loans (id, copy_id, member_id) values (1, 1, 1);
select borrowed_on = current_date from loans;`,
      }),
      rows("A book can come back the day it went out", [[1]], {
        query: `${LIBRARY_ROWS}
insert into loans (id, copy_id, member_id, borrowed_on, returned_on) values (1, 1, 1, '2025-03-01', '2025-03-01');
select count(*)::int from loans;`,
      }),
      rows("Barcodes are unique", [[true]], {
        query: `${LIBRARY_ROWS}\n${refuses("insert into copies values (3, 1, 'B-001');", "unique_violation")}`,
      }),
      rows("Emails are unique", [[true]], {
        query: `${LIBRARY_ROWS}\n${refuses("insert into members values (3, 'Other', 'asha@school.in');", "unique_violation")}`,
      }),
      rows("A copy needs a book", [[true]], {
        query: `${LIBRARY_ROWS}\n${refuses("insert into copies values (3, null, 'B-003');", "not_null_violation")}`,
      }),
      rows("Deleting a book takes its copies with it", [[0]], {
        query: `${LIBRARY_ROWS}
delete from books where id = 1;
select count(*)::int from copies;`,
      }),
      rows("A book whose copy has been lent cannot just disappear", [[true]], {
        query: `${LIBRARY_ROWS}
insert into loans (id, copy_id, member_id, borrowed_on) values (1, 1, 1, '2025-03-01');
${refuses("delete from books where id = 1;", "foreign_key_violation")}`,
      }),
    ],
    solution: answer(
      "create table members (\n  id integer primary key,\n  name text not null,\n  email text not null unique\n);\n\ncreate table books (\n  id integer primary key,\n  title text not null\n);\n\ncreate table copies (\n  id integer primary key,\n  book_id integer not null references books (id) on delete cascade,\n  barcode text not null unique\n);\n\ncreate table loans (\n  id integer primary key,\n  copy_id integer not null references copies (id),\n  member_id integer not null references members (id),\n  borrowed_on date not null default current_date,\n  returned_on date,\n  check (returned_on is null or returned_on >= borrowed_on)\n);\n\ncreate unique index one_open_loan_per_copy on loans (copy_id) where returned_on is null;\n",
    ),
    commonMistakes: [
      "A plain unique on copy_id, which stops a copy ever being lent twice in its life",
      "No check on the return date",
      "on delete cascade on the loans, which would erase the history",
    ],
  },

  /* ------------------------------------------------------------ Module 8: backups and safety */
  "pg-8-easy": {
    hiddenChecks: [
      rows("The other students are not deleted", [[3]], {
        setup: STUDENTS_MARKS,
        query: "select count(*)::int from students where deleted_at is null;",
      }),
      rows("The view has exactly id, name and marks", [["id"], ["name"], ["marks"]], {
        setup: STUDENTS_MARKS,
        query:
          "select column_name::text from information_schema.columns where table_name = 'active_students' order by ordinal_position;",
        ordered: true,
      }),
      rows("Undeleting is one update", [[4]], {
        setup: STUDENTS_MARKS,
        query:
          "update students set deleted_at = null where id = 2; select count(*)::int from active_students;",
      }),
      rows("The marker keeps its time zone", [["timestamp with time zone"]], {
        setup: STUDENTS_MARKS,
        query:
          "select data_type::text from information_schema.columns where table_name = 'students' and column_name = 'deleted_at';",
      }),
    ],
    solution: answer(
      "alter table students add column deleted_at timestamptz;\n\ncreate view active_students as\n  select id, name, marks from students where deleted_at is null;\n\nupdate students set deleted_at = now() where id = 2;\n",
    ),
    commonMistakes: [
      "delete from students, which destroys the row",
      "A view that shows everything, with no where",
      "timestamp without time zone",
    ],
  },
  "pg-8-medium": {
    hiddenChecks: [
      rows(
        "Neither role is a superuser",
        [
          ["reporter", false],
          ["teacher", false],
        ],
        {
          setup: GRADES,
          query:
            "select rolname::text, rolsuper from pg_roles where rolname in ('reporter', 'teacher') order by rolname;",
          ordered: true,
        },
      ),
      rows("A teacher can really change a mark", [[99]], {
        setup: GRADES,
        query:
          "set role teacher; update grades set marks = 99 where id = 1; select marks from grades where id = 1;",
      }),
      rows("Nobody may truncate", [[false, false]], {
        setup: GRADES,
        query:
          "select has_table_privilege('reporter', 'grades', 'truncate'), has_table_privilege('teacher', 'grades', 'truncate');",
      }),
      rows("A reporter really cannot add a row", [[true]], {
        setup: GRADES,
        query: `set role reporter;\n${refuses(
          "insert into grades values (9, 'X', 1);",
          "insufficient_privilege",
        )}`,
      }),
    ],
    solution: answer(
      "create role reporter;\ngrant select on grades to reporter;\n\ncreate role teacher;\ngrant select, insert, update on grades to teacher;\n",
    ),
    commonMistakes: [
      "grant all, which also lets people delete",
      "Making the roles superusers",
      "Granting rights on the wrong table, or to the wrong role",
    ],
  },
  "pg-8-hard": {
    hiddenChecks: [
      rows(
        "One statement changing several rows logs each of them",
        [
          [1, 70, 75],
          [2, 80, 85],
          [3, 60, 65],
        ],
        {
          setup: GRADES,
          query:
            "update grades set marks = marks + 5; select grade_id, old_marks, new_marks from grades_log order by grade_id;",
          ordered: true,
        },
      ),
      rows(
        "Every change is remembered, in order",
        [
          [70, 71],
          [71, 72],
        ],
        {
          setup: GRADES,
          query:
            "update grades set marks = 71 where id = 1; update grades set marks = 72 where id = 1; select old_marks, new_marks from grades_log where grade_id = 1 order by new_marks;",
          ordered: true,
        },
      ),
      rows("Each log row is dated", [[true]], {
        setup: GRADES,
        query:
          "update grades set marks = 71 where id = 1; select changed_at is not null from grades_log;",
      }),
      rows("Adding or deleting a grade is not logged", [[0]], {
        setup: GRADES,
        query:
          "insert into grades values (4, 'X', 50); delete from grades where id = 3; select count(*)::int from grades_log;",
      }),
      rows("The log needs every value", [[true]], {
        setup: GRADES,
        query: refuses(
          "insert into grades_log (grade_id, old_marks, new_marks) values (null, 1, 2);",
          "not_null_violation",
        ),
      }),
    ],
    solution: answer(
      "create table grades_log (\n  id integer generated always as identity primary key,\n  grade_id integer not null,\n  old_marks integer not null,\n  new_marks integer not null,\n  changed_at timestamptz not null default now()\n);\n\ncreate function log_marks() returns trigger language plpgsql as $$\nbegin\n  if new.marks is distinct from old.marks then\n    insert into grades_log (grade_id, old_marks, new_marks)\n    values (old.id, old.marks, new.marks);\n  end if;\n  return new;\nend $$;\n\ncreate trigger grades_audit\n  after update on grades\n  for each row execute function log_marks();\n",
    ),
    commonMistakes: [
      "Logging every update, even when the marks did not change",
      "for each statement instead of for each row, which sees no old and new",
      "Forgetting return new in the function",
    ],
  },

  /* ------------------------------------------------------------ Module 9: scaling */
  "pg-9-easy": {
    hiddenChecks: [
      rows("Every index on orders is small", [[true]], {
        setup: ORDERS_MOSTLY_DONE,
        query:
          "select bool_and(pg_relation_size(i.indexrelid) < 65536) from pg_index i join pg_class c on c.oid = i.indrelid where c.relname = 'orders' and not i.indisprimary;",
      }),
      rows("A narrower query uses it too", [[true]], {
        setup: ORDERS_MOSTLY_DONE,
        query: USES_INDEX(
          "orders",
          "select id from orders where status = 'new' and created_at > '2025-06-01' order by created_at",
        ),
      }),
      rows("The data is untouched", [[30]], {
        setup: ORDERS_MOSTLY_DONE,
        query: "select count(*)::int from orders where status = 'new';",
      }),
    ],
    solution: answer("create index orders_new_idx on orders (created_at) where status = 'new';\n"),
    commonMistakes: [
      "An index on status alone, which holds all 30,000 rows",
      "An index on created_at alone, which is large and not tied to the new orders",
      "A partial index on a different condition from the query's",
    ],
  },
  "pg-9-medium": {
    hiddenChecks: [
      rows("The view has the right columns", [["day"], ["orders"], ["revenue"]], {
        setup: ORDERS_BY_DAY,
        query:
          "select a.attname::text from pg_attribute a where a.attrelid = 'daily_sales'::regclass and a.attnum > 0 order by a.attnum;",
        ordered: true,
      }),
      rows("There is a unique index on it", [[1]], {
        setup: ORDERS_BY_DAY,
        query:
          "select count(*)::int from pg_indexes where tablename = 'daily_sales' and indexdef like 'CREATE UNIQUE INDEX%';",
      }),
      rows("The answer is kept: it is old until refreshed", [[300]], {
        setup: ORDERS_BY_DAY,
        query:
          "insert into orders values (99999, '2025-01-01', 500); select orders::int from daily_sales where day = '2025-01-01';",
      }),
      rows("After a refresh a new day appears", [[11]], {
        setup: ORDERS_BY_DAY,
        query:
          "insert into orders values (99999, '2025-02-01', 500); refresh materialized view concurrently daily_sales; select count(*)::int from daily_sales;",
      }),
    ],
    solution: answer(
      "create materialized view daily_sales as\n  select created_at as day, count(*) as orders, sum(amount) as revenue\n  from orders\n  group by created_at;\n\ncreate unique index daily_sales_day on daily_sales (day);\n",
    ),
    commonMistakes: [
      "A plain view, which works the answer out every time",
      "Forgetting the unique index, so refresh concurrently is refused",
      "Naming the columns differently from the dashboard",
    ],
  },
  "pg-9-hard": {
    hiddenChecks: [
      rows(
        "The first and last days of a month are in that month",
        [
          ["events_2025_01", 2],
          ["events_2025_02", 2],
        ],
        {
          query:
            "insert into events values (1, '2025-01-01', 'a'), (2, '2025-01-31', 'b'), (3, '2025-02-01', 'c'), (4, '2025-02-28', 'd'); select tableoid::regclass::text, count(*)::int from events group by 1 order by 1;",
          ordered: true,
        },
      ),
      rows("events is a partitioned table", [["p"]], {
        query: "select relkind::text from pg_class where relname = 'events';",
      }),
      rows("It has three partitions", [[3]], {
        query: "select count(*)::int from pg_inherits where inhparent = 'events'::regclass;",
      }),
      rows("A query for January does not touch February", [[true]], {
        query: `${PLAN_FN}
select plan_of('select * from events where created_at = ''2025-01-15''') like '%events_2025_01%'
   and plan_of('select * from events where created_at = ''2025-01-15''') not like '%events_2025_02%';`,
      }),
      rows("The id is a bigint", [["bigint"]], {
        query:
          "select data_type::text from information_schema.columns where table_name = 'events' and column_name = 'id';",
      }),
    ],
    solution: answer(
      "create table events (\n  id bigint not null,\n  created_at date not null,\n  note text\n) partition by range (created_at);\n\ncreate table events_2025_01 partition of events\n  for values from ('2025-01-01') to ('2025-02-01');\n\ncreate table events_2025_02 partition of events\n  for values from ('2025-02-01') to ('2025-03-01');\n\ncreate table events_other partition of events default;\n",
    ),
    commonMistakes: [
      "Ranges that overlap or leave a gap, because the to value is not included",
      "No default partition, so a row from another month is refused",
      "A primary key that does not include the partition column",
    ],
  },

  /* ------------------------------------------------------------ Test questions */
  "pg-at-1": {
    hiddenChecks: [
      rows("It works for other data too, using the same cursor", [[94], [82], [70]], {
        setup: `create table orders (id integer primary key, created_at date not null);
insert into orders select g, date '2025-01-01' + (g % 12) from generate_series(1, 130) g;`,
        ordered: true,
      }),
    ],
    solution: answer(
      "select id\nfrom orders\nwhere (created_at, id) < ('2025-01-11', 100)\norder by created_at desc, id desc\nlimit 3;\n",
    ),
    commonMistakes: ["Using offset", "Comparing only created_at, which skips rows on the same day"],
  },
  "pg-at-2": {
    hiddenChecks: [
      rows("A reopened ticket shows up", [[3]], {
        setup: TICKETS_SETUP(),
        query:
          "update tickets set closed_at = null where id = 2; select count(*)::int from open_tickets;",
      }),
      rows("The view has the id and the title", [["id"], ["title"]], {
        setup: TICKETS_SETUP(),
        query:
          "select column_name::text from information_schema.columns where table_name = 'open_tickets' order by ordinal_position;",
        ordered: true,
      }),
    ],
    solution: answer(
      "create view open_tickets as\n  select id, title from tickets where closed_at is null;\n",
    ),
    commonMistakes: ["where closed_at = null, which is never true"],
  },
  "pg-at-3": {
    hiddenChecks: [
      rows("An update cannot break the rule either", [[true]], {
        setup: TRIPS_SETUP(),
        query: refuses("update trips set end_date = '2024-01-01' where id = 1;", "check_violation"),
      }),
    ],
    solution: answer("alter table trips add check (end_date >= start_date);\n"),
    commonMistakes: ["end_date > start_date, which refuses the one-day trip"],
  },
  "pg-at-4": {
    hiddenChecks: [
      rows("The viewer is not a superuser, and cannot truncate", [[false, false]], {
        setup: NOTES_SETUP(),
        query:
          "select (select rolsuper from pg_roles where rolname = 'viewer'), has_table_privilege('viewer', 'notes', 'truncate');",
      }),
    ],
    solution: answer("create role viewer;\ngrant select on notes to viewer;\n"),
    commonMistakes: ["grant all"],
  },
  "pg-at-5": {
    hiddenChecks: [
      rows("Another user can have an active subscription", [[4]], {
        setup: SUBSCRIPTIONS_SETUP(),
        query:
          "insert into subscriptions values (9, 2, true); select count(*)::int from subscriptions;",
      }),
      rows("But not two", [[true]], {
        setup: SUBSCRIPTIONS_SETUP(),
        query: `insert into subscriptions values (9, 2, true);\n${refuses(
          "insert into subscriptions values (10, 2, true);",
          "unique_violation",
        )}`,
      }),
    ],
    solution: answer(
      "create unique index one_active_subscription on subscriptions (user_id) where active;\n",
    ),
    commonMistakes: ["A plain unique on user_id, which refuses the old subscriptions"],
  },
  "pg-at-6": {
    hiddenChecks: [
      rows("An insert is not touched", [[false]], {
        setup: ARTICLES_SETUP(),
        query:
          "insert into articles values (3, 'T', '2020-01-01', '2020-01-01'); select updated_at > '2020-01-01' from articles where id = 3;",
      }),
      rows("Updating every row touches them all", [[2]], {
        setup: ARTICLES_SETUP(),
        query:
          "update articles set title = title; select count(*)::int from articles where updated_at > '2020-01-01';",
      }),
    ],
    solution: answer(
      "create function touch() returns trigger language plpgsql as $$\nbegin\n  new.updated_at := now();\n  return new;\nend $$;\n\ncreate trigger articles_touch\n  before update on articles\n  for each row execute function touch();\n",
    ),
    commonMistakes: ["An after trigger, which cannot change the row being saved"],
  },
};
