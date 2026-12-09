import type { Task } from "@witness/shared";
import { p, refuses, rows, sql } from "../helpers.js";

const answer = (code: string) => ({ "answer.sql": code });

/** The school: departments, and students who each belong to one (or to none yet). */
export const SCHOOL = `create table departments (id integer primary key, name text not null);
create table students (id integer primary key, name text not null, dept_id integer references departments (id));
insert into departments values (1, 'Computer Science'), (2, 'Electronics'), (3, 'Mechanical'), (4, 'Civil');
insert into students values
  (1, 'Asha', 1), (2, 'Ravi', 1), (3, 'Meena', 2), (4, 'Karan', 2),
  (5, 'Divya', 1), (6, 'Imran', 3), (7, 'Sneha', null);`;

const SCHOOL_TABLES = sql(
  "departments            students\n id | name                id | name  | dept_id\n  1 | Computer Science     1 | Asha  | 1\n  2 | Electronics          2 | Ravi  | 1\n  3 | Mechanical           3 | Meena | 2\n  4 | Civil                4 | Karan | 2\n                         5 | Divya | 1\n                         6 | Imran | 3\n                         7 | Sneha | (no department)",
  "The two tables",
);

/** Students and courses, with no table yet to say who takes what. */
export const COLLEGE = `create table students (id integer primary key, name text not null);
create table courses (id integer primary key, title text not null);
insert into students values (1, 'Asha'), (2, 'Ravi'), (3, 'Meena');
insert into courses values (1, 'HTML'), (2, 'CSS'), (3, 'JavaScript');`;

/** A function that gives back the plan PostgreSQL chooses for a query, so a check can read it. */
export const PLAN_FN = `create function plan_of(q text) returns text language plpgsql as $f$
declare r record; plan text := '';
begin
  for r in execute 'explain ' || q loop plan := plan || r."QUERY PLAN" || E'\\n'; end loop;
  return plan;
end $f$;`;

/** Twenty thousand users: too many to read one by one, few enough to build in a moment. */
export const USERS = `create table users (id integer primary key, email text not null, name text);
insert into users select g, 'user' || g || '@example.in', 'User ' || g from generate_series(1, 20000) g;`;

/** Thirty thousand orders from five hundred customers. */
export const ORDERS = `create table orders (id integer primary key, customer_id integer not null, status text, created_at date not null);
insert into orders select g, g % 500, case when g % 3 = 0 then 'paid' else 'new' end, date '2025-01-01' + (g % 365) from generate_series(1, 30000) g;`;

/** Three accounts to move money between. */
export const ACCOUNTS = `create table accounts (id integer primary key, owner text not null, balance integer not null);
insert into accounts values (1, 'Asha', 1000), (2, 'Ravi', 200), (3, 'Meena', 500);`;

const ACCOUNTS_TABLE = sql(
  "id | owner | balance\n 1 | Asha  | 1000\n 2 | Ravi  | 200\n 3 | Meena | 500",
  "The accounts table",
);

/** What the planner chose, as a yes or no: true if it read through an index. */
export const USES_INDEX = (table: string, query: string) =>
  `${PLAN_FN}\nanalyze ${table};\nselect plan_of('${query.replace(/'/g, "''")}') like '%Index%';`;

