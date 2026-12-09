import type { Task } from "@witness/shared";
import { p, rows, sql } from "../helpers.js";

const answer = (code: string) => ({ "answer.sql": code });

/** The class used by the reading tasks. Nine students; one has no marks yet. */
export const CLASS = `create table students (id integer primary key, name text, city text, course text, marks integer);
insert into students values
  (1, 'Asha', 'Pune', 'CS', 91),
  (2, 'Ravi', 'Chennai', 'CS', 78),
  (3, 'Meena', 'Pune', 'EC', 85),
  (4, 'Karan', 'Delhi', 'EC', 62),
  (5, 'Divya', 'Chennai', 'CS', 88),
  (6, 'Imran', 'Delhi', 'ME', 55),
  (7, 'Sneha', 'Pune', 'ME', 73),
  (8, 'Arjun', 'Chennai', 'EC', 91),
  (9, 'Pooja', 'Delhi', 'CS', null);`;

const CLASS_TABLE = sql(
  "id | name  | city    | course | marks\n 1 | Asha  | Pune    | CS     | 91\n 2 | Ravi  | Chennai | CS     | 78\n 3 | Meena | Pune    | EC     | 85\n 4 | Karan | Delhi   | EC     | 62\n 5 | Divya | Chennai | CS     | 88\n 6 | Imran | Delhi   | ME     | 55\n 7 | Sneha | Pune    | ME     | 73\n 8 | Arjun | Chennai | EC     | 91\n 9 | Pooja | Delhi   | CS     | (no marks yet)",
  "The students table",
);

/** The statement a check uses to look at what a student's script made. */
export const COLUMNS = (table: string) =>
  `select column_name, data_type, is_nullable from information_schema.columns where table_name = '${table}' order by ordinal_position;`;

