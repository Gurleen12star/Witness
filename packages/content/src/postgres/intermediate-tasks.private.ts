import type { TaskPrivate } from "@witness/shared";
import { refuses, rows } from "../helpers.js";
import {
  ACCOUNTS,
  COLLEGE,
  CUSTOMERS,
  INVOICES,
  ORDERS,
  PLAN_FN,
  SEATS_FREE,
  TICKETS,
  USERS,
  USES_INDEX,
} from "./intermediate-tasks.js";

const answer = (code: string) => ({ "answer.sql": code });

/** Server-only: hidden checks, reference answers and common mistakes for PostgreSQL Intermediate. */
export const pgIntermediateTasksPrivate: Record<string, TaskPrivate> = {
  /* ------------------------------------------------------------------ Module 4 */
  "pg-4-easy": {
    hiddenChecks: [
      rows(
        "Works for other data, and a student with no department is still left out",
        [
          ["Aman", "Arts"],
          ["Chirag", "Science"],
          ["Zara", "Science"],
        ],
        {
          setup: `create table departments (id integer primary key, name text not null);
create table students (id integer primary key, name text not null, dept_id integer references departments (id));
insert into departments values (10, 'Arts'), (20, 'Science');
insert into students values (1, 'Zara', 20), (2, 'Aman', 10), (3, 'Bela', null), (4, 'Chirag', 20);`,
          ordered: true,
        },
      ),
    ],
    solution: answer(
      "select s.name, d.name\nfrom students s\njoin departments d on d.id = s.dept_id\norder by s.name;\n",
    ),
    commonMistakes: [
      "Joining on the wrong columns, such as students.id = departments.id, which pairs unrelated rows",
      "Forgetting to say which name, so PostgreSQL says the column is ambiguous",
      "A left join, which brings back Sneha with no department",
    ],
  },
  "pg-4-medium": {
    hiddenChecks: [
      rows(
        "Works for other data: a tie is broken by name, a student with no department isn't counted, an empty department shows 0",
        [
          ["Arts", 2],
          ["Law", 2],
          ["Music", 0],
        ],
        {
          setup: `create table departments (id integer primary key, name text not null);
create table students (id integer primary key, name text not null, dept_id integer references departments (id));
insert into departments values (1, 'Law'), (2, 'Arts'), (3, 'Music');
insert into students values (1, 'A', 2), (2, 'B', 2), (3, 'C', 1), (4, 'D', 1), (5, 'E', null);`,
          ordered: true,
        },
      ),
    ],
    solution: answer(
      "select d.name, count(s.id) as students\nfrom departments d\nleft join students s on s.dept_id = d.id\ngroup by d.name\norder by count(s.id) desc, d.name;\n",
    ),
    commonMistakes: [
      "A plain join, which leaves Civil out",
      "count(*), which counts the empty department as 1",
      "Joining from students to departments, so a department with no students is never reached",
    ],
  },
  "pg-4-hard": {
    hiddenChecks: [
      rows("A grade of 101 is refused", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id, grade) values (1, 1, 101);",
          "check_violation",
        ),
      }),
      rows("A negative grade is refused", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id, grade) values (1, 1, -1);",
          "check_violation",
        ),
      }),
      rows("A grade can be left out", [[null]], {
        setup: COLLEGE,
        query:
          "insert into enrollments (student_id, course_id) values (1, 1); select grade from enrollments;",
      }),
      rows("An enrollment in a course that doesn't exist is refused", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id) values (1, 99);",
          "foreign_key_violation",
        ),
      }),
      rows("Deleting a student deletes their enrollments, and only theirs", [[1]], {
        setup: COLLEGE,
        query:
          "insert into enrollments (student_id, course_id) values (1, 1), (1, 2), (2, 1); delete from students where id = 1; select count(*)::int from enrollments;",
      }),
      rows("A course with enrollments can't be deleted", [[true]], {
        setup: COLLEGE,
        query: refuses(
          "insert into enrollments (student_id, course_id) values (1, 1); delete from courses where id = 1;",
          "foreign_key_violation",
        ),
      }),
      rows("The same course for a different student is fine", [[2]], {
        setup: COLLEGE,
        query:
          "insert into enrollments (student_id, course_id) values (1, 1), (2, 1); select count(*)::int from enrollments;",
      }),
    ],
    solution: answer(`create table enrollments (
  student_id integer references students (id) on delete cascade,
  course_id integer references courses (id),
  grade integer check (grade between 0 and 100),
  primary key (student_id, course_id)
);
`),
    commonMistakes: [
      "Making student_id and course_id each primary key on their own, so a student can take only one course",
      "Forgetting on delete cascade, so a student with enrollments can't be deleted",
      "Cascading on the course too, which silently deletes every student's record of it",
      "check (grade > 0 and grade < 100), which refuses 0 and 100",
    ],
  },

  /* ------------------------------------------------------------------ Module 5 */
  "pg-5-easy": {
    hiddenChecks: [
      rows("Another email also uses the index", [[true]], {
        setup: USERS,
        query: USES_INDEX("users", "select * from users where email = 'user19999@example.in'"),
      }),
      rows("The data is untouched", [[20000]], {
        setup: USERS,
        query: "select count(*)::int from users;",
      }),
      rows("The index is on email", [[true]], {
        setup: USERS,
        query:
          "select count(*) > 0 from pg_indexes where tablename = 'users' and indexdef like '%(email)%';",
      }),
    ],
    solution: answer("create index users_email_idx on users (email);\n"),
    commonMistakes: [
      "Indexing name or id, which the query doesn't search by",
      "Writing the index but forgetting the table name after on",
    ],
  },
  "pg-5-medium": {
    hiddenChecks: [
      rows("A different capital-letter copy is refused after a new email is added", [[true]], {
        setup: USERS,
        query: `insert into users values (20001, 'New@x.in', 'A');\n${refuses("insert into users values (20002, 'new@X.IN', 'B');", "unique_violation")}`,
      }),
      rows("An exact copy is refused too", [[true]], {
        setup: USERS,
        query: refuses(
          "insert into users values (20001, 'user5@example.in', 'Copy');",
          "unique_violation",
        ),
      }),
      rows("A new email is allowed", [[20001]], {
        setup: USERS,
        query:
          "insert into users values (20001, 'someone.new@x.in', 'New'); select count(*)::int from users;",
        // The count includes the new row.
      }),
      rows("Another lower(email) search uses the index", [[true]], {
        setup: USERS,
        query: USES_INDEX(
          "users",
          "select * from users where lower(email) = 'user12000@example.in'",
        ),
      }),
    ],
    solution: answer("create unique index users_email_lower_idx on users (lower(email));\n"),
    commonMistakes: [
      "create unique index on users (email): an exact copy is refused, but a different capitalisation gets in",
      "A plain index on lower(email), which is fast but allows duplicates",
      "alter table ... add unique (lower(email)), which isn't allowed: a table constraint can't use an expression",
    ],
  },
  "pg-5-hard": {
    hiddenChecks: [
      rows("Another customer's query is also served by the index, with no sort", [[true]], {
        setup: ORDERS,
        query: `${PLAN_FN}\nanalyze orders;\nselect p like '%Index%' and p not like '%Sort%' from (select plan_of('select * from orders where customer_id = 7 order by created_at desc limit 5') as p) t;`,
      }),
      rows("The index starts with customer_id", [[true]], {
        setup: ORDERS,
        query:
          "select count(*) > 0 from pg_indexes where tablename = 'orders' and indexdef like '%(customer_id, created_at%';",
      }),
    ],
    solution: answer(
      "create index orders_customer_created_idx on orders (customer_id, created_at);\n",
    ),
    commonMistakes: [
      "Two separate indexes, one on each column: PostgreSQL still has to sort, and each index slows down writes",
      "(created_at, customer_id): the wrong order, so the rows of one customer aren't together",
      "An index on customer_id only: it finds the rows, but they still need a Sort",
    ],
  },

  /* ------------------------------------------------------------------ Module 6 */
  "pg-6-easy": {
    hiddenChecks: [
      rows("No money is created or lost", [[1700]], {
        setup: ACCOUNTS,
        query: "rollback; select sum(balance)::int from accounts;",
      }),
      rows("Meena is untouched", [[500]], {
        setup: ACCOUNTS,
        query: "rollback; select balance from accounts where id = 3;",
      }),
    ],
    solution: answer(
      "begin;\nupdate accounts set balance = balance - 300 where id = 1;\nupdate accounts set balance = balance + 300 where id = 2;\ncommit;\n",
    ),
    commonMistakes: [
      "Leaving out commit, so the changes are lost when the transaction ends",
      "Two updates with no begin, so each is saved on its own and a failure in between would lose money",
      "Adding to Ravi but forgetting to take from Asha",
    ],
  },
  "pg-6-medium": {
    hiddenChecks: [
      rows("A negative balance can't be inserted either", [[true]], {
        setup: ACCOUNTS,
        query: refuses("insert into accounts values (9, 'Zed', -1);", "check_violation"),
      }),
      rows("A balance of exactly 0 is allowed", [[false]], {
        setup: ACCOUNTS,
        query: refuses("update accounts set balance = 0 where id = 2;", "check_violation"),
      }),
      rows("The total is unchanged by the transfer", [[1700]], {
        setup: ACCOUNTS,
        query: "rollback; select sum(balance)::int from accounts;",
      }),
    ],
    solution: answer(
      "alter table accounts add constraint balance_not_negative check (balance >= 0);\n\nbegin;\nupdate accounts set balance = balance - 100 where id = 3;\nupdate accounts set balance = balance + 100 where id = 1;\ncommit;\n",
    ),
    commonMistakes: [
      "check (balance > 0), which refuses a balance of exactly 0",
      "Adding the check inside the transaction and forgetting to commit",
    ],
  },
  "pg-6-hard": {
    hiddenChecks: [
      rows("A seat that was already taken gives no rows", [], {
        setup:
          "create table seats (id integer primary key, taken boolean not null default false, owner text);\ninsert into seats values (6, true, 'Ravi'), (7, true, 'Ravi'), (8, false, null);",
      }),
      rows("...and stays with its first owner", [["Ravi"]], {
        setup:
          "create table seats (id integer primary key, taken boolean not null default false, owner text);\ninsert into seats values (6, true, 'Ravi'), (7, true, 'Ravi'), (8, false, null);",
        query: "select owner from seats where id = 7;",
      }),
      rows("Seat 8 is not touched", [[false]], {
        setup: SEATS_FREE(),
        query: "select taken from seats where id = 8;",
      }),
    ],
    solution: answer(
      "update seats\nset taken = true, owner = 'Asha'\nwhere id = 7 and taken = false\nreturning id;\n",
    ),
    commonMistakes: [
      "A select first and an update second: someone can book the seat in between",
      "Leaving 'and taken = false' out of the where, so a second booking takes the seat from the first",
      "Forgetting returning, so the app can't tell whether it got the seat",
    ],
  },

  /* ------------------------------------------------------------------ Test questions */
  "pg-it-1": {
    hiddenChecks: [
      rows("Works for other data", [["B"], ["C"]], {
        setup:
          "create table teams (id integer primary key, name text);\ncreate table players (id integer primary key, name text, team_id integer references teams (id));\ninsert into teams values (1, 'C'), (2, 'A'), (3, 'B');\ninsert into players values (1, 'x', 2), (2, 'y', 2);",
        ordered: true,
      }),
    ],
    solution: answer(
      "select t.name\nfrom teams t\nleft join players p on p.team_id = t.id\nwhere p.id is null\norder by t.name;\n",
    ),
    commonMistakes: ["A plain join, which can only return teams that do have players"],
  },
  "pg-it-2": {
    hiddenChecks: [
      rows("Another phone uses the index too", [[true]], {
        setup: CUSTOMERS(),
        query: USES_INDEX("customers", "select * from customers where phone = '9000000042'"),
      }),
      rows("The data is untouched", [[20000]], {
        setup: CUSTOMERS(),
        query: "select count(*)::int from customers;",
      }),
    ],
    solution: answer("create index customers_phone_idx on customers (phone);\n"),
    commonMistakes: ["Indexing id, which is already indexed by the primary key"],
  },
  "pg-it-3": {
    hiddenChecks: [
      rows("Meena is untouched and the total is the same", [[1700]], {
        setup: ACCOUNTS,
        query: "rollback; select sum(balance)::int from accounts;",
      }),
    ],
    solution: answer(
      "begin;\nupdate accounts set balance = balance - 50 where id = 2;\nupdate accounts set balance = balance + 50 where id = 1;\ncommit;\n",
    ),
    commonMistakes: ["Forgetting commit", "Moving the money the wrong way round"],
  },
  "pg-it-4": {
    hiddenChecks: [
      rows("A purchase needs a customer", [[true]], {
        setup:
          "create table customers (id integer primary key, name text);\ninsert into customers values (1, 'Asha');",
        query: refuses("insert into purchases values (1, null, 5);", "not_null_violation"),
      }),
      rows("A negative total is refused", [[true]], {
        setup:
          "create table customers (id integer primary key, name text);\ninsert into customers values (1, 'Asha');",
        query: refuses("insert into purchases values (1, 1, -5);", "check_violation"),
      }),
      rows("A zero total is allowed", [[false]], {
        setup:
          "create table customers (id integer primary key, name text);\ninsert into customers values (1, 'Asha');",
        query: refuses("insert into purchases values (1, 1, 0);", "check_violation"),
      }),
    ],
    solution: answer(
      "create table purchases (\n  id integer primary key,\n  customer_id integer not null references customers (id) on delete cascade,\n  total integer check (total >= 0)\n);\n",
    ),
    commonMistakes: [
      "Forgetting on delete cascade",
      "check (total > 0), which refuses a free purchase",
    ],
  },
  "pg-it-5": {
    hiddenChecks: [
      rows("The last number is protected as well", [[true]], {
        setup: INVOICES(),
        query: refuses("insert into invoices values (20002, 'INV-20000', 1);", "unique_violation"),
      }),
      rows("Another lookup uses the index", [[true]], {
        setup: INVOICES(),
        query: USES_INDEX("invoices", "select * from invoices where number = 'INV-19000'"),
      }),
      rows("A new number is accepted", [[20001]], {
        setup: INVOICES(),
        query:
          "insert into invoices values (20001, 'INV-NEW', 1); select count(*)::int from invoices;",
      }),
    ],
    solution: answer("create unique index invoices_number_idx on invoices (number);\n"),
    commonMistakes: ["A plain index, which is fast but allows repeats"],
  },
  "pg-it-6": {
    hiddenChecks: [
      rows("Only ticket 3 changed", [[1]], {
        setup: TICKETS(null),
        query: "select count(*)::int from tickets where owner is null;",
      }),
      rows("The new owner is Asha", [["Asha"]], {
        setup: TICKETS(null),
        query: "select owner from tickets where id = 3;",
      }),
      rows("A claimed ticket keeps its owner", [["Ravi"]], {
        setup: TICKETS("Ravi"),
        query: "select owner from tickets where id = 3;",
      }),
    ],
    solution: answer(
      "update tickets set owner = 'Asha' where id = 3 and owner is null returning id;\n",
    ),
    commonMistakes: ["Leaving out 'and owner is null', so a second claim takes the ticket"],
  },
};