/** PostgreSQL Intermediate: relationships, indexes, transactions. */
export const pgIntermediateTasks: Task[] = [
  /* --------------------------------------------------------------- Module 4: relationships */
  {
    id: "pg-4-easy",
    moduleId: "pg-4",
    difficulty: "easy",
    title: "Students and their departments",
    language: "sql",
    statement: [
      p(
        "Show each student's `name` and the `name` of their department, in that order, alphabetically by the student's name. A student who has no department yet is left out.",
      ),
      SCHOOL_TABLES,
    ],
    examples: [
      {
        input: "select ...",
        output: "Asha Computer Science\nDivya Computer Science\nImran Mechanical ...",
      },
    ],
    starter: answer("-- Join students to departments.\n"),
    visibleChecks: [
      rows(
        "Each student with their department, Sneha left out",
        [
          ["Asha", "Computer Science"],
          ["Divya", "Computer Science"],
          ["Imran", "Mechanical"],
          ["Karan", "Electronics"],
          ["Meena", "Electronics"],
          ["Ravi", "Computer Science"],
        ],
        { setup: SCHOOL, ordered: true },
      ),
    ],
    hints: [
      "The two tables are linked by a number: the student's dept_id is the id of a department.",
      "Use join ... on to pair them up. Both tables have a name column, so say which one you mean, with the table's name or a short alias in front.",
      "from students joined to departments on the department's id being equal to the student's dept_id, then select the student's name and the department's name, and order by the student's name.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-4-medium",
    moduleId: "pg-4",
    difficulty: "medium",
    title: "Every department, with its head count",
    language: "sql",
    statement: [
      p(
        "Show every department's `name` and how many students it has, **including departments with none**. Most students first; when two departments have the same number, alphabetically.",
      ),
      SCHOOL_TABLES,
    ],
    examples: [
      { input: "select ...", output: "Computer Science 3\nElectronics 2\nMechanical 1\nCivil 0" },
    ],
    starter: answer("-- Count the students in every department.\n"),
    visibleChecks: [
      rows(
        "Civil appears, with 0 students",
        [
          ["Computer Science", 3],
          ["Electronics", 2],
          ["Mechanical", 1],
          ["Civil", 0],
        ],
        { setup: SCHOOL, ordered: true },
      ),
    ],
    hints: [
      "A plain join drops a department that no student matches. You need a join that keeps every department.",
      "Use a left join from departments. Then count a column of the students table, because counting rows would count the empty department as 1.",
      "from departments left join students on the student's dept_id equal to the department's id, group by the department's name, count the student's id, and order by that count descending and then the name.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-4-hard",
    moduleId: "pg-4",
    difficulty: "hard",
    title: "Who takes which course",
    language: "sql",
    statement: [
      p(
        "Students and courses are many to many, so they need a table between them. Make `enrollments` with these columns, in this order: `student_id` and `course_id` (whole numbers, each pointing at the student and the course), and `grade` (a whole number from 0 to 100, which may be left out).",
      ),
      p(
        "A student can take a course only once. When a student is deleted, their enrollments go with them. A course that still has enrollments can't be deleted. The `students` and `courses` tables already exist.",
      ),
    ],
    examples: [
      { input: "create table enrollments ...", output: "A table linking students to courses" },
    ],
    starter: answer("-- Make the enrollments table here.\n"),
    visibleChecks: [
      rows(
        "The columns are student_id, course_id and grade",
        [
          ["student_id", "integer"],
          ["course_id", "integer"],
          ["grade", "integer"],
        ],
        {
          setup: COLLEGE,
          query:
            "select column_name, data_type from information_schema.columns where table_name = 'enrollments' order by ordinal_position;",
          ordered: true,
        },
      ),
      rows("An enrollment for a student who doesn't exist is refused", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id) values (99, 1);",
          "foreign_key_violation",
        ),
      }),
      rows("Taking the same course twice is refused", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id) values (1, 1); insert into enrollments (student_id, course_id) values (1, 1);",
          "unique_violation",
        ),
      }),
    ],
    hints: [
      "The table needs one foreign key to each side, and the pair of columns together must be unique.",
      "A primary key can span two columns. Each foreign key says what happens on delete: students' rows should cascade, and the default for courses already refuses.",
      "student_id references students with on delete cascade, course_id references courses, grade with a check between 0 and 100, and primary key (student_id, course_id).",
    ],
    flowchartRequired: false,
  },

  /* --------------------------------------------------------------------- Module 5: indexes */
  {
    id: "pg-5-easy",
    moduleId: "pg-5",
    difficulty: "easy",
    title: "Find a user by email, fast",
    language: "sql",
    statement: [
      p(
        "The `users` table has 20,000 rows (`id`, `email`, `name`). Looking a user up with `where email = 'user777@example.in'` reads every row. Make that lookup use an index.",
      ),
    ],
    examples: [{ input: "create index ...", output: "The plan says Index Scan, not Seq Scan" }],
    starter: answer("-- Speed up the lookup by email.\n"),
    visibleChecks: [
      rows("The lookup by email now uses an index", [[true]], {
        setup: USERS,
        query: USES_INDEX("users", "select * from users where email = 'user777@example.in'"),
      }),
    ],
    hints: [
      "An index is made for a column that you search by.",
      "create index takes a name, then on, then the table and the column in brackets.",
      "create index with any name, on users, with the email column in brackets.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-5-medium",
    moduleId: "pg-5",
    difficulty: "medium",
    title: "One account per email, whatever the capitals",
    language: "sql",
    statement: [
      p(
        "Emails are the same address whatever their capital letters: `Asha@X.in` and `asha@x.in` are one person. On the 20,000-row `users` table, make the database refuse a second user whose email differs only by capitals.",
      ),
      p(
        "Searching with `where lower(email) = 'user9@example.in'` must also use an index. One index can do both.",
      ),
    ],
    examples: [
      {
        input: "create unique index ...",
        output: "USER5@Example.in is refused; the lookup is fast",
      },
    ],
    starter: answer("-- One index, two jobs.\n"),
    visibleChecks: [
      rows("A capital-letter copy of an email is refused", [[true]], {
        setup: USERS,
        query: refuses(
          "insert into users values (20001, 'USER5@Example.IN', 'Copy');",
          "unique_violation",
        ),
      }),
      rows("A search by lower(email) uses an index", [[true]], {
        setup: USERS,
        query: USES_INDEX("users", "select * from users where lower(email) = 'user9@example.in'"),
      }),
    ],
    hints: [
      "An index can be built on an expression, such as the result of a function on a column.",
      "A unique index refuses duplicates, just as the unique keyword does. The thing being compared is the lower-case version.",
      "create unique index on users with lower(email) in brackets after the table's name.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-5-hard",
    moduleId: "pg-5",
    difficulty: "hard",
    title: "The five latest orders, without sorting",
    language: "sql",
    statement: [
      p(
        "The `orders` table has 30,000 rows (`id`, `customer_id`, `status`, `created_at`). This is a customer's page, and it is slow:",
      ),
      sql(
        "select * from orders\nwhere customer_id = 42\norder by created_at desc\nlimit 5;",
        "The query",
      ),
      p(
        "Add **one** index so PostgreSQL answers it with an index scan and **no Sort step**. Don't add more than one: every index slows down every insert.",
      ),
    ],
    examples: [{ input: "create index ...", output: "An Index Scan, and no Sort in the plan" }],
    starter: answer("-- One index for this query.\n"),
    visibleChecks: [
      rows("The query uses an index and doesn't sort", [[true]], {
        setup: ORDERS,
        query: `${PLAN_FN}\nanalyze orders;\nselect p like '%Index%' and p not like '%Sort%' from (select plan_of('select * from orders where customer_id = 42 order by created_at desc limit 5') as p) t;`,
      }),
      rows("Only one index was added", [[2]], {
        setup: ORDERS,
        query: "select count(*)::int from pg_indexes where tablename = 'orders';",
      }),
    ],
    hints: [
      "The query first picks the rows of one customer, and then wants them in date order.",
      "An index on two columns keeps the rows grouped by the first, and in order of the second within each group.",
      "create index on orders with customer_id first and created_at second.",
    ],
    flowchartRequired: false,
  },

  /* --------------------------------------------------------------- Module 6: transactions */
  {
    id: "pg-6-easy",
    moduleId: "pg-6",
    difficulty: "easy",
    title: "Move money, all or nothing",
    language: "sql",
    statement: [
      p(
        "Move 300 from Asha (id 1) to Ravi (id 2) in **one transaction**, so that both changes are saved together. Make sure it is saved: a transaction that is never committed is lost.",
      ),
      ACCOUNTS_TABLE,
    ],
    examples: [{ input: "begin; ... commit;", output: "Asha 700, Ravi 500" }],
    starter: answer("-- Your transaction goes here.\n"),
    visibleChecks: [
      rows(
        "Asha has 700 and Ravi 500, and it was committed",
        [
          [1, 700],
          [2, 500],
          [3, 500],
        ],
        {
          setup: ACCOUNTS,
          query: "rollback; select id, balance from accounts order by id;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "Two updates must be saved together, so they belong between a begin and something that saves them.",
      "begin starts it, commit saves it. Without commit the changes are lost.",
      "begin; one update that takes 300 from account 1; one that adds 300 to account 2; commit;",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-6-medium",
    moduleId: "pg-6",
    difficulty: "medium",
    title: "A safety net for balances",
    language: "sql",
    statement: [
      p(
        "Two jobs. First, make the database refuse any balance below 0, always (a balance of exactly 0 is fine). Then move 100 from Meena (id 3) to Asha (id 1), in a transaction that is committed.",
      ),
      ACCOUNTS_TABLE,
    ],
    examples: [
      {
        input: "alter table ...; begin; ...; commit;",
        output: "Asha 1100, Meena 400, and no negative balance can exist",
      },
    ],
    starter: answer("-- The rule first, then the transfer.\n"),
    visibleChecks: [
      rows(
        "The transfer was saved",
        [
          [1, 1100],
          [2, 200],
          [3, 400],
        ],
        {
          setup: ACCOUNTS,
          query: "rollback; select id, balance from accounts order by id;",
          ordered: true,
        },
      ),
      rows("An overdraft is refused", [[true]], {
        setup: ACCOUNTS,
        query: refuses(
          "update accounts set balance = balance - 5000 where id = 2;",
          "check_violation",
        ),
      }),
    ],
    hints: [
      "A rule on a column's values is a check constraint, and you can add one to a table that already exists.",
      "alter table ... add constraint, then check, then the condition. After that, write the transfer between begin and commit.",
      "alter table accounts add a check that balance is at least 0. Then begin, subtract 100 from account 3, add 100 to account 1, commit.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-6-hard",
    moduleId: "pg-6",
    difficulty: "hard",
    title: "Book seat 7, but only once",
    language: "sql",
    statement: [
      p(
        "`seats` has `id`, `taken` (true or false) and `owner`. Write **one statement** that books seat 7 for `Asha`: it sets `taken` to true and `owner` to `Asha`, but only if the seat is still free.",
      ),
      p(
        "The statement must answer with the seat's `id` when it booked it, and with **no rows** when the seat was already taken (and then change nothing). Two people running it at once must never both get the seat.",
      ),
    ],
    examples: [
      { input: "Seat 7 is free", output: "7" },
      { input: "Seat 7 was already taken", output: "(no rows)" },
    ],
    starter: answer("-- One statement.\n"),
    visibleChecks: [
      rows("A free seat is booked, and its id comes back", [[7]], {
        setup: SEATS_FREE(),
      }),
      rows(
        "The seat now belongs to Asha, and the other free seat is untouched",
        [[true, "Asha", 1]],
        {
          setup: SEATS_FREE(),
          query:
            "select taken, owner, (select count(*)::int from seats where taken = false) from seats where id = 7;",
        },
      ),
    ],
    hints: [
      "Checking and changing in two steps leaves a gap for someone else. Do both in one statement.",
      "Put the condition that the seat is free into the where, next to the seat's id. A row that doesn't match is simply not changed.",
      "update seats set taken to true and owner to Asha, where id is 7 and taken is false, then returning id.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "pg-it-1",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Teams with no players",
    language: "sql",
    statement: [
      p(
        "Tables `teams (id, name)` and `players (id, name, team_id)`. Show the `name` of every team that has no players, alphabetically.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("The teams with nobody", [["Delhi"], ["Pune"]], {
        setup: TEAMS(),
        ordered: true,
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-it-2",
    moduleId: "pg-test",
    difficulty: "easy",
    title: "Index the phone number",
    language: "sql",
    statement: [
      p(
        "The `customers` table has 20,000 rows (`id`, `phone`, `name`). Make `where phone = '9000012345'` use an index.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("The lookup by phone uses an index", [[true]], {
        setup: CUSTOMERS(),
        query: USES_INDEX("customers", "select * from customers where phone = '9000012345'"),
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-it-3",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Refund, saved together",
    language: "sql",
    statement: [
      p(
        "Move 50 from Ravi (id 2) back to Asha (id 1) in one transaction, and save it. The `accounts` table is the one from the lessons: Asha 1000, Ravi 200, Meena 500.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows(
        "Asha has 1050 and Ravi 150",
        [
          [1, 1050],
          [2, 150],
          [3, 500],
        ],
        {
          setup: ACCOUNTS,
          query: "rollback; select id, balance from accounts order by id;",
          ordered: true,
        },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-it-4",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Orders that belong to customers",
    language: "sql",
    statement: [
      p(
        "A `customers (id integer primary key, name text)` table exists. Make `purchases` with `id` (primary key), `customer_id` (required, pointing at a customer; deleting a customer deletes their purchases) and `total` (a whole number, never negative).",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("A purchase for an unknown customer is refused", [[true]], {
        setup:
          "create table customers (id integer primary key, name text);\ninsert into customers values (1, 'Asha');",
        query: refuses("insert into purchases values (1, 9, 100);", "foreign_key_violation"),
      }),
      rows("Deleting the customer deletes their purchases", [[0]], {
        setup:
          "create table customers (id integer primary key, name text);\ninsert into customers values (1, 'Asha');",
        query:
          "insert into purchases values (1, 1, 100), (2, 1, 50); delete from customers where id = 1; select count(*)::int from purchases;",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-it-5",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Order numbers must be unique",
    language: "sql",
    statement: [
      p(
        "The `invoices` table has 20,000 rows (`id`, `number`, `amount`). Make the database refuse a second invoice with a `number` that already exists, using a unique **index**, and make `where number = 'INV-777'` use it.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("A repeated number is refused", [[true]], {
        setup: INVOICES(),
        query: refuses("insert into invoices values (20001, 'INV-5', 10);", "unique_violation"),
      }),
      rows("The lookup uses the index", [[true]], {
        setup: INVOICES(),
        query: USES_INDEX("invoices", "select * from invoices where number = 'INV-777'"),
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-it-6",
    moduleId: "pg-test",
    difficulty: "hard",
    title: "Claim a ticket once",
    language: "sql",
    statement: [
      p(
        "`tickets` has `id` and `owner` (empty while unclaimed). Write one statement that gives ticket 3 to `Asha` only if nobody owns it yet, and answers with the ticket's `id` if it did, and with no rows if it did not.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("An unclaimed ticket is claimed", [[3]], { setup: TICKETS(null) }),
      rows("A claimed ticket stays with its owner", [], { setup: TICKETS("Ravi") }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];

export function SEATS_FREE(): string {
  return "create table seats (id integer primary key, taken boolean not null default false, owner text);\ninsert into seats values (6, true, 'Ravi'), (7, false, null), (8, false, null);";
}
export function TEAMS(): string {
  return "create table teams (id integer primary key, name text);\ncreate table players (id integer primary key, name text, team_id integer references teams (id));\ninsert into teams values (1, 'Chennai'), (2, 'Delhi'), (3, 'Mumbai'), (4, 'Pune');\ninsert into players values (1, 'Dhoni', 1), (2, 'Rohit', 3), (3, 'Jadeja', 1);";
}
export function CUSTOMERS(): string {
  return "create table customers (id integer primary key, phone text not null, name text);\ninsert into customers select g, '9' || lpad(g::text, 9, '0'), 'Customer ' || g from generate_series(1, 20000) g;";
}
export function INVOICES(): string {
  return "create table invoices (id integer primary key, number text not null, amount integer);\ninsert into invoices select g, 'INV-' || g, g from generate_series(1, 20000) g;";
}
export function TICKETS(owner: string | null): string {
  const value = owner === null ? "null" : `'${owner}'`;
  return `create table tickets (id integer primary key, owner text);\ninsert into tickets values (1, 'Ravi'), (2, null), (3, ${value});`;
}