export const pgTasks: Task[] = [
  /* ---------------------------------------------------------------- Module 1: storing */
  {
    id: "pg-1-easy",
    moduleId: "pg-1",
    difficulty: "easy",
    title: "Make the students table",
    language: "sql",
    statement: [
      p(
        "Make a table called `students` with three columns: `id` (a whole number), `name` (text) and `marks` (a whole number), in that order.",
      ),
    ],
    examples: [{ input: "create table ...", output: "A table with columns id, name and marks" }],
    starter: answer("-- Make the students table here.\n"),
    visibleChecks: [
      rows(
        "The table has id, name and marks, with the right types",
        [
          ["id", "integer"],
          ["name", "text"],
          ["marks", "integer"],
        ],
        {
          query:
            "select column_name, data_type from information_schema.columns where table_name = 'students' order by ordinal_position;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "Start with the words create table, then the table's name, then the columns in brackets.",
      "Each column is its name followed by its type. Separate columns with commas, and put a semicolon at the end.",
      "create table students ( then id integer, name text, marks integer ) and a semicolon.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-1-medium",
    moduleId: "pg-1",
    difficulty: "medium",
    title: "A shop's products, with rules",
    language: "sql",
    statement: [
      p(
        "A shop needs a `products` table that refuses bad data. Make it with these columns, in order:",
      ),
      sql(
        "id        whole number, the primary key\nname      text, required\nprice     exact decimal, up to 8 digits with 2 after the point, required, never below 0\nin_stock  true or false, true unless said otherwise",
      ),
    ],
    examples: [
      {
        input: "insert into products (id, name, price) values (1, 'Pen', 10);",
        output: "Saved, with in_stock = true",
      },
    ],
    starter: answer("-- Make the products table, with its rules.\n"),
    visibleChecks: [
      rows(
        "Columns: id, name, price and in_stock, with the right types and required fields",
        [
          ["id", "integer", "NO"],
          ["name", "text", "NO"],
          ["price", "numeric", "NO"],
          ["in_stock", "boolean", "YES"],
        ],
        { query: COLUMNS("products"), ordered: true },
      ),
      rows("id is the primary key", [[1]], {
        query:
          "select count(*)::int from information_schema.table_constraints where table_name = 'products' and constraint_type = 'PRIMARY KEY';",
      }),
    ],
    hints: [
      "Each rule is a word after the type: primary key, not null, default and check (...).",
      "price is numeric(8,2) not null, and a check that price >= 0 stops negative prices.",
      "in_stock boolean default true. Put commas between columns, not after the last one.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-1-hard",
    moduleId: "pg-1",
    difficulty: "hard",
    title: "A college that can't hold bad data",
    language: "sql",
    statement: [
      p("Design two linked tables for a college. Make `departments` first, then `students`."),
      sql(
        "departments\n  code   text, the primary key (like 'CS')\n  name   text, required, and no two departments may share a name\n\nstudents\n  roll    whole number, counted by the database (generated always as identity), the primary key\n  name    text, required\n  email   text, required, and no two students may share an email\n  dept    text, required, must be the code of a real department\n  joined  date, required, today's date unless given (current_date)\n  marks   whole number, but if given it must be between 0 and 100",
      ),
    ],
    examples: [
      {
        input: "insert into students (name, email, dept) values ('Asha', 'a@x.in', 'XX');",
        output: "Refused: there is no department XX",
      },
    ],
    starter: answer("-- departments first, then students.\n"),
    visibleChecks: [
      rows("Both tables exist", [[2]], {
        query:
          "select count(*)::int from information_schema.tables where table_schema = 'public' and table_name in ('departments', 'students');",
      }),
      rows("students has a foreign key to departments", [[1]], {
        query:
          "select count(*)::int from information_schema.table_constraints where table_name = 'students' and constraint_type = 'FOREIGN KEY';",
      }),
      rows("A student with a department that doesn't exist is refused", [[true]], {
        query: `insert into departments values ('CS', 'Computer Science');
create temp table refused (ok boolean);
do $$ begin
  insert into students (name, email, dept) values ('Asha', 'a@x.in', 'XX');
  insert into refused values (false);
exception when foreign_key_violation then insert into refused values (true);
end $$;
select ok from refused;`,
      }),
    ],
    hints: [
      "Make departments first, because students points at it. A foreign key is written `dept text not null references departments (code)`.",
      "unique goes after the type, like not null. check (marks between 0 and 100) goes on the marks column.",
      "roll integer generated always as identity primary key, and joined date not null default current_date.",
    ],
    flowchartRequired: false,
  },

  /* ----------------------------------------------------------------- Module 2: reading */
  {
    id: "pg-2-easy",
    moduleId: "pg-2",
    difficulty: "easy",
    title: "The toppers",
    language: "sql",
    statement: [
      p(
        "From `students`, show the `name` and `marks` of everyone with **85 or more**, highest marks first. When two students have the same marks, put them in alphabetical order of name.",
      ),
      CLASS_TABLE,
    ],
    examples: [
      {
        input: "select ...",
        output: "Arjun 91, Asha 91, Divya 88, Meena 85",
        explanation: "Highest first; Arjun comes before Asha because A-r comes before A-s.",
      },
    ],
    starter: answer("-- The students table is ready for you.\nselect \n"),
    visibleChecks: [
      rows(
        "Names and marks of students with 85 or more, best first",
        [
          ["Arjun", 91],
          ["Asha", 91],
          ["Divya", 88],
          ["Meena", 85],
        ],
        { setup: CLASS, ordered: true },
      ),
    ],
    hints: [
      "You need two columns, one table, one condition on marks, and an order.",
      "where marks >= 85, then order by marks with the biggest first.",
      "order by marks desc, name: the second column breaks ties.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-2-medium",
    moduleId: "pg-2",
    difficulty: "medium",
    title: "A report for each course",
    language: "sql",
    statement: [
      p(
        "For each `course`, show the course, how many students it has, and their average marks **rounded to 1 decimal place**. Put the courses in alphabetical order.",
      ),
      p("Count every student in the course, including one whose marks haven't been entered yet."),
      CLASS_TABLE,
    ],
    examples: [{ input: "select ...", output: "CS 4 85.7\nEC 3 79.3\nME 2 64.0" }],
    starter: answer("select \n"),
    visibleChecks: [
      rows(
        "One row per course: course, students, average",
        [
          ["CS", 4, 85.7],
          ["EC", 3, 79.3],
          ["ME", 2, 64.0],
        ],
        { setup: CLASS, ordered: true },
      ),
    ],
    hints: [
      "Rows per course means group by course. The other two columns are aggregates.",
      "count(*) counts every student; avg(marks) ignores the missing mark by itself; round(value, 1) trims it.",
      "select course, count(*), round(avg(marks), 1) from students group by course order by course;",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-2-hard",
    moduleId: "pg-2",
    difficulty: "hard",
    title: "Cities that did well",
    language: "sql",
    statement: [
      p(
        "Which cities are doing well? Show every city where **at least 3 students have marks** and the **average marks are above 75**. For each, show the city, how many students have marks, and the average rounded to 1 decimal. Best average first.",
      ),
      p("A student with no marks yet is not counted as one of the 'students who have marks'."),
      CLASS_TABLE,
    ],
    examples: [{ input: "select ...", output: "Chennai 3 85.7\nPune 3 83.0" }],
    starter: answer("select \n"),
    visibleChecks: [
      rows(
        "Chennai and Pune, best average first",
        [
          ["Chennai", 3, 85.7],
          ["Pune", 3, 83.0],
        ],
        { setup: CLASS, ordered: true },
      ),
    ],
    hints: [
      "You need groups (by city), and then a condition about each group, which is a job for having.",
      "Count the students who have marks with count(marks), not count(*): Delhi has three students but only two with marks.",
      "having count(marks) >= 3 and avg(marks) > 75, then order by the average, highest first.",
    ],
    flowchartRequired: false,
  },

  /* ---------------------------------------------------------------- Module 3: changing */
  {
    id: "pg-3-easy",
    moduleId: "pg-3",
    difficulty: "easy",
    title: "Welcome two new students",
    language: "sql",
    statement: [
      p(
        "The `students` table (id, name, marks) already has Asha. Add two more students: **Ravi** with 78 marks (id 2) and **Meena** with 85 marks (id 3).",
      ),
    ],
    examples: [{ input: "insert ...", output: "The table holds Asha, Ravi and Meena" }],
    starter: answer("-- The table already has Asha (id 1). Add Ravi and Meena.\n"),
    visibleChecks: [
      rows(
        "The table holds Asha, Ravi and Meena",
        [
          [1, "Asha", 90],
          [2, "Ravi", 78],
          [3, "Meena", 85],
        ],
        {
          setup:
            "create table students (id integer primary key, name text not null, marks integer);\ninsert into students values (1, 'Asha', 90);",
          query: "select id, name, marks from students order by id;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "insert into students (...) values (...); adds a row. Several rows can share one statement.",
      "List the columns, then give the values in the same order, one bracket for each row, separated by commas.",
      "insert into students (id, name, marks) values (2, 'Ravi', 78), (3, 'Meena', 85);",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-3-medium",
    moduleId: "pg-3",
    difficulty: "medium",
    title: "Grace marks, and a move",
    language: "sql",
    statement: [
      p("Two changes to the `students` table (id, name, city, marks):"),
      {
        type: "list",
        ordered: true,
        items: [
          "Give **5 grace marks** to every student who has **below 40**.",
          "Karan has moved: change his `city` to `'Pune'`.",
        ],
      },
      p("Change nothing else."),
    ],
    examples: [{ input: "Ravi has 35, Karan (Delhi) has 38", output: "Ravi 40, Karan 43 in Pune" }],
    starter: answer("-- Two statements: one update for the grace marks, one for Karan.\n"),
    visibleChecks: [
      rows(
        "Low marks are raised by 5, Karan lives in Pune, nobody else changed",
        [
          [1, "Pune", 91],
          [2, "Chennai", 40],
          [3, "Pune", 85],
          [4, "Pune", 43],
          [5, "Chennai", 88],
          [6, "Delhi", 55],
        ],
        {
          setup: `create table students (id integer primary key, name text, city text, marks integer);
insert into students values
  (1, 'Asha', 'Pune', 91), (2, 'Ravi', 'Chennai', 35), (3, 'Meena', 'Pune', 85),
  (4, 'Karan', 'Delhi', 38), (5, 'Divya', 'Chennai', 88), (6, 'Imran', 'Delhi', 55);`,
          query: "select id, city, marks from students order by id;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "Two separate update statements, each with its own where.",
      "The first is update students set marks = marks + 5 where marks < 40; the second is about one name.",
      "update students set city = 'Pune' where name = 'Karan'; Don't forget the where on either.",
    ],
    flowchartRequired: false,
  },
  {
    id: "pg-3-hard",
    moduleId: "pg-3",
    difficulty: "hard",
    title: "Clean up the duplicate sign-ups",
    language: "sql",
    statement: [
      p(
        "The `signups` table (id, email) has people who signed up more than once. **Delete the duplicates, but keep each person's earliest sign-up** (the one with the smallest id). Also delete every row where the email is missing.",
      ),
      sql(
        "id | email\n 1 | a@x.in\n 2 | b@x.in\n 3 | a@x.in      <- duplicate of 1, delete\n 4 | (null)      <- no email, delete\n 5 | c@x.in\n 6 | b@x.in      <- duplicate of 2, delete\n 7 | a@x.in      <- duplicate of 1, delete",
      ),
    ],
    examples: [{ input: "7 rows", output: "Ids 1, 2 and 5 remain" }],
    starter: answer("-- Look first (select), then delete.\n"),
    visibleChecks: [
      rows(
        "Only the earliest row of each email is left",
        [
          [1, "a@x.in"],
          [2, "b@x.in"],
          [5, "c@x.in"],
        ],
        {
          setup: `create table signups (id integer primary key, email text);
insert into signups values (1, 'a@x.in'), (2, 'b@x.in'), (3, 'a@x.in'), (4, null), (5, 'c@x.in'), (6, 'b@x.in'), (7, 'a@x.in');`,
          query: "select id, email from signups order by id;",
          ordered: true,
        },
      ),
    ],
    hints: [
      "A row is a duplicate if another row has the same email and a smaller id. A subquery can ask that.",
      "delete from signups where exists (select 1 from signups other where other.email = signups.email and other.id < signups.id);",
      "A second statement removes the null emails: delete from signups where email is null; Run both.",
    ],
    flowchartRequired: false,
  },

  /* ------------------------------------------------------------------ Test questions */
  {
    id: "pg-ft-1",
    moduleId: "pg-test",
    difficulty: "easy",
    title: "A table for books",
    language: "sql",
    statement: [
      p(
        "Make a table `books` with `id` (whole number, primary key), `title` (text, required) and `price` (numeric(8,2)).",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows(
        "books has id, title and price",
        [
          ["id", "integer", "NO"],
          ["title", "text", "NO"],
          ["price", "numeric", "YES"],
        ],
        { query: COLUMNS("books"), ordered: true },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-ft-2",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "The Pune students",
    language: "sql",
    statement: [
      p(
        "From `students` (the table is made for you), show the names of students who live in **Pune**, in alphabetical order.",
      ),
    ],
    examples: [],
    starter: answer("select \n"),
    visibleChecks: [
      rows("Asha, Meena, Sneha", [["Asha"], ["Meena"], ["Sneha"]], {
        setup: CLASS,
        ordered: true,
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-ft-3",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Remove failed students",
    language: "sql",
    statement: [
      p(
        "Delete every student from `students` whose marks are below 60. Students with no marks yet must stay.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows("Imran (55) and Karan (62): only Imran goes", [[8]], {
        setup: CLASS,
        query: "select count(*)::int from students;",
      }),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-ft-4",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "A table with rules",
    language: "sql",
    statement: [
      p(
        "Make `accounts` with `id` (whole number, primary key), `owner` (text, required) and `balance` (numeric(12,2), required, never below 0, 0 unless given).",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows(
        "accounts has the three columns, with required fields",
        [
          ["id", "integer", "NO"],
          ["owner", "text", "NO"],
          ["balance", "numeric", "NO"],
        ],
        { query: COLUMNS("accounts"), ordered: true },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-ft-5",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Students per city",
    language: "sql",
    statement: [
      p(
        "Show each city and how many students live there, most students first. For equal counts, alphabetical by city.",
      ),
    ],
    examples: [],
    starter: answer("select \n"),
    visibleChecks: [
      rows(
        "Each city has 3 students, so the cities come in alphabetical order",
        [
          ["Chennai", 3],
          ["Delhi", 3],
          ["Pune", 3],
        ],
        { setup: CLASS, ordered: true },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
  {
    id: "pg-ft-6",
    moduleId: "pg-test",
    difficulty: "medium",
    title: "Add a student, fix a mark",
    language: "sql",
    statement: [
      p(
        "In `students` (id, name, city, course, marks): add **Nisha** from Pune, course CS, 80 marks, id 10. Then set Pooja's marks to 70.",
      ),
    ],
    examples: [],
    starter: answer(""),
    visibleChecks: [
      rows(
        "Nisha is added and Pooja has 70",
        [
          [9, 70],
          [10, 80],
        ],
        {
          setup: CLASS,
          query: "select id, marks from students where id >= 9 order by id;",
          ordered: true,
        },
      ),
    ],
    hints: ["", "", ""],
    flowchartRequired: false,
  },
];
