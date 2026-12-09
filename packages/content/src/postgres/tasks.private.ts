import type { TaskPrivate } from "@witness/shared";
import { refuses, rows } from "../helpers.js";
import { CLASS } from "./tasks.js";

const answer = (code: string) => ({ "answer.sql": code });

/** A second class, with different names, to catch answers that only work for the first. */
const OTHER_CLASS = `create table students (id integer primary key, name text, city text, course text, marks integer);
insert into students values
  (1, 'Gita', 'Kochi', 'EC', 70),
  (2, 'Hari', 'Kochi', 'EC', 90),
  (3, 'Indu', 'Kochi', 'CS', 95),
  (4, 'Jay', 'Surat', 'CS', 85),
  (5, 'Kiran', 'Surat', 'ME', 85),
  (6, 'Lata', 'Surat', null, null),
  (7, 'Manoj', 'Surat', 'ME', 80),
  (8, 'Neha', 'Kochi', 'CS', 60),
  (9, 'Om', 'Agra', 'EC', 99),
  (10, 'Pia', 'Agra', 'EC', null);`;

/** Server-only: hidden checks, reference answers and common mistakes for PostgreSQL Foundation. */
export const pgTasksPrivate: Record<string, TaskPrivate> = {
  "pg-1-easy": {
    hiddenChecks: [
      rows("Rows can be added and read back", [["Asha", 90]], {
        query: "insert into students values (1, 'Asha', 90); select name, marks from students;",
      }),
    ],
    solution: answer("create table students (\n  id integer,\n  name text,\n  marks integer\n);\n"),
    commonMistakes: [
      "Writing varchar or int, which also work but weren't asked for: the check wants integer and text",
      "Columns in the wrong order",
    ],
  },
  "pg-1-medium": {
    hiddenChecks: [
      rows("A negative price is refused", [[true]], {
        query: refuses(
          "insert into products (id, name, price) values (1, 'Pen', -1);",
          "check_violation",
        ),
      }),
      rows("A missing name is refused", [[true]], {
        query: refuses(
          "insert into products (id, name, price) values (1, null, 5);",
          "not_null_violation",
        ),
      }),
      rows("A product is in stock unless said otherwise", [[true]], {
        query:
          "insert into products (id, name, price) values (1, 'Pen', 10); select in_stock from products;",
      }),
      rows("The same id twice is refused", [[true]], {
        query: refuses(
          "insert into products (id, name, price) values (1, 'Pen', 10), (1, 'Ink', 20);",
          "unique_violation",
        ),
      }),
      rows("Prices keep two decimals", [["249.50"]], {
        query:
          "insert into products (id, name, price) values (1, 'Book', 249.5); select price::text from products;",
      }),
    ],
    solution: answer(
      "create table products (\n  id integer primary key,\n  name text not null,\n  price numeric(8,2) not null check (price >= 0),\n  in_stock boolean default true\n);\n",
    ),
    commonMistakes: [
      "Forgetting not null on price",
      "Using float or real for money",
      "check (price > 0), which refuses a free product",
    ],
  },
  "pg-1-hard": {
    hiddenChecks: [
      rows("A mark of 101 is refused", [[true]], {
        query: `insert into departments values ('CS', 'Computer Science');
${refuses("insert into students (name, email, dept, marks) values ('Asha', 'a@x.in', 'CS', 101);", "check_violation")}`,
      }),
      rows("The same email twice is refused", [[true]], {
        query: `insert into departments values ('CS', 'Computer Science');
insert into students (name, email, dept) values ('Asha', 'a@x.in', 'CS');
${refuses("insert into students (name, email, dept) values ('Ravi', 'a@x.in', 'CS');", "unique_violation")}`,
      }),
      rows("Roll numbers count up by themselves", [[1], [2]], {
        query: `insert into departments values ('CS', 'Computer Science');
insert into students (name, email, dept) values ('Asha', 'a@x.in', 'CS'), ('Ravi', 'r@x.in', 'CS');
select roll from students order by roll;`,
        ordered: true,
      }),
      rows("joined is today unless given", [[true]], {
        query: `insert into departments values ('CS', 'Computer Science');
insert into students (name, email, dept) values ('Asha', 'a@x.in', 'CS');
select joined = current_date from students;`,
      }),
      rows("A mark may be left out", [[null]], {
        query: `insert into departments values ('CS', 'Computer Science');
insert into students (name, email, dept) values ('Asha', 'a@x.in', 'CS');
select marks from students;`,
      }),
      rows("Two departments can't share a name", [[true]], {
        query: `insert into departments values ('CS', 'Computing');
${refuses("insert into departments values ('IT', 'Computing');", "unique_violation")}`,
      }),
    ],
    solution: answer(`create table departments (
  code text primary key,
  name text not null unique
);

create table students (
  roll integer generated always as identity primary key,
  name text not null,
  email text not null unique,
  dept text not null references departments (code),
  joined date not null default current_date,
  marks integer check (marks between 0 and 100)
);
`),
    commonMistakes: [
      "Making students before departments, so the reference fails",
      "Writing check (marks > 0 and marks < 100), which refuses 0 and 100",
      "Forgetting unique on one of the two columns",
    ],
  },

  "pg-2-easy": {
    hiddenChecks: [
      rows(
        "Works for any class: 85 or more, best first, ties by name",
        [
          ["Om", 99],
          ["Indu", 95],
          ["Hari", 90],
          ["Jay", 85],
          ["Kiran", 85],
        ],
        { setup: OTHER_CLASS, ordered: true },
      ),
    ],
    solution: answer(
      "select name, marks\nfrom students\nwhere marks >= 85\norder by marks desc, name;\n",
    ),
    commonMistakes: [
      "Using > 85, which drops Meena",
      "Ordering by name only",
      "marks is null students: a null never passes >= 85, which is right",
    ],
  },
  "pg-2-medium": {
    hiddenChecks: [
      rows(
        "Works for any class: a missing mark isn't counted in the average, and a missing course forms its own group, last",
        [
          ["CS", 3, 80],
          ["EC", 4, 86.3],
          ["ME", 2, 82.5],
          [null, 1, null],
        ],
        { setup: OTHER_CLASS, ordered: true },
      ),
    ],
    solution: answer(
      "select course, count(*) as students, round(avg(marks), 1) as average\nfrom students\ngroup by course\norder by course;\n",
    ),
    commonMistakes: [
      "count(marks), which leaves out Pooja",
      "Forgetting round, or rounding with floor",
      "order by average instead of course",
    ],
  },
  "pg-2-hard": {
    hiddenChecks: [
      rows(
        "Works for any class: Surat has 4 students but only 3 with marks, and Agra has 3 students but only 2 with marks",
        [
          ["Surat", 3, 83.3],
          ["Kochi", 4, 78.8],
        ],
        {
          setup: OTHER_CLASS.replace(
            "(10, 'Pia', 'Agra', 'EC', null);",
            "(10, 'Pia', 'Agra', 'EC', 97), (11, 'Quin', 'Agra', 'CS', null);",
          ),
          ordered: true,
        },
      ),
    ],
    solution: answer(
      "select city, count(marks) as students_with_marks, round(avg(marks), 1) as average\nfrom students\ngroup by city\nhaving count(marks) >= 3 and avg(marks) > 75\norder by avg(marks) desc;\n",
    ),
    commonMistakes: [
      "count(*) in having: Delhi has three students but only two have marks",
      "Putting the average condition in where, which can't see aggregates",
      "Rounding before comparing (round(avg(marks), 1) > 75 is fine, but ordering by the rounded value can break ties wrongly)",
    ],
  },

  "pg-3-easy": {
    hiddenChecks: [
      rows("Ravi and Meena have the right ids and marks", [[3, 85]], {
        setup:
          "create table students (id integer primary key, name text not null, marks integer);\ninsert into students values (1, 'Asha', 90);",
        query: "select id, marks from students where name = 'Meena';",
      }),
    ],
    solution: answer(
      "insert into students (id, name, marks)\nvalues (2, 'Ravi', 78),\n       (3, 'Meena', 85);\n",
    ),
    commonMistakes: [
      "Giving the values in a different order from the columns",
      "Forgetting the quotes on names",
    ],
  },
  "pg-3-medium": {
    hiddenChecks: [
      rows(
        "Works on other data: exactly 40 isn't below 40, and Karan is found by name",
        [
          [1, "Pune", 44],
          [2, "Kochi", 40],
          [3, "Pune", 44],
        ],
        {
          setup: `create table students (id integer primary key, name text, city text, marks integer);
insert into students values (1, 'Karan', 'Kochi', 44), (2, 'Hari', 'Kochi', 40), (3, 'Zoya', 'Pune', 39);`,
          query: "select id, city, marks from students order by id;",
          ordered: true,
        },
      ),
    ],
    solution: answer(
      "update students set marks = marks + 5 where marks < 40;\nupdate students set city = 'Pune' where name = 'Karan';\n",
    ),
    commonMistakes: [
      "An update with no where, which changes every row",
      "Using <= 40, which adds grace marks to someone who has exactly 40",
      "Setting marks = 5 instead of marks + 5",
    ],
  },
  "pg-3-hard": {
    hiddenChecks: [
      rows(
        "Works for other data, and for emails that differ only in position",
        [
          [10, "z@x.in"],
          [11, "y@x.in"],
          [14, "w@x.in"],
        ],
        {
          setup: `create table signups (id integer primary key, email text);
insert into signups values (10, 'z@x.in'), (11, 'y@x.in'), (12, 'z@x.in'), (13, null), (14, 'w@x.in'), (15, 'y@x.in'), (16, null);`,
          query: "select id, email from signups order by id;",
          ordered: true,
        },
      ),
    ],
    solution: answer(
      "delete from signups\nwhere email is null\n   or exists (\n     select 1 from signups other\n     where other.email = signups.email and other.id < signups.id\n   );\n",
    ),
    commonMistakes: [
      "Deleting every row that has a duplicate, including the one to keep",
      "Keeping the latest instead of the earliest",
      "Forgetting that = never matches null, so the null rows need their own condition",
    ],
  },

  "pg-ft-1": {
    hiddenChecks: [
      rows("A book can be added with a price", [["Learn SQL", "249.50"]], {
        query:
          "insert into books values (1, 'Learn SQL', 249.5); select title, price::text from books;",
      }),
      rows("A book needs a title", [[true]], {
        query: refuses("insert into books (id, price) values (1, 10);", "not_null_violation"),
      }),
    ],
    solution: answer(
      "create table books (\n  id integer primary key,\n  title text not null,\n  price numeric(8,2)\n);\n",
    ),
    commonMistakes: ["price not null: the task allows a missing price"],
  },
  "pg-ft-2": {
    hiddenChecks: [
      rows("Works for another class", [["Gita"], ["Hari"], ["Indu"], ["Neha"]], {
        setup: OTHER_CLASS.replace(/'Kochi'/g, "'Pune'"),
        ordered: true,
      }),
    ],
    solution: answer("select name\nfrom students\nwhere city = 'Pune'\norder by name;\n"),
    commonMistakes: ["Forgetting order by", "pune in lower case: text matches are case-sensitive"],
  },
  "pg-ft-3": {
    hiddenChecks: [
      rows("Only the failing student is gone; the student with no marks stays", [["Pooja"]], {
        setup: CLASS,
        query: "select name from students where marks is null;",
      }),
      rows("Karan (62) stays", [["Karan"]], {
        setup: CLASS,
        query: "select name from students where id = 4;",
      }),
    ],
    solution: answer("delete from students where marks < 60;\n"),
    commonMistakes: [
      "marks <= 60",
      "Trying marks != null or marks = null to protect the missing marks (not needed: null < 60 is never true)",
    ],
  },
  "pg-ft-4": {
    hiddenChecks: [
      rows("A negative balance is refused", [[true]], {
        query: refuses(
          "insert into accounts (id, owner, balance) values (1, 'Asha', -1);",
          "check_violation",
        ),
      }),
      rows("The balance starts at 0", [["0.00"]], {
        query:
          "insert into accounts (id, owner) values (1, 'Asha'); select balance::text from accounts;",
      }),
      rows("An owner is required", [[true]], {
        query: refuses("insert into accounts (id, balance) values (1, 5);", "not_null_violation"),
      }),
    ],
    solution: answer(
      "create table accounts (\n  id integer primary key,\n  owner text not null,\n  balance numeric(12,2) not null default 0 check (balance >= 0)\n);\n",
    ),
    commonMistakes: ["Forgetting default 0 or not null on balance"],
  },
  "pg-ft-5": {
    hiddenChecks: [
      rows(
        "Works for another class",
        [
          ["Kochi", 4],
          ["Surat", 4],
          ["Agra", 2],
        ],
        { setup: OTHER_CLASS, ordered: true },
      ),
    ],
    solution: answer(
      "select city, count(*)\nfrom students\ngroup by city\norder by count(*) desc, city;\n",
    ),
    commonMistakes: ["Leaving out the tie-break on city"],
  },
  "pg-ft-6": {
    hiddenChecks: [
      rows("Nisha's details are right", [["Nisha", "Pune", "CS", 80]], {
        setup: CLASS,
        query: "select name, city, course, marks from students where id = 10;",
      }),
      rows("Nobody else changed", [[8]], {
        setup: CLASS,
        query: "select count(*)::int from students where id not in (9, 10) and marks is not null;",
      }),
    ],
    solution: answer(
      "insert into students (id, name, city, course, marks) values (10, 'Nisha', 'Pune', 'CS', 80);\nupdate students set marks = 70 where name = 'Pooja';\n",
    ),
    commonMistakes: ["update students set marks = 70, with no where"],
  },
};
