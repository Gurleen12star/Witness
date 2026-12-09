import type { Lesson } from "@witness/shared";
import { check, list, p, sql, tip, warn } from "../helpers.js";

/** PostgreSQL, Foundation: storing, reading and changing data. */
export const pgLessons: Lesson[] = [
  /* ------------------------------------------------------------ Module 1: storing data */
  {
    id: "pg-1-1",
    title: "Tables, columns and types",
    minutes: 10,
    blocks: [
      p(
        "A **database** keeps data in **tables**. A table looks like a spreadsheet: each **column** says what kind of fact is stored (a name, a mark), and each **row** is one thing (one student). Unlike a spreadsheet, the database makes sure every value in a column is the kind of value the column promised.",
      ),
      p("You make a table with `create table`, and name each column with its **type**:"),
      sql(
        "create table students (\n  id integer,\n  name text,\n  marks integer\n);",
        "A table with three columns",
      ),
      p("The types you will use most:"),
      list([
        "`integer`: whole numbers, such as ids and marks.",
        "`text`: any words, from one letter to a whole essay.",
        "`numeric(8,2)`: exact decimals, with up to 8 digits and 2 after the point. Use it for money, never for anything you will add up and compare.",
        "`boolean`: `true` or `false`.",
        "`date` and `timestamptz`: a day, and a moment in time with its time zone.",
      ]),
      p("Rows go in with `insert`, and `select` shows what is in a table:"),
      sql(
        "insert into students (id, name, marks) values (1, 'Asha', 91);\ninsert into students (id, name, marks) values (2, 'Ravi', 78);\n\nselect * from students;",
        "Add two rows, then look at the table",
      ),
      warn(
        "Text goes in **single** quotes: `'Asha'`. Double quotes mean something else in SQL (a name of a table or column), so `\"Asha\"` is an error. End every statement with a semicolon.",
      ),
      tip(
        "Names are lower case with underscores: `joined_on`, not `JoinedOn`. PostgreSQL turns unquoted names into lower case anyway, so lower case from the start saves a lot of confusion.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table pets (\n  id integer,\n  name text,\n  age integer\n);\n\ninsert into pets values (1, 'Moti', 3);\ninsert into pets values (2, 'Chintu', 5);\n\nselect * from pets;",
        prompt: "Add a third pet, then run it again to see your new row.",
      },
      check(
        "pg-1-1-a",
        "Which type would you choose for the price of a book, such as 249.50?",
        ["integer", "text", "numeric(8,2)", "boolean"],
        2,
        "numeric keeps decimals exactly. integer would lose the .50, and text can't be added up.",
      ),
      check(
        "pg-1-1-b",
        "Which of these puts the name Asha in a column?",
        ['values ("Asha")', "values ('Asha')", "values (Asha)", "values [Asha]"],
        1,
        "Text goes in single quotes. Double quotes are for the names of tables and columns.",
      ),
    ],
  },
  {
    id: "pg-1-2",
    title: "Keys and rules that protect your data",
    minutes: 12,
    blocks: [
      p(
        "A table with no rules will take anything: two students with the same id, a mark of -40, a name left empty. **Constraints** are rules you write once, in the table, and the database enforces for ever, whichever program is adding the data.",
      ),
      sql(
        "create table students (\n  id integer primary key,\n  name text not null,\n  email text not null unique,\n  marks integer check (marks between 0 and 100),\n  city text default 'Pune'\n);",
        "A table that protects itself",
      ),
      list([
        "`primary key`: this column identifies the row. It can't repeat and can't be empty. Every table should have one.",
        "`not null`: the value is required.",
        "`unique`: no two rows may have the same value (two students can't share an email).",
        "`check (...)`: any condition that must be true for the row to be allowed.",
        "`default`: the value used when an insert doesn't give one.",
      ]),
      p("When a rule is broken, PostgreSQL refuses the whole statement and says which rule:"),
      sql(
        "insert into students (id, name, email, marks) values (1, 'Asha', 'asha@example.com', 120);\n-- ERROR: new row for relation \"students\" violates check constraint \"students_marks_check\"",
        "A mark of 120 is refused",
      ),
      p(
        "Ids can be numbered for you. `generated always as identity` makes the database count 1, 2, 3 as rows come in, so you never choose ids by hand:",
      ),
      sql(
        "create table courses (\n  id integer generated always as identity primary key,\n  title text not null\n);\n\ninsert into courses (title) values ('Web basics'), ('Databases');\nselect * from courses;",
      ),
      p(
        "Tables can point at each other. A **foreign key** says a value must exist in another table, so a student can't belong to a department that doesn't exist:",
      ),
      sql(
        "create table departments (\n  code text primary key,\n  name text not null\n);\n\ncreate table students (\n  id integer primary key,\n  name text not null,\n  dept text not null references departments (code)\n);",
        "dept must be one of the codes in departments",
      ),
      tip(
        "Put the rules in the database, not only in your app. The app has bugs and so will the next app that uses the same data. The database is the one place every change must pass through.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table books (\n  id integer primary key,\n  title text not null,\n  price numeric(8,2) check (price > 0)\n);\n\ninsert into books values (1, 'Learn SQL', 299.00);\n-- Try a book with no title, or a price of -5, and read the error.\ninsert into books values (2, 'Learn Express', 349.50);\n\nselect * from books;",
        prompt: "Break a rule on purpose and read the message. Errors are information.",
      },
      check(
        "pg-1-2-a",
        "What stops two students from having the same email?",
        ["not null", "unique", "default", "check"],
        1,
        "unique means no two rows may hold the same value in that column.",
      ),
      check(
        "pg-1-2-b",
        "A student row says dept = 'XX' but no department has that code. What happens with a foreign key?",
        [
          "The row is saved anyway",
          "PostgreSQL refuses the insert",
          "PostgreSQL creates the department",
          "The dept becomes null",
        ],
        1,
        "A foreign key only allows values that exist in the other table.",
      ),
    ],
  },

  /* ------------------------------------------------------------ Module 2: reading data */
  {
    id: "pg-2-1",
    title: "Asking questions with SELECT",
    minutes: 12,
    blocks: [
      p(
        "`select` is how you ask the database a question. You say **which columns** you want, **from which table**, and (optionally) **which rows** and in **what order**.",
      ),
      sql(
        "select name, marks\nfrom students\nwhere marks >= 80\norder by marks desc\nlimit 3;",
        "The three best students with 80 or more",
      ),
      list(
        [
          "`select name, marks`: the columns to show. `*` means all of them.",
          "`from students`: the table.",
          "`where marks >= 80`: only rows for which this is true.",
          "`order by marks desc`: highest first (`asc` is lowest first, and the default).",
          "`limit 3`: stop after three rows.",
        ],
        true,
      ),
      p("In `where` you can combine conditions, match words and test for a list:"),
      sql(
        "where city = 'Pune' and marks > 70\nwhere city = 'Pune' or city = 'Delhi'\nwhere city in ('Pune', 'Delhi')\nwhere name like 'A%'        -- starts with A\nwhere marks between 60 and 80\nwhere marks is null         -- not marks = null!",
        "Conditions you will use all the time",
      ),
      warn(
        "A missing value is `null`, and it is never equal to anything, not even to another null. `marks = null` is never true. Ask with `is null` or `is not null`.",
      ),
      p("You can rename a column in the answer with `as`, and work things out as you go:"),
      sql("select name, marks + 5 as with_grace\nfrom students\norder by with_grace desc;"),
      {
        type: "tryit",
        language: "sql",
        code: "create table students (id integer, name text, city text, marks integer);\ninsert into students values\n  (1, 'Asha', 'Pune', 91),\n  (2, 'Ravi', 'Chennai', 78),\n  (3, 'Meena', 'Pune', 85),\n  (4, 'Karan', 'Delhi', 62);\n\nselect name, marks\nfrom students\nwhere city = 'Pune'\norder by marks desc;",
        prompt: "Show every student whose name has an a in it, lowest marks first.",
      },
      check(
        "pg-2-1-a",
        "Which finds the students whose marks have not been entered yet?",
        ["where marks = null", "where marks = 0", "where marks is null", "where marks == null"],
        2,
        "null is never equal to anything. Only `is null` finds it.",
      ),
      check(
        "pg-2-1-b",
        "What does `order by marks desc limit 1` give?",
        ["The lowest mark", "The highest mark's row", "Every row, highest first", "An error"],
        1,
        "desc puts the highest first, and limit 1 keeps only that first row.",
      ),
    ],
  },
  {
    id: "pg-2-2",
    title: "Counting and grouping",
    minutes: 12,
    blocks: [
      p(
        "Often you don't want the rows, you want a **number about** them: how many, the total, the average. These are **aggregate** functions: `count`, `sum`, `avg`, `min`, `max`.",
      ),
      sql(
        "select count(*) as students, avg(marks) as average, max(marks) as best\nfrom students;",
        "One row about the whole table",
      ),
      p(
        "`group by` does the same **for each group**: one row for every different value of the column.",
      ),
      sql(
        "select city, count(*) as students, round(avg(marks), 1) as average\nfrom students\ngroup by city\norder by average desc;",
        "One row per city",
      ),
      p(
        "Two filters, two jobs. **`where` filters rows before grouping; `having` filters groups after.**",
      ),
      sql(
        "select city, count(*) as students\nfrom students\nwhere marks is not null      -- rows: only students with marks\ngroup by city\nhaving count(*) >= 2;        -- groups: only cities with two or more",
      ),
      warn(
        "`count(*)` counts rows. `count(marks)` counts only the rows where marks is not null. They differ when something is missing, and mixing them up is a classic wrong answer. `avg` also ignores nulls.",
      ),
      tip(
        "Every column in your `select` that isn't inside an aggregate must be in `group by`. If PostgreSQL complains, that is why.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table students (id integer, name text, city text, marks integer);\ninsert into students values\n  (1, 'Asha', 'Pune', 91),\n  (2, 'Ravi', 'Chennai', 78),\n  (3, 'Meena', 'Pune', 85),\n  (4, 'Karan', 'Chennai', null);\n\nselect city, count(*) as students, count(marks) as with_marks, avg(marks) as average\nfrom students\ngroup by city;",
        prompt: "Look at the Chennai row: why do students and with_marks differ?",
      },
      check(
        "pg-2-2-a",
        "A city has 3 students, but one has no marks. What do `count(*)` and `count(marks)` give?",
        ["3 and 3", "3 and 2", "2 and 3", "2 and 2"],
        1,
        "count(*) counts rows (3). count(marks) skips the null (2).",
      ),
      check(
        "pg-2-2-b",
        "You want only the cities that have more than 5 students. Where does that condition go?",
        ["where count(*) > 5", "having count(*) > 5", "order by count(*) > 5", "limit 5"],
        1,
        "The condition is about a group, so it goes in having. where can't see counts, because it runs before grouping.",
      ),
    ],
  },

  /* ----------------------------------------------------------- Module 3: changing data */
  {
    id: "pg-3-1",
    title: "INSERT, UPDATE and DELETE",
    minutes: 10,
    blocks: [
      p("Three statements change what a table holds. **`insert`** adds rows:"),
      sql(
        "insert into students (id, name, marks)\nvalues (4, 'Karan', 62),\n       (5, 'Divya', 88);",
        "Several rows in one statement",
      ),
      p("**`update`** changes values in rows that already exist. `set` says what to change:"),
      sql(
        "update students\nset marks = marks + 5\nwhere marks < 40;",
        "Five grace marks for everyone below 40",
      ),
      p("**`delete`** removes rows:"),
      sql("delete from students\nwhere id = 4;"),
      warn(
        "`update` and `delete` without a `where` change **every row**. `delete from students;` empties the table, and nobody will ask 'are you sure?'. Write the `where` first, every time.",
      ),
      p(
        "Add `returning` to see exactly which rows were touched. It turns a change into a question you can read:",
      ),
      sql("update students\nset city = 'Pune'\nwhere name = 'Karan'\nreturning id, name, city;"),
      {
        type: "tryit",
        language: "sql",
        code: "create table students (id integer primary key, name text, marks integer);\ninsert into students values (1, 'Asha', 91), (2, 'Ravi', 35), (3, 'Meena', 85);\n\nupdate students set marks = marks + 5 where marks < 40 returning *;",
        prompt: "Delete Meena, using returning to see her row go.",
      },
      check(
        "pg-3-1-a",
        "What does `update students set marks = 0;` do?",
        [
          "Sets marks to 0 for students with no marks",
          "Sets marks to 0 for every student",
          "Gives an error: where is missing",
          "Nothing",
        ],
        1,
        "Without a where, update touches every row. PostgreSQL won't stop you.",
      ),
      check(
        "pg-3-1-b",
        "Which adds 10 to Ravi's marks only?",
        [
          "update students set marks = 10 where name = 'Ravi';",
          "update students set marks = marks + 10 where name = 'Ravi';",
          "insert into students (marks) values (10);",
          "update students set marks + 10;",
        ],
        1,
        "marks = marks + 10 reads the old value and adds to it. The first option replaces the mark with 10.",
      ),
    ],
  },
  {
    id: "pg-3-2",
    title: "Changing data safely",
    minutes: 10,
    blocks: [
      p(
        "Professionals follow a habit that costs ten seconds and saves jobs: **write the `select` first**. Use the very same `where`, look at the rows it finds, and only then turn it into an `update` or `delete`.",
      ),
      sql(
        "-- 1. Which rows will I change?\nselect * from signups where email is null;\n\n-- 2. Happy with that list? Same where, new verb.\ndelete from signups where email is null;",
      ),
      p(
        "A **transaction** makes a group of changes all-or-nothing. Between `begin` and `commit` nothing is final; `rollback` undoes everything since `begin`:",
      ),
      sql(
        "begin;\n  update accounts set balance = balance - 500 where id = 1;\n  update accounts set balance = balance + 500 where id = 2;\ncommit;   -- or rollback; to undo both",
        "A transfer: either both lines happen, or neither",
      ),
      p(
        "Without a transaction, a crash between the two updates would take 500 rupees out of one account and put it nowhere.",
      ),
      p(
        "Sometimes you want to add a row if it is new, or change it if it already exists. `on conflict` handles a duplicate key without an error:",
      ),
      sql(
        "insert into students (id, name, marks)\nvalues (1, 'Asha', 95)\non conflict (id) do update set marks = excluded.marks;",
        "An upsert: insert, or update if the id is taken",
      ),
      tip(
        "Deleting is forever. Many real systems never delete: they add a `deleted_at` column and filter it out. You will meet that idea again when you build an app.",
      ),
      {
        type: "tryit",
        language: "sql",
        code: "create table signups (id serial primary key, email text);\ninsert into signups (email) values ('a@x.in'), (null), ('b@x.in'), (null);\n\n-- Look first:\nselect * from signups where email is null;",
        prompt: "Now delete exactly those rows, and select * to check what's left.",
      },
      check(
        "pg-3-2-a",
        "What is the safest first step before `delete from orders where status = 'old'`?",
        [
          "Run it and see",
          "Run `select * from orders where status = 'old'` and read the rows",
          "Add limit 1",
          "Drop the table",
        ],
        1,
        "A select with the same where shows exactly what the delete would remove.",
      ),
      check(
        "pg-3-2-b",
        "Two updates move money between accounts. What makes sure both happen or neither?",
        ["A semicolon", "A transaction", "A primary key", "order by"],
        1,
        "begin ... commit groups statements so they succeed or fail together.",
      ),
    ],
  },
];
