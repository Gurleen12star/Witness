import type { Block, Lesson } from "@witness/shared";
import { check, list, p, sql, tip, warn } from "../helpers.js";

type Quiz = [question: string, options: string[], answer: number, why: string];

/** One lesson: the teaching blocks, a snippet to run, and two questions. */
function lesson(
  id: string,
  title: string,
  minutes: number,
  blocks: Block[],
  tryit: { code: string; prompt: string },
  quiz: [Quiz, Quiz],
): Lesson {
  return {
    id,
    title,
    minutes,
    blocks: [
      ...blocks,
      { type: "tryit", language: "mysql", code: tryit.code, prompt: tryit.prompt },
      ...quiz.map(([question, options, answer, why], at) =>
        check(`${id}-${at === 0 ? "a" : "b"}`, question, options, answer, why),
      ),
    ],
  };
}

/** MySQL: nine modules, two lessons each. */
export const mysqlLessons: Lesson[] = [
  /* ------------------------------------------------------------ 1: storing data */
  lesson(
    "mysql-1-1",
    "Tables, columns and types",
    10,
    [
      p(
        "**MySQL** is a database server. It keeps data in **tables**, like spreadsheets with strict rules: each **column** has a name and a type, and each **row** is one thing, such as one student.",
      ),
      sql(
        "create table students (\n  id int,\n  name varchar(50),\n  marks int\n);",
        "A table with three columns",
      ),
      p("The types you will use most:"),
      list([
        "`int`: whole numbers. `bigint` is the same but much bigger.",
        "`varchar(50)`: text of up to 50 characters. `text` holds long writing.",
        "`decimal(8, 2)`: exact decimals, 8 digits in all and 2 after the point. Use it for money. `float` and `double` are approximate.",
        "`date`, `datetime` and `timestamp`: a day, and a day with a time.",
        "`boolean` is another name for `tinyint(1)`: 0 is false and 1 is true.",
      ]),
      p("Rows go in with `insert`, and `select` reads them:"),
      sql(
        "insert into students (id, name, marks) values (1, 'Asha', 91), (2, 'Ravi', 78);\n\nselect * from students;",
        "Two rows in one statement",
      ),
      warn(
        "Text goes in **single** quotes: `'Asha'`. Backticks (`` `name` ``) are for the names of tables and columns, and every statement ends with a semicolon.",
      ),
    ],
    {
      code: "create table pets (\n  id int,\n  name varchar(30),\n  age int\n);\n\ninsert into pets values (1, 'Moti', 3), (2, 'Chintu', 5);\n\nselect * from pets;",
      prompt: "Add a third pet, then run it again to see your row.",
    },
    [
      [
        "Which type should hold a price such as 249.50?",
        ["int", "varchar(10)", "decimal(8, 2)", "boolean"],
        2,
        "decimal stores decimals exactly. int would drop the .50 and varchar cannot be added up.",
      ],
      [
        "Which of these puts the name Asha in a column?",
        ['values ("Asha")', "values ('Asha')", "values (Asha)", "values [Asha]"],
        1,
        "Text goes in single quotes. A bare word is read as a column name.",
      ],
    ],
  ),
  lesson(
    "mysql-1-2",
    "Keys, auto_increment and not null",
    12,
    [
      p(
        "A table with no rules lets in anything, including two rows that look the same. You add rules to the columns, and MySQL refuses any row that breaks them.",
      ),
      sql(
        "create table books (\n  id int primary key auto_increment,\n  title varchar(100) not null,\n  year int\n);",
        "A key, an automatic id and a required title",
      ),
      list([
        "`primary key` makes the column the row's identity. It can never be null and never repeat.",
        "`auto_increment` fills the id for you: 1, 2, 3. Leave it out of your insert.",
        "`not null` means the column must always have a value.",
        "`unique` lets a column repeat nothing, without being the main key. `default 0` fills in a value when you give none.",
      ]),
      sql(
        "insert into books (title, year) values ('Malgudi Days', 1943);\ninsert into books (title) values ('Gitanjali');\n\nselect * from books;",
        "The id fills itself; year stays empty (null)",
      ),
      p(
        "A rule can also be a test on the value. `check (stock >= 0)` refuses a negative stock. MySQL 8 enforces checks (older versions quietly ignored them).",
      ),
      tip(
        "Put the rules in the table, not only in your program. A program has bugs and several programs may share one database. A rule in the table holds for all of them.",
      ),
    ],
    {
      code: "create table items (\n  id int primary key auto_increment,\n  sku varchar(10) not null unique,\n  stock int not null default 0,\n  check (stock >= 0)\n);\n\ninsert into items (sku) values ('PEN');\ninsert into items (sku, stock) values ('INK', 5);\nselect * from items;",
      prompt: "Add a row with the sku 'PEN' again. What does MySQL say? Then try a stock of -1.",
    },
    [
      [
        "What does `auto_increment` do?",
        [
          "Adds 1 to every number in the table",
          "Gives each new row the next id, so you do not",
          "Sorts the table by id",
          "Makes the column unique and required",
        ],
        1,
        "MySQL counts for you. You insert the other columns and the id fills in.",
      ],
      [
        "A column is `not null`. What happens when an insert gives it no value (and no default)?",
        [
          "It is filled with 0",
          "It is filled with an empty string",
          "MySQL refuses the insert",
          "The row is saved and the column is empty",
        ],
        2,
        "A required column without a value is an error, so bad rows never get in.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 2: reading data */
  lesson(
    "mysql-2-1",
    "select, where and order by",
    10,
    [
      p(
        "A `select` asks a question of a table. You say which **columns** you want, from which **table**, which **rows** qualify, and in what **order**.",
      ),
      sql(
        "select name, marks\nfrom students\nwhere marks >= 85\norder by marks desc, name;",
        "Name and marks of the high scorers, best first",
      ),
      list([
        "`select *` means every column. Name the columns you need instead; it is clearer and faster.",
        "`where` keeps the rows whose test is true: `=`, `<>` (not equal), `<`, `<=`, `>`, `>=`.",
        "Join tests with `and`, `or` and `not`. `city in ('Pune', 'Delhi')` is a short way to write several `or` tests.",
        "`between 60 and 80` includes both ends. `like 'A%'` matches text that starts with A.",
        "`order by` sorts. `desc` is high to low. A second column breaks ties.",
      ]),
      p(
        "A missing value is **null**, and null is never equal to anything, not even to itself. So `marks = null` matches nothing. Write `marks is null` or `marks is not null`.",
      ),
      warn(
        "Mixing `and` and `or` without brackets is a common bug: `and` is worked out first. Write `(a or b) and c` when you mean it.",
      ),
    ],
    {
      code: "create table students (name varchar(30), city varchar(30), marks int);\ninsert into students values\n  ('Asha', 'Pune', 91), ('Ravi', 'Chennai', 78), ('Meena', 'Pune', 85), ('Pooja', 'Delhi', null);\n\nselect name, marks from students where marks >= 80 order by marks desc;",
      prompt:
        "Change the test to `marks is null`. Then try `marks = null` and see why that finds nothing.",
    },
    [
      [
        "How do you find students with no marks recorded?",
        ["where marks = null", "where marks = 0", "where marks is null", "where not marks"],
        2,
        "Null means unknown, so `= null` is never true. `is null` is the test.",
      ],
      [
        "What does `order by marks desc, name` do?",
        [
          "Sorts by name, then by marks",
          "Sorts by marks high to low, and by name when marks tie",
          "Sorts by marks low to high",
          "Removes students with the same marks",
        ],
        1,
        "The first column decides the order and the next one only breaks ties. `desc` means high to low.",
      ],
    ],
  ),
  lesson(
    "mysql-2-2",
    "Searching, limits and distinct",
    12,
    [
      p("Real questions are rarely exact. Here are the tools for the in-between."),
      sql(
        "select name from students where name like '%a%';\nselect name from students where name like 'A_ha';",
        "% matches any run of letters, _ matches exactly one",
      ),
      list([
        "`like` matching is not case-sensitive in MySQL's usual setup, so `'%a%'` finds Asha and Anil.",
        "`distinct` removes repeats: `select distinct city from students`.",
        "`limit 3` returns at most 3 rows. `limit 3 offset 2` skips 2 and returns the next 3. That is how a page of results is made.",
        "`coalesce(marks, 0)` swaps a null for 0 in the answer.",
      ]),
      sql(
        "select name, marks\nfrom students\norder by marks is null, marks desc\nlimit 3 offset 2;",
        "The third to fifth of the ranking, missing marks last",
      ),
      p(
        "MySQL sorts nulls **first** when ascending, which is rarely what you want. `order by marks is null` is 0 for real marks and 1 for missing ones, so real marks come first.",
      ),
      tip(
        "Always add an `order by` when you use `limit`. Without it the database may give a different 3 rows each time.",
      ),
    ],
    {
      code: "create table students (name varchar(30), city varchar(30), marks int);\ninsert into students values\n  ('Asha', 'Pune', 91), ('Ravi', 'Chennai', 78), ('Meena', 'Pune', 85), ('Anil', 'Delhi', null), ('Divya', 'Chennai', 88);\n\nselect distinct city from students order by city;",
      prompt: "Try `select name from students where name like '%a%'`, then add `limit 2 offset 1`.",
    },
    [
      [
        "What does `limit 3 offset 2` return?",
        ["Rows 1 to 3", "Rows 3 to 5", "Rows 2 to 4", "The last 3 rows"],
        1,
        "Offset 2 skips two rows, then 3 rows are returned: the third, fourth and fifth.",
      ],
      [
        "Which pattern matches every name that ends with `a`?",
        ["like 'a%'", "like '%a'", "like '%a%'", "like 'a'"],
        1,
        "`%` stands for any run of letters, so `%a` is anything followed by a final a.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 3: changing data */
  lesson(
    "mysql-3-1",
    "insert, update and delete",
    10,
    [
      p(
        "Three statements change what is stored. Two of them can be dangerous if you forget one small word.",
      ),
      sql(
        "insert into students values (10, 'Tara', 'Pune', 'CS', 80);\n\nupdate students set marks = 70 where name = 'Pooja';\n\ndelete from students where marks is null;",
        "Add a row, change a row, remove rows",
      ),
      list([
        "`insert` takes the values in the table's column order, or name the columns: `insert into students (id, name) values (11, 'Uma')`.",
        "`update ... set ...` changes columns. `set marks = marks + 5` reads the old value first.",
        "`delete from` removes rows.",
      ]),
      warn(
        "`update` and `delete` **without a `where`** change or remove **every row**. Write the `where` first, and run it as a `select` to see which rows it picks.",
      ),
      p(
        "MySQL Workbench and many tools turn on **safe update mode**, which refuses an `update` or `delete` whose `where` does not use a key. It is a seatbelt, not a substitute for care.",
      ),
      tip(
        "Before a risky `delete`, run `select * from students where marks is null;` and check the rows. Then change the first word.",
      ),
    ],
    {
      code: "create table students (id int primary key, name varchar(30), marks int);\ninsert into students values (1, 'Asha', 91), (2, 'Ravi', 55), (3, 'Pooja', null);\n\nupdate students set marks = marks + 5 where marks < 60;\ndelete from students where marks is null;\n\nselect * from students;",
      prompt: "Remove the `where` from the update and run it. Which rows changed?",
    },
    [
      [
        "What happens when you run `update students set marks = 0;`?",
        [
          "It is refused because there is no where",
          "Only the first row changes",
          "Every row's marks become 0",
          "Only rows with marks change",
        ],
        2,
        "With no `where` every row matches. That is why the where is written first.",
      ],
      [
        "Which statement adds 5 marks to Imran?",
        [
          "update students set marks + 5 where name = 'Imran'",
          "update students set marks = marks + 5 where name = 'Imran'",
          "insert students marks 5 where name = 'Imran'",
          "update marks += 5 in students",
        ],
        1,
        "`set marks = marks + 5` reads the old value and writes the new one.",
      ],
    ],
  ),
  lesson(
    "mysql-3-2",
    "Upserts and affected rows",
    12,
    [
      p(
        "Often you want to add a row **or**, if it is already there, change it. Doing a `select` first and then choosing is slow and can go wrong when two people do it together. MySQL does it in one step:",
      ),
      sql(
        "insert into stock (sku, qty)\nvalues ('PEN', 7), ('BAG', 4) as incoming\non duplicate key update qty = stock.qty + incoming.qty;",
        "New sku: inserted. Existing sku: quantity added",
      ),
      list([
        "It needs a `primary key` or `unique` column to know when a row is a duplicate.",
        "`as incoming` names the new rows, so the update can read `incoming.qty` (the older `values(qty)` form still works but is deprecated).",
        "`replace into` deletes the old row and inserts a new one. That also runs delete triggers and resets columns you did not give, so prefer `on duplicate key update`.",
        "`insert ignore` quietly skips rows that break a rule. It hides errors, so use it rarely.",
      ]),
      p(
        "After a write, MySQL tells you how many rows it changed. `row_count()` gives the number, and `last_insert_id()` gives the id that `auto_increment` just made.",
      ),
      sql(
        "insert into books (title) values ('Godan');\nselect last_insert_id();",
        "The id of the row you just added",
      ),
    ],
    {
      code: "create table stock (sku varchar(10) primary key, qty int);\ninsert into stock values ('PEN', 10), ('INK', 5);\n\ninsert into stock (sku, qty) values ('PEN', 7), ('BAG', 4) as incoming\non duplicate key update qty = stock.qty + incoming.qty;\n\nselect * from stock order by sku;",
      prompt: "Change `stock.qty + incoming.qty` to `incoming.qty` and see what changes.",
    },
    [
      [
        "What does `on duplicate key update` need to work?",
        [
          "A foreign key",
          "A primary key or a unique column",
          "A trigger",
          "An index on every column",
        ],
        1,
        "MySQL decides a row is a duplicate when it breaks a primary key or unique rule.",
      ],
      [
        "Why is `replace into` riskier than an upsert?",
        [
          "It is slower to type",
          "It deletes the old row and inserts a new one, so unlisted columns reset and delete triggers run",
          "It only works on empty tables",
          "It ignores errors",
        ],
        1,
        "A replace is really a delete plus an insert, which can lose data in columns you did not name.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 4: relationships */
  lesson(
    "mysql-4-1",
    "Joining two tables",
    12,
    [
      p(
        "Real data is split over tables so nothing is written twice. A shop has `customers` and `orders`, and each order holds the **id** of its customer. A **join** puts the pieces back together in the answer.",
      ),
      sql(
        "select c.name, o.amount\nfrom orders o\njoin customers c on c.id = o.customer_id\norder by o.id;",
        "Each order with its customer's name",
      ),
      list([
        "`orders o` gives the table a short name (an **alias**), so you can write `o.amount`.",
        "`on c.id = o.customer_id` says which rows belong together.",
        "A plain `join` (also called `inner join`) keeps only the rows that match on both sides.",
        "A `left join` keeps **every** row of the left table, with nulls where nothing matches.",
      ]),
      sql(
        "select c.name, count(o.id) as orders\nfrom customers c\nleft join orders o on o.customer_id = c.id\ngroup by c.id, c.name;",
        "Everyone is listed, even those with 0 orders",
      ),
      warn(
        "Count with `count(o.id)`, not `count(*)`. For a customer with no orders the join makes one row of nulls, and `count(*)` would call that one order.",
      ),
    ],
    {
      code: "create table customers (id int primary key, name varchar(30));\ncreate table orders (id int primary key, customer_id int, amount int);\ninsert into customers values (1, 'Anil'), (2, 'Bina'), (3, 'Dia');\ninsert into orders values (1, 1, 500), (2, 1, 300), (3, 2, 200);\n\nselect c.name, o.amount from customers c left join orders o on o.customer_id = c.id;",
      prompt: "Change `left join` to `join`. Who disappears, and why?",
    },
    [
      [
        "A customer has no orders. Which join still lists them?",
        ["join", "inner join", "left join from customers", "cross join"],
        2,
        "`left join` keeps every row on the left, with nulls on the right when nothing matches.",
      ],
      [
        "What happens when you join with no `on` condition?",
        [
          "MySQL guesses the link",
          "Every row pairs with every row on the other side",
          "The query is refused",
          "Only the first row of each table is used",
        ],
        1,
        "Without a condition a join pairs everything with everything (a cross join). With 1000 × 1000 rows that is a million rows.",
      ],
    ],
  ),
  lesson(
    "mysql-4-2",
    "Foreign keys and cascades",
    12,
    [
      p(
        "A join works only if the ids really match. A **foreign key** makes the database check that: a column must hold the id of a row that exists in another table.",
      ),
      sql(
        "create table reviews (\n  id int primary key auto_increment,\n  book_id int not null,\n  stars int not null,\n  foreign key (book_id) references books (id) on delete cascade\n);",
        "A review must belong to a real book",
      ),
      list([
        "An insert with a `book_id` that does not exist is **refused**.",
        "`on delete cascade`: deleting a book deletes its reviews too.",
        "`on delete restrict` (the default) refuses to delete a book that still has reviews. `on delete set null` keeps the reviews and empties their `book_id`.",
        "Foreign keys work in **InnoDB**, MySQL's normal storage engine. The parent column must be a key, and both columns must have the same type.",
      ]),
      p("Choose the action by asking: if the parent goes, does the child still mean anything?"),
      list([
        "A review of a deleted book means nothing: **cascade**.",
        "An invoice of a deleted customer must be kept for the tax office: **restrict**, and delete nothing.",
        "A ticket assigned to a person who left: **set null**.",
      ]),
      tip(
        "Cascades are powerful. One delete can remove thousands of rows. Be sure which tables hang off a parent before you choose it.",
      ),
    ],
    {
      code: "create table books (id int primary key auto_increment, title varchar(50));\ncreate table reviews (\n  id int primary key auto_increment,\n  book_id int not null,\n  stars int,\n  foreign key (book_id) references books (id) on delete cascade\n);\ninsert into books (title) values ('Godan'), ('Gitanjali');\ninsert into reviews (book_id, stars) values (1, 5), (1, 4), (2, 3);\ndelete from books where id = 1;\nselect * from reviews;",
      prompt: "Add `insert into reviews (book_id, stars) values (99, 5);` and read the error.",
    },
    [
      [
        "What does a foreign key guarantee?",
        [
          "The column is unique",
          "The column holds only ids of rows that exist in the other table",
          "The table is faster",
          "The column is never null",
        ],
        1,
        "It links the tables, so a row cannot point at something that does not exist.",
      ],
      [
        "A book is deleted and its reviews are deleted with it. Which rule did that?",
        ["on delete restrict", "on delete set null", "on delete cascade", "on update cascade"],
        2,
        "`cascade` passes the delete down to the child rows.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 5: indexes */
  lesson(
    "mysql-5-1",
    "What an index is",
    10,
    [
      p(
        "Without help, MySQL answers `where city = 'Pune'` by reading **every row**. That is fine for 100 rows and painful for 10 million. An **index** is a sorted list of one column's values with pointers to the rows, like the index at the back of a book.",
      ),
      sql(
        "create index idx_students_city on students (city);",
        "Now a search by city jumps straight to the matches",
      ),
      list([
        "The primary key and every `unique` column already have an index.",
        "An index makes **reads** faster and **writes** slower, because each insert must also update the index. Add them for the searches you actually run.",
        "An index never changes the answer, only how fast it comes.",
      ]),
      p(
        "`explain` shows the plan MySQL chose. In its `key` column you can see which index it used, and `type = ALL` means it read the whole table.",
      ),
      sql(
        "explain select * from students where city = 'Pune';",
        "Ask MySQL how it will run the query",
      ),
      tip(
        "A `unique` index is two things at once: a speed-up and a rule that no two rows share the value. `alter table users add unique index uq_users_email (email);`",
      ),
    ],
    {
      code: "create table students (id int primary key, name varchar(30), city varchar(30));\ninsert into students values (1, 'Asha', 'Pune'), (2, 'Ravi', 'Chennai'), (3, 'Meena', 'Pune');\ncreate index idx_students_city on students (city);\n\nshow index from students;",
      prompt: "Add a second index on `name`, then run `show index from students;` again.",
    },
    [
      [
        "What does an index change?",
        [
          "What a query returns",
          "How quickly MySQL finds the rows, at some cost to writes",
          "How many columns a table has",
          "Whether a value can be null",
        ],
        1,
        "It is a speed trade: reads get faster and inserts and updates do a little more work.",
      ],
      [
        "Which columns need no extra index because they already have one?",
        [
          "Every int column",
          "The primary key and unique columns",
          "Every column used in a select",
          "Only varchar columns",
        ],
        1,
        "MySQL builds an index to enforce primary key and unique rules.",
      ],
    ],
  ),
  lesson(
    "mysql-5-2",
    "Composite indexes and reading explain",
    14,
    [
      p(
        "An index can cover **several columns**, in an order you choose. Think of a phone book sorted by last name and then first name: great for finding all the Sharmas, useless for finding all the Priyas.",
      ),
      sql(
        "create index idx_course_marks on students (course, marks);\n\nselect name from students where course = 'CS' order by marks desc;",
        "One index serves the filter and the sort",
      ),
      list([
        "**Leftmost prefix**: the index on `(course, marks)` helps a search by `course`, or by `course` and `marks`. It does **not** help a search by `marks` alone.",
        "Put the columns you compare with `=` first, then the one you sort by or compare with a range.",
        "Wrapping the column in a function hides it from the index: `where year(placed_on) = 2026` reads every row. Write `where placed_on >= '2026-01-01' and placed_on < '2027-01-01'`.",
        "A leading wildcard hides it too: `like '%a'` cannot use an index, but `like 'A%'` can.",
      ]),
      p("In `explain`, look at three columns:"),
      list([
        "`type`: `ALL` is a full scan (slow). `ref`, `range` and `const` use an index.",
        "`key`: the index that was chosen. Null means none.",
        "`rows`: how many rows MySQL expects to read. Smaller is better.",
      ]),
      warn(
        "Do not index every column. Each index takes space and slows writes. Index what you filter, join and sort by, and check with `explain`.",
      ),
    ],
    {
      code: "create table students (id int primary key, name varchar(30), course varchar(10), marks int);\ninsert into students values (1, 'Asha', 'CS', 91), (2, 'Ravi', 'CS', 78), (3, 'Meena', 'EC', 85);\ncreate index idx_course_marks on students (course, marks);\n\nexplain select name from students where course = 'CS' order by marks desc;",
      prompt: "Explain a search by `marks` alone. Is the index used?",
    },
    [
      [
        "An index is on `(course, marks)`. Which search can it help?",
        ["where marks = 80", "where course = 'CS'", "where name = 'Asha'", "none of them"],
        1,
        "An index helps from its leftmost column on. A search by `course` can use it; one by `marks` alone cannot.",
      ],
      [
        "Why is `where year(placed_on) = 2026` slow on a big table?",
        [
          "year() is a slow function by itself",
          "The function hides the column, so the index cannot be used",
          "Dates cannot be indexed",
          "It returns too many rows",
        ],
        1,
        "The index holds `placed_on`, not `year(placed_on)`. Compare the column to a range instead.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 6: transactions */
  lesson(
    "mysql-6-1",
    "Transactions: all or nothing",
    12,
    [
      p(
        "Moving 300 rupees from Asha to Ravi is two updates. If the server stops between them, the money has left Asha and not reached Ravi. A **transaction** groups statements so that **either all of them happen or none do**.",
      ),
      sql(
        "start transaction;\n\nupdate accounts set balance = balance - 300 where id = 1;\nupdate accounts set balance = balance + 300 where id = 2;\n\ncommit;",
        "One transfer, safely",
      ),
      list([
        "`start transaction` begins. `commit` makes everything permanent. `rollback` undoes everything since the start.",
        "Until you commit, other connections do not see your changes.",
        "Transactions need **InnoDB**, the default engine.",
        "By default each statement outside a transaction is committed on its own (`autocommit`).",
      ]),
      p(
        "The promises a transaction makes are called **ACID**: Atomic (all or nothing), Consistent (the rules still hold), Isolated (others do not see half-done work) and Durable (once committed, it survives a crash).",
      ),
      warn(
        "A `create table` or `alter table` **commits for you** in MySQL, even in the middle of a transaction. You cannot roll back a schema change.",
      ),
    ],
    {
      code: "create table accounts (id int primary key, owner varchar(30), balance int);\ninsert into accounts values (1, 'Asha', 1000), (2, 'Ravi', 200);\n\nstart transaction;\nupdate accounts set balance = balance - 300 where id = 1;\nupdate accounts set balance = balance + 300 where id = 2;\ncommit;\n\nselect * from accounts;",
      prompt: "Change `commit` to `rollback`. Whose balance changes?",
    },
    [
      [
        "What does `rollback` do?",
        [
          "Saves the changes",
          "Undoes everything since the transaction started",
          "Deletes the table",
          "Starts a new transaction",
        ],
        1,
        "A rollback returns the data to how it was at `start transaction`.",
      ],
      [
        "Why group the two updates of a transfer in one transaction?",
        [
          "It makes them run faster",
          "So money is never taken from one account without being added to the other",
          "It locks the whole database",
          "MySQL requires it",
        ],
        1,
        "Atomicity: a failure between the two steps would otherwise leave the books wrong.",
      ],
    ],
  ),
  lesson(
    "mysql-6-2",
    "Savepoints, locks and stored procedures",
    14,
    [
      p(
        "A **savepoint** is a bookmark inside a transaction. You can undo back to it and keep the earlier work.",
      ),
      sql(
        "start transaction;\nupdate accounts set balance = balance - 100 where id = 1;\nsavepoint taken;\nupdate accounts set balance = balance + 1000 where id = 2;  -- a mistake\nrollback to savepoint taken;\nupdate accounts set balance = balance + 100 where id = 2;\ncommit;",
        "Undo one step, keep the rest",
      ),
      p(
        "When two people change the same row at once, the second waits. `select ... for update` takes that lock **on purpose**, so you can read a balance and then change it knowing nobody else did in between.",
      ),
      sql(
        "select balance from accounts where id = 1 for update;",
        "Lock the row until the transaction ends",
      ),
      p(
        "The checks can live in a **stored procedure** in the database. It is a named block of statements you call with `call`. `signal` raises an error of your own:",
      ),
      sql(
        "create procedure transfer(in from_id int, in to_id int, in amount int)\nbegin\n  declare available int;\n  start transaction;\n  select balance into available from accounts where id = from_id for update;\n  if available is null or available < amount then\n    rollback;\n    signal sqlstate '45000' set message_text = 'insufficient funds';\n  end if;\n  update accounts set balance = balance - amount where id = from_id;\n  update accounts set balance = balance + amount where id = to_id;\n  commit;\nend;",
        "A safe transfer, written once",
      ),
      tip(
        "In the `mysql` command-line tool you would wrap this in `delimiter //`. Here your script is sent as a whole, so write the procedure plainly and do not use `delimiter`.",
      ),
    ],
    {
      code: "create table accounts (id int primary key, owner varchar(30), balance int);\ninsert into accounts values (1, 'Asha', 500), (2, 'Ravi', 200);\n\nstart transaction;\nupdate accounts set balance = balance - 100 where id = 1;\nsavepoint taken;\nupdate accounts set balance = balance + 1000 where id = 2;\nrollback to savepoint taken;\nupdate accounts set balance = balance + 100 where id = 2;\ncommit;\n\nselect * from accounts;",
      prompt: "Use a plain `rollback` instead of the savepoint rollback. What is lost?",
    },
    [
      [
        "What does `rollback to savepoint taken` keep?",
        [
          "Nothing",
          "The work done before the savepoint",
          "Only the work after the savepoint",
          "Everything",
        ],
        1,
        "It undoes only what came after the bookmark. Earlier work stays in the transaction.",
      ],
      [
        "Why use `select ... for update` before changing a balance?",
        [
          "It makes the select faster",
          "It locks the row, so nobody else changes it between your read and your write",
          "It copies the row",
          "It is needed for every select",
        ],
        1,
        "Without the lock two transfers could both read the same balance and both spend it.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 7: designing a schema */
  lesson(
    "mysql-7-1",
    "From a picture to tables",
    12,
    [
      p(
        "Good design starts on paper. List the **things** (customers, products, orders) and how they relate. Each thing becomes a table, and each relationship becomes a column or another table.",
      ),
      list([
        "**One to many**: a customer has many orders, an order has one customer. Put a `customer_id` column in `orders` with a foreign key.",
        "**Many to many**: an order has many products, a product is in many orders. Neither table can hold the link, so a third table does.",
        "**One to one**: rare. Often the two tables are really one table.",
      ]),
      sql(
        "create table customers (id int primary key auto_increment, name varchar(80) not null);\ncreate table products  (id int primary key auto_increment, name varchar(80) not null, price decimal(8, 2) not null);\ncreate table orders (\n  id int primary key auto_increment,\n  customer_id int not null,\n  placed_on date not null,\n  foreign key (customer_id) references customers (id)\n);",
        "One to many: orders belong to customers",
      ),
      p("Create the **parent** tables first. A foreign key can only point at a table that exists."),
      tip(
        "Name things the same way everywhere: plural table names (`orders`), singular ids (`customer_id`), lower case with underscores. Boring names are easy to remember.",
      ),
    ],
    {
      code: "create table customers (id int primary key auto_increment, name varchar(80) not null);\ncreate table orders (\n  id int primary key auto_increment,\n  customer_id int not null,\n  placed_on date not null,\n  foreign key (customer_id) references customers (id)\n);\ninsert into customers (name) values ('Anil');\ninsert into orders (customer_id, placed_on) values (1, '2026-01-05');\nselect c.name, o.placed_on from orders o join customers c on c.id = o.customer_id;",
      prompt: "Try adding an order for customer 99. What stops you?",
    },
    [
      [
        "Where does the link of a one-to-many relationship go?",
        [
          "In the 'one' table",
          "In the 'many' table, as a foreign key",
          "In a table of its own",
          "In both tables",
        ],
        1,
        "Each order holds one customer id, so the `customer_id` column sits in `orders`.",
      ],
      [
        "Why create `customers` before `orders`?",
        [
          "Alphabetical order",
          "A foreign key can only point at a table that already exists",
          "MySQL numbers tables in order",
          "It does not matter",
        ],
        1,
        "The foreign key in `orders` needs `customers` to be there already.",
      ],
    ],
  ),
  lesson(
    "mysql-7-2",
    "Many to many and normalisation",
    14,
    [
      p(
        "An order holds many products, and a product is in many orders. A **junction table** holds one row for each pair:",
      ),
      sql(
        "create table order_items (\n  order_id int not null,\n  product_id int not null,\n  qty int not null,\n  primary key (order_id, product_id),\n  foreign key (order_id) references orders (id),\n  foreign key (product_id) references products (id),\n  check (qty > 0)\n);",
        "The primary key is the pair, so a product appears once in an order",
      ),
      p(
        "**Normalisation** means storing each fact once. A flat table that repeats a customer's name and city on every order has problems:",
      ),
      list([
        "Change a customer's city and you must change many rows, and miss one.",
        "A customer with no orders cannot be stored at all.",
        "A typo makes 'Pune' and 'pune' two different cities.",
      ]),
      p("The cure is to split it, and fill the new tables from the old with `insert ... select`:"),
      sql(
        "insert into customers (name, city)\nselect distinct customer_name, customer_city from orders_flat;\n\ninsert into orders_clean (customer_id, item, qty)\nselect c.id, f.item, f.qty\nfrom orders_flat f join customers c on c.name = f.customer_name;",
        "Copy the data across without typing it",
      ),
      warn(
        "Joining on a name is only safe when names are unique. In a real system join on a stable id instead.",
      ),
    ],
    {
      code: "create table orders_flat (id int primary key auto_increment, customer_name varchar(30), customer_city varchar(30), item varchar(30));\ninsert into orders_flat (customer_name, customer_city, item) values ('Asha', 'Pune', 'Pen'), ('Ravi', 'Chennai', 'Ink'), ('Asha', 'Pune', 'Bag');\ncreate table customers (id int primary key auto_increment, name varchar(30), city varchar(30));\ninsert into customers (name, city) select distinct customer_name, customer_city from orders_flat;\n\nselect * from customers;",
      prompt: "How many customers are there? How many flat rows did they come from?",
    },
    [
      [
        "Why does a junction table use both ids as its primary key?",
        [
          "To make it faster",
          "So the same product cannot be listed twice in one order",
          "Because MySQL requires two columns",
          "To save space",
        ],
        1,
        "A pair can appear only once, so each product has one row per order.",
      ],
      [
        "What problem does a flat table that repeats the customer's city cause?",
        [
          "It cannot be queried",
          "Changing a city means changing many rows, and one may be missed",
          "It uses no memory",
          "It cannot have a primary key",
        ],
        1,
        "A fact stored in many places can disagree with itself. Store it once.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 8: backups and safety */
  lesson(
    "mysql-8-1",
    "Views and soft deletes",
    12,
    [
      p(
        "A **view** is a saved query that looks like a table. It stores no data of its own, so it is always up to date. Use it to show only some columns or rows.",
      ),
      sql(
        "create view public_students as\nselect id, name, course\nfrom students;\n\nselect * from public_students;",
        "The office can see names, but not marks or cities",
      ),
      p(
        "Deleting for good cannot be undone, and an accident at 2 a.m. may be days before anyone notices. Many systems use a **soft delete**: mark the row as removed and hide it.",
      ),
      sql(
        "alter table students add column deleted_at datetime null;\n\nupdate students set deleted_at = now() where id = 4;\n\ncreate view active_students as\nselect id, name from students where deleted_at is null;",
        "Nothing is lost; the view shows only live rows",
      ),
      list([
        "A soft delete can be reversed by clearing `deleted_at`.",
        "Every query that should skip removed rows must say so. A view does it once for everyone.",
        "Laws on personal data sometimes require a real delete. Plan a job that removes old rows for good.",
      ]),
      tip(
        "Also give people the least access they need. A report user can be allowed to `select` from a view and nothing else.",
      ),
    ],
    {
      code: "create table students (id int primary key, name varchar(30), marks int);\ninsert into students values (1, 'Asha', 91), (2, 'Ravi', 78);\ncreate view names_only as select id, name from students;\n\nselect * from names_only;",
      prompt: "Update Ravi's name in `students`, then select from the view again.",
    },
    [
      [
        "What does a view store?",
        [
          "A copy of the data",
          "Only a saved query, so it always shows current data",
          "An index",
          "A backup",
        ],
        1,
        "A view is a name for a query. Each time you read it, MySQL runs the query on the live tables.",
      ],
      [
        "What is the benefit of a soft delete?",
        [
          "It frees disk space",
          "The row can be brought back, because nothing was really removed",
          "It makes queries faster",
          "It deletes related rows",
        ],
        1,
        "The data is only hidden, so a mistake can be undone.",
      ],
    ],
  ),
  lesson(
    "mysql-8-2",
    "Triggers and backups",
    14,
    [
      p(
        "A **trigger** runs by itself when a row is inserted, updated or deleted. Inside it, `old` is the row before the change and `new` is the row after. A common use is an **audit log**: a record of who changed what.",
      ),
      sql(
        "create trigger accounts_audit\nafter update on accounts\nfor each row\nbegin\n  if old.balance <> new.balance then\n    insert into audit_log (account_id, old_balance, new_balance)\n    values (old.id, old.balance, new.balance);\n  end if;\nend;",
        "Log every balance change, and only those",
      ),
      list([
        "`before` triggers can change `new` values (for example, trim a name) or stop a change with `signal`.",
        "`after` triggers react once the change is made.",
        "A trigger runs for every row, every time, from every program. That is its strength and also why a slow one hurts.",
      ]),
      p(
        "**Backups** protect against what rules cannot: a bad deploy, a dropped table, a dead disk.",
      ),
      list([
        "`mysqldump --single-transaction mydb > backup.sql` takes a consistent copy of an InnoDB database.",
        "`mysql mydb < backup.sql` restores it.",
        "A backup you have never restored is a hope, not a backup. Test the restore on a spare server.",
        "Keep copies away from the server, and keep several days of them.",
      ]),
      warn(
        "Never put a password on the command line where others can read it in the process list. Use a protected option file.",
      ),
    ],
    {
      code: "create table products (id int primary key auto_increment, name varchar(50));\ncreate trigger products_trim before insert on products\nfor each row set new.name = trim(new.name);\n\ninsert into products (name) values ('   Pen  ');\nselect concat('[', name, ']') as shown from products;",
      prompt: "Insert a name with spaces on both sides. What did the trigger store?",
    },
    [
      [
        "In an `after update` trigger, what is `old.balance`?",
        [
          "The balance after the update",
          "The balance before the update",
          "The largest balance",
          "Always 0",
        ],
        1,
        "`old` is the row as it was and `new` is the row as it became.",
      ],
      [
        "Why test restoring a backup?",
        [
          "To make the backup smaller",
          "A backup that cannot be restored is useless, and you only learn that by trying",
          "Restoring deletes old backups",
          "MySQL requires it",
        ],
        1,
        "Backups fail quietly. Only a restore proves the copy works.",
      ],
    ],
  ),

  /* ------------------------------------------------------------ 9: scaling */
  lesson(
    "mysql-9-1",
    "Window functions",
    14,
    [
      p(
        "`group by` squeezes many rows into one. Sometimes you want to keep every row **and** add something worked out from its neighbours: a rank, a running total, the previous value. That is a **window function**. MySQL 8 has them.",
      ),
      sql(
        "select course, name, marks,\n       rank() over (partition by course order by marks desc) as place\nfrom students\nwhere marks is not null;",
        "Each student's place inside their own course",
      ),
      list([
        "`over (...)` says which rows the function can see.",
        "`partition by course` starts again for each course.",
        "`order by marks desc` says who is first.",
        "`rank()` gives tied rows the same place and skips the next (1, 1, 3). `dense_rank()` does not skip (1, 1, 2). `row_number()` never ties (1, 2, 3).",
      ]),
      sql(
        "select id, amount,\n       sum(amount) over (order by placed_on, id) as running\nfrom orders;",
        "A running total: the window grows row by row",
      ),
      sql(
        "select id, amount,\n       amount - lag(amount) over (partition by customer_id order by placed_on, id) as `change`\nfrom orders;",
        "`lag` reads the previous row's value, null for the first",
      ),
      tip(
        "A window function cannot go in `where`. To filter by a rank, compute it in a `with` query first and filter in the one after it (next lesson).",
      ),
    ],
    {
      code: "create table students (name varchar(30), course varchar(10), marks int);\ninsert into students values ('Asha', 'CS', 91), ('Ravi', 'CS', 78), ('Divya', 'CS', 88), ('Meena', 'EC', 85), ('Arjun', 'EC', 91);\n\nselect course, name, marks,\n       rank() over (partition by course order by marks desc) as place\nfrom students order by course, place;",
      prompt: "Change `rank()` to `row_number()`. Does anything change with these marks?",
    },
    [
      [
        "How does a window function differ from `group by`?",
        [
          "It is slower",
          "It keeps every row and adds a worked-out column",
          "It only works on numbers",
          "It removes duplicates",
        ],
        1,
        "`group by` collapses rows; a window function leaves them in place.",
      ],
      [
        "Two students tie for first. What do they get with `rank()`, and who is third?",
        [
          "Places 1 and 2, the next is 3",
          "Places 1 and 1, the next is 3",
          "Places 1 and 1, the next is 2",
          "Places 1 and 2, the next is 2",
        ],
        1,
        "`rank()` skips places after a tie. `dense_rank()` would give the next student 2.",
      ],
    ],
  ),
  lesson(
    "mysql-9-2",
    "CTEs, pagination and growing up",
    14,
    [
      p(
        "A **common table expression** (CTE) names a query so the one after it can use it like a table. It makes a long query readable, and it is how you filter by a window function:",
      ),
      sql(
        "with ranked as (\n  select course, name, marks,\n         row_number() over (partition by course order by marks desc, name) as n\n  from students\n  where marks is not null\n)\nselect course, name, marks\nfrom ranked\nwhere n <= 2;",
        "The best two students of each course",
      ),
      p("As tables grow, a few habits keep them fast:"),
      list([
        "**Paginate by key, not by offset.** `limit 20 offset 100000` still reads 100,020 rows. `where id > 4021 order by id limit 20` jumps straight there.",
        "**Select only the columns you need**, and never run `select *` in a program that is already in production.",
        "**Look at `explain`** before and after you add an index, and keep the ones that help.",
        "**Keep transactions short.** A long one holds locks and blocks everybody.",
        "**Never build a query by gluing in user text.** Use parameters (`?`) from your program, or you invite SQL injection.",
      ]),
      warn(
        "`select * from users where name = '` + input + `'` lets a visitor type `x' or '1'='1` and read every row. Parameters make the database treat the input as data, never as SQL.",
      ),
      tip(
        "When one server is not enough, the usual order is: better indexes, then a read replica for reports, then caching, and only then splitting data over several servers.",
      ),
    ],
    {
      code: "create table orders (id int primary key auto_increment, amount int);\ninsert into orders (amount) values (10), (20), (30), (40), (50), (60);\n\nwith page as (\n  select id, amount from orders where id > 2 order by id limit 3\n)\nselect * from page;",
      prompt: "Fetch the next page: use the last id you saw in the `where`.",
    },
    [
      [
        "Why can a window function not be used in `where`?",
        [
          "It is not allowed in any query",
          "`where` is worked out before windows are, so you rank in one query and filter in the next",
          "It needs an index",
          "It only works with `limit`",
        ],
        1,
        "The rank does not exist yet when `where` runs. A `with` query computes it first.",
      ],
      [
        "Why is `where id > 4021 order by id limit 20` better than a huge `offset`?",
        [
          "It returns more rows",
          "It jumps to the place using the index instead of reading and discarding all earlier rows",
          "It needs no order by",
          "It is shorter to write",
        ],
        1,
        "An offset still reads the skipped rows. Starting after a known key does not.",
      ],
    ],
  ),
];
