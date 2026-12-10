import type { Block, Check, Difficulty, JsonValue, Task, TaskPrivate } from "@witness/shared";
import { p, rows, sql } from "../helpers.js";

/** The class's students. Pooja's marks are not in yet. */
export const CLASS = `create table students (id int primary key, name varchar(50), city varchar(50), course varchar(10), marks int);
insert into students values
  (1, 'Asha', 'Pune', 'CS', 91), (2, 'Ravi', 'Chennai', 'CS', 78), (3, 'Meena', 'Pune', 'EC', 85),
  (4, 'Karan', 'Delhi', 'EC', 62), (5, 'Divya', 'Chennai', 'CS', 88), (6, 'Imran', 'Delhi', 'ME', 55),
  (7, 'Sneha', 'Pune', 'ME', 73), (8, 'Arjun', 'Chennai', 'EC', 91), (9, 'Pooja', 'Delhi', 'CS', null);`;

const students = (values: string) =>
  `create table students (id int primary key, name varchar(50), city varchar(50), course varchar(10), marks int);\ninsert into students values ${values};`;

/** A small shop: customers and their orders. Dia has not ordered yet. */
const shop = (customers: string, orders: string, foreignKey = true) =>
  `create table customers (id int primary key, name varchar(50), city varchar(50));
create table orders (id int primary key, customer_id int, amount int, placed_on date${foreignKey ? ", foreign key (customer_id) references customers (id)" : ""});
insert into customers values ${customers};
insert into orders values ${orders};`;
export const SHOP = shop(
  "(1, 'Anil', 'Mumbai'), (2, 'Bina', 'Pune'), (3, 'Chetan', 'Mumbai'), (4, 'Dia', 'Kochi')",
  "(1, 1, 500, '2026-01-05'), (2, 1, 1200, '2026-02-10'), (3, 2, 300, '2026-02-11'), (4, 3, 800, '2026-03-01'), (5, 3, 200, '2026-03-15'), (6, 1, 150, '2026-03-20')",
);

const accounts = (a: number, b: number) =>
  `create table accounts (id int primary key, owner varchar(30), balance int);\ninsert into accounts values (1, 'Asha', ${a}), (2, 'Ravi', ${b});`;

/** Gives 1 when the statement raises an error and 0 when it runs. For checking rules. */
export const refuses = (statement: string) =>
  `drop procedure if exists witness_try;
create procedure witness_try() begin declare refused int default 0; declare continue handler for sqlexception set refused = 1; ${statement}; select refused; end;
call witness_try();`;

/** Runs statements that may fail without stopping, then reads what is left. */
const attempt = (statements: string, finish: string) =>
  `drop procedure if exists witness_try;
create procedure witness_try() begin declare continue handler for sqlexception begin end; ${statements} end;
call witness_try();
${finish}`;

const COLUMNS = (table: string) =>
  `select column_name, data_type from information_schema.columns where table_schema = database() and table_name = '${table}' order by ordinal_position;`;
const INDEXES = (table: string) =>
  `select index_name, column_name from information_schema.statistics where table_schema = database() and table_name = '${table}' and index_name <> 'PRIMARY' order by index_name, seq_in_index;`;
const KEYS = (table: string) =>
  `select column_name, referenced_table_name, referenced_column_name from information_schema.key_column_usage where table_schema = database() and table_name = '${table}' and referenced_table_name is not null order by ordinal_position;`;

function ITEMS_SETUP(): string {
  return "create table customers (id int primary key auto_increment, name varchar(80) not null);\ncreate table products (id int primary key auto_increment, name varchar(80) not null, price decimal(8, 2) not null);\ncreate table orders (id int primary key auto_increment, customer_id int not null, placed_on date not null, foreign key (customer_id) references customers (id));\ninsert into customers (name) values ('Anil');\ninsert into products (name, price) values ('Pen', 10), ('Ink', 25);\ninsert into orders (customer_id, placed_on) values (1, '2026-01-05');";
}

const FLAT =
  "create table orders_flat (id int primary key auto_increment, customer_name varchar(50), customer_city varchar(50), item varchar(50), qty int);\ninsert into orders_flat (customer_name, customer_city, item, qty) values ('Asha', 'Pune', 'Pen', 3), ('Ravi', 'Chennai', 'Ink', 1), ('Asha', 'Pune', 'Bag', 1), ('Meena', 'Pune', 'Pen', 2), ('Ravi', 'Chennai', 'Pen', 5);";

const AUDIT = `${accounts(1000, 200)}\ncreate table audit_log (id int primary key auto_increment, account_id int, old_balance int, new_balance int);`;

const PRODUCTS =
  "create table products (id int primary key, name varchar(50), price decimal(8, 2));\ninsert into products values (1, 'Pen', 10), (2, 'Lamp', 800), (3, 'Bag', 450), (4, 'Phone', 9000);";

type Spec = {
  key: string;
  title: string;
  statement: Block[];
  starter: string;
  visible: Check[];
  hidden: Check[];
  solution: string;
  hints: [string, string, string];
  mistakes: string[];
};

/** A check on a query's answer, after an optional setup script. */
const q = (label: string, expected: JsonValue[][], query: string, setup?: string): Check =>
  rows(label, expected, { ...(setup ? { setup } : {}), query, ordered: true });
/** A check on what the student's own script returns, after a setup script. */
const on = (label: string, expected: JsonValue[][], setup: string): Check =>
  rows(label, expected, { setup, ordered: true });

const SPECS: Spec[] = [
  /* ------------------------------------------------------------------ 1: storing data */
  {
    key: "1e",
    title: "Make the students table",
    statement: [
      p(
        "Make a table called `students` with three columns, in this order: `id` (a whole number), `name` (text of up to 50 characters) and `marks` (a whole number).",
      ),
    ],
    starter: "-- Make the students table here.\n",
    visible: [
      q(
        "The table has id, name and marks, with the right types",
        [
          ["id", "int"],
          ["name", "varchar"],
          ["marks", "int"],
        ],
        COLUMNS("students"),
      ),
    ],
    hidden: [
      q(
        "A student can be stored and read back",
        [["Asha", 91]],
        "insert into students (id, name, marks) values (1, 'Asha', 91); select name, marks from students;",
      ),
      q(
        "The name holds up to 50 characters",
        [[50]],
        "select character_maximum_length from information_schema.columns where table_schema = database() and table_name = 'students' and column_name = 'name';",
      ),
    ],
    solution: "create table students (\n  id int,\n  name varchar(50),\n  marks int\n);\n",
    hints: [
      "Start with create table, then the table's name, then the columns in brackets.",
      "Each column is its name and then its type. Text of up to 50 characters is varchar(50).",
      "create table students (id int, name varchar(50), marks int);",
    ],
    mistakes: ["Using text for the name, which has no length limit"],
  },
  {
    key: "1m",
    title: "Books with automatic ids",
    statement: [
      p(
        "Make a table `books` with `id` (a whole number that is the primary key and counts up by itself), `title` (text up to 100 characters, always required) and `year` (a whole number).",
      ),
      p(
        "Then add two books **without giving an id**: Malgudi Days (1943) and The White Tiger (2008).",
      ),
    ],
    starter: "-- Make the books table, then add the two books.\n",
    visible: [
      q(
        "Both books are there, numbered 1 and 2",
        [
          [1, "Malgudi Days", 1943],
          [2, "The White Tiger", 2008],
        ],
        "select id, title, year from books order by id;",
      ),
    ],
    hidden: [
      q(
        "A book needs a title",
        [[1]],
        refuses("insert into books (title, year) values (null, 2000)"),
      ),
      q(
        "The id is the primary key",
        [["id"]],
        "select column_name from information_schema.columns where table_schema = database() and table_name = 'books' and column_key = 'PRI';",
      ),
      q(
        "The next book gets id 3",
        [[3]],
        "insert into books (title, year) values ('Gitanjali', 1910); select max(id) from books;",
      ),
    ],
    solution:
      "create table books (\n  id int primary key auto_increment,\n  title varchar(100) not null,\n  year int\n);\n\ninsert into books (title, year)\nvalues ('Malgudi Days', 1943), ('The White Tiger', 2008);\n",
    hints: [
      "`auto_increment` goes after the type, next to `primary key`.",
      "When you insert, name only the columns you give: `insert into books (title, year) values (...)`. The id fills itself in.",
      "id int primary key auto_increment, title varchar(100) not null, year int",
    ],
    mistakes: ["Giving the ids by hand", "Forgetting not null on the title"],
  },
  {
    key: "1h",
    title: "A products table with rules",
    statement: [
      p("Make a table `products` that protects itself:"),
      sql(
        "id     whole number, primary key, counts up by itself\nsku    text up to 20 characters, required, no two products share one\nname   text up to 80 characters, required\nprice  number with 2 decimals (8 digits in all), required, 0.00 unless told\nstock  whole number, required, 0 unless told, and never below 0",
      ),
    ],
    starter: "-- Make the products table here.\n",
    visible: [
      q(
        "The columns and types are right",
        [
          ["id", "int"],
          ["sku", "varchar"],
          ["name", "varchar"],
          ["price", "decimal"],
          ["stock", "int"],
        ],
        COLUMNS("products"),
      ),
    ],
    hidden: [
      q(
        "Two products cannot share a sku",
        [[1]],
        `insert into products (sku, name) values ('A1', 'Pen'); ${refuses("insert into products (sku, name) values ('A1', 'Ink')")}`,
      ),
      q(
        "Stock cannot be negative",
        [[1]],
        refuses("insert into products (sku, name, stock) values ('B1', 'Bag', -1)"),
      ),
      q(
        "The defaults are 0.00 and 0",
        [[0, 0]],
        "insert into products (sku, name) values ('C1', 'Cap'); select price, stock from products where sku = 'C1';",
      ),
      q(
        "Every column except id is required",
        [["NO"], ["NO"], ["NO"], ["NO"]],
        "select is_nullable from information_schema.columns where table_schema = database() and table_name = 'products' and column_name <> 'id' order by ordinal_position;",
      ),
    ],
    solution:
      "create table products (\n  id int primary key auto_increment,\n  sku varchar(20) not null unique,\n  name varchar(80) not null,\n  price decimal(8, 2) not null default 0.00,\n  stock int not null default 0,\n  check (stock >= 0)\n);\n",
    hints: [
      "Each rule is part of the column: `not null`, `unique`, `default 0`. A rule about the value, such as never below 0, is a `check (...)` line.",
      "decimal(8, 2) means 8 digits in all, 2 of them after the point.",
      "sku varchar(20) not null unique, price decimal(8, 2) not null default 0.00, stock int not null default 0, check (stock >= 0)",
    ],
    mistakes: [
      "Using float for money, which cannot hold 0.10 exactly",
      "Putting the check on price instead of stock",
    ],
  },

  /* ------------------------------------------------------------------ 2: reading data */
  {
    key: "2e",
    title: "The top students",
    statement: [
      p(
        "The `students` table is ready. Write a query that gives the `name` and `marks` of every student with **85 marks or more**, highest marks first. When two students have the same marks, the name that comes first in the alphabet goes first.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Four students scored 85 or more",
        [
          ["Arjun", 91],
          ["Asha", 91],
          ["Divya", 88],
          ["Meena", 85],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "It works for other students too",
        [
          ["Xena", 100],
          ["Zoya", 85],
        ],
        students(
          "(1, 'Zoya', 'Goa', 'CS', 85), (2, 'Yash', 'Goa', 'CS', 84), (3, 'Xena', 'Goa', 'EC', 100), (4, 'Wasim', 'Goa', 'EC', null)",
        ),
      ),
      on("When nobody scored enough there are no rows", [], students("(1, 'Lo', 'Goa', 'CS', 40)")),
    ],
    solution: "select name, marks\nfrom students\nwhere marks >= 85\norder by marks desc, name;\n",
    hints: [
      "Pick the columns after `select`, the table after `from`, and the rule after `where`.",
      "`order by marks desc, name` sorts by marks high to low, then by name for ties.",
      "select name, marks from students where marks >= 85 order by marks desc, name;",
    ],
    mistakes: ["Using > instead of >=, which leaves out Meena", "Sorting by name only"],
  },
  {
    key: "2m",
    title: "Chennai or Pune",
    statement: [
      p(
        "Write a query that gives only the `name` of students who live in **Chennai or Pune** and scored **more than 80**, A to Z.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [on("Four students match", [["Arjun"], ["Asha"], ["Divya"], ["Meena"]], CLASS)],
    hidden: [
      on(
        "Other cities are left out",
        [["Bala"], ["Dev"]],
        students(
          "(1, 'Bala', 'Pune', 'CS', 81), (2, 'Cyrus', 'Pune', 'CS', 80), (3, 'Dev', 'Chennai', 'EC', 95), (4, 'Esha', 'Delhi', 'EC', 99)",
        ),
      ),
      on("Nobody without marks matches", [], students("(1, 'Fay', 'Pune', 'CS', null)")),
    ],
    solution:
      "select name\nfrom students\nwhere city in ('Chennai', 'Pune') and marks > 80\norder by name;\n",
    hints: [
      "`city in ('Chennai', 'Pune')` is a short way to write two `or` tests.",
      "Join the two rules with `and`, so a student must satisfy both.",
      "select name from students where city in ('Chennai', 'Pune') and marks > 80 order by name;",
    ],
    mistakes: ["Writing city = 'Chennai' or 'Pune'", "Mixing and and or without brackets"],
  },
  {
    key: "2h",
    title: "A page of results",
    statement: [
      p(
        "Show `name` and `marks` of students whose name contains the letter **a** (capital or small). Best marks first, students without marks last, ties by name A to Z.",
      ),
      p("Skip the first **2** of those and show the next **3**."),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "The third to fifth of the ranking",
        [
          ["Divya", 88],
          ["Meena", 85],
          ["Ravi", 78],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "Missing marks sort last, and the page can reach them",
        [
          ["Dan", 60],
          ["Ana", 50],
          ["Ali", null],
        ],
        students(
          "(1, 'Ana', 'X', 'CS', 50), (2, 'Bob', 'X', 'CS', null), (3, 'Cara', 'X', 'CS', 70), (4, 'Dan', 'X', 'CS', 60), (5, 'Eva', 'X', 'CS', 90), (6, 'Ali', 'X', 'CS', null)",
        ),
      ),
    ],
    solution:
      "select name, marks\nfrom students\nwhere name like '%a%'\norder by marks is null, marks desc, name\nlimit 3 offset 2;\n",
    hints: [
      "`like '%a%'` matches any name with an a anywhere in it.",
      "In MySQL, `marks is null` is 1 for a missing mark and 0 otherwise, so `order by marks is null` puts missing marks last.",
      "order by marks is null, marks desc, name limit 3 offset 2",
    ],
    mistakes: [
      "Forgetting that missing marks sort first in an ascending sort",
      "Writing limit 2, 3 the wrong way round",
    ],
  },

  /* ------------------------------------------------------------------ 3: changing data */
  {
    key: "3e",
    title: "Add and correct",
    statement: [
      p(
        "The `students` table is ready. Add student **10**, Tara, from Pune, course CS, with 80 marks. Then give Pooja marks of **70**.",
      ),
    ],
    starter: "-- Write your statements here.\n",
    visible: [
      q(
        "Tara is added and Pooja has her marks",
        [
          [9, "Pooja", 70],
          [10, "Tara", 80],
        ],
        "select id, name, marks from students where id in (9, 10) order by id;",
        CLASS,
      ),
    ],
    hidden: [
      q("There are ten students", [[10]], "select count(*) from students;", CLASS),
      q("Nobody else was changed", [[773]], "select sum(marks) from students;", CLASS),
    ],
    solution:
      "insert into students values (10, 'Tara', 'Pune', 'CS', 80);\n\nupdate students set marks = 70 where name = 'Pooja';\n",
    hints: [
      "An `insert into students values (...)` needs a value for every column, in the table's order.",
      "An `update` without a `where` changes every row. Say which student.",
      "update students set marks = 70 where name = 'Pooja';",
    ],
    mistakes: ["Updating without a where, which gives every student 70"],
  },
  {
    key: "3m",
    title: "Raise and remove",
    statement: [
      p(
        "Add **5 marks** to every student who has **less than 60**. Then delete every student who has no marks at all.",
      ),
    ],
    starter: "-- Write your statements here.\n",
    visible: [
      q(
        "Imran has 60 and Pooja is gone",
        [
          [1, "Asha", 91],
          [2, "Ravi", 78],
          [3, "Meena", 85],
          [4, "Karan", 62],
          [5, "Divya", 88],
          [6, "Imran", 60],
          [7, "Sneha", 73],
          [8, "Arjun", 91],
        ],
        "select id, name, marks from students order by id;",
        CLASS,
      ),
    ],
    hidden: [
      q(
        "It works for other marks",
        [
          [1, "Lo", 62],
          [2, "Hi", 99],
        ],
        "select id, name, marks from students order by id;",
        students(
          "(1, 'Lo', 'x', 'CS', 57), (2, 'Hi', 'x', 'CS', 99), (3, 'None', 'x', 'CS', null)",
        ),
      ),
    ],
    solution:
      "update students set marks = marks + 5 where marks < 60;\n\ndelete from students where marks is null;\n",
    hints: [
      "`set marks = marks + 5` reads the old value and writes the new one.",
      "A missing value is not `= null`. Test it with `is null`.",
      "delete from students where marks is null;",
    ],
    mistakes: [
      "Writing where marks = null, which matches nothing",
      "Deleting before checking which rows you mean",
    ],
  },
  {
    key: "3h",
    title: "Add, or add to",
    statement: [
      p(
        "A table `stock` holds `sku` (the primary key) and `qty`. A shipment arrives: **7 PEN** and **4 BAG**. A sku that already exists must get the quantity **added** to what it has. A new sku must be inserted.",
      ),
      p("Do it with **one** `insert ... on duplicate key update` statement."),
    ],
    starter: "-- One statement for the whole shipment.\n",
    visible: [
      q(
        "PEN grows by 7 and BAG is new",
        [
          ["BAG", 4],
          ["INK", 5],
          ["PEN", 17],
        ],
        "select sku, qty from stock order by sku;",
        "create table stock (sku varchar(10) primary key, qty int);\ninsert into stock values ('PEN', 10), ('INK', 5);",
      ),
    ],
    hidden: [
      q(
        "A different stock gives the right totals",
        [
          ["BAG", 5],
          ["INK", 5],
          ["PEN", 7],
        ],
        "select sku, qty from stock order by sku;",
        "create table stock (sku varchar(10) primary key, qty int);\ninsert into stock values ('BAG', 1), ('INK', 5);",
      ),
    ],
    solution:
      "insert into stock (sku, qty)\nvalues ('PEN', 7), ('BAG', 4) as incoming\non duplicate key update qty = stock.qty + incoming.qty;\n",
    hints: [
      "`on duplicate key update` runs instead of the insert when the primary key is already there.",
      "Give the new rows a name with `as incoming` after `values (...)`, so the update can read `incoming.qty`.",
      "on duplicate key update qty = stock.qty + incoming.qty",
    ],
    mistakes: ["Writing qty = incoming.qty, which replaces the old quantity instead of adding"],
  },

  /* ------------------------------------------------------------------ 4: relationships */
  {
    key: "4e",
    title: "Orders with names",
    statement: [
      p(
        "`customers` and `orders` are ready. Write a query that gives the customer's `name` and the order's `amount` for every order, in the order the orders were made (by order id).",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Six orders, each with its customer",
        [
          ["Anil", 500],
          ["Anil", 1200],
          ["Bina", 300],
          ["Chetan", 800],
          ["Chetan", 200],
          ["Anil", 150],
        ],
        SHOP,
      ),
    ],
    hidden: [
      on(
        "It follows the data, not these names",
        [["Yan", 50]],
        shop("(1, 'Zed', 'X'), (2, 'Yan', 'Y')", "(1, 2, 50, '2026-05-01')"),
      ),
    ],
    solution:
      "select c.name, o.amount\nfrom orders o\njoin customers c on c.id = o.customer_id\norder by o.id;\n",
    hints: [
      "A join glues rows from two tables when a condition holds: `join customers c on c.id = o.customer_id`.",
      "Give each table a short name (an alias), such as `orders o`, so you can say `o.amount`.",
      "select c.name, o.amount from orders o join customers c on c.id = o.customer_id order by o.id;",
    ],
    mistakes: ["Joining without an on condition, which pairs every customer with every order"],
  },
  {
    key: "4m",
    title: "Everyone, even with no orders",
    statement: [
      p(
        "Write a query that gives every customer's `name` and the number of orders they have made. A customer with no orders must still appear, with 0. A to Z by name.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Dia appears with 0",
        [
          ["Anil", 3],
          ["Bina", 1],
          ["Chetan", 2],
          ["Dia", 0],
        ],
        SHOP,
      ),
    ],
    hidden: [
      on(
        "A shop with no orders",
        [
          ["Yan", 0],
          ["Zed", 0],
        ],
        shop("(1, 'Zed', 'X'), (2, 'Yan', 'Y')", "(1, null, 1, '2026-05-01')"),
      ),
    ],
    solution:
      "select c.name, count(o.id) as orders\nfrom customers c\nleft join orders o on o.customer_id = c.id\ngroup by c.id, c.name\norder by c.name;\n",
    hints: [
      "A `left join` keeps every row of the left table, with nulls where nothing matches.",
      "`count(o.id)` counts only real orders. `count(*)` would count the empty row too.",
      "from customers c left join orders o on o.customer_id = c.id group by c.id, c.name",
    ],
    mistakes: [
      "Using an inner join, which drops Dia",
      "Using count(*), which counts Dia's empty row as 1",
    ],
  },
  {
    key: "4h",
    title: "Reviews that belong to books",
    statement: [
      p(
        "The `books` table is ready. Make a table `reviews` with `id` (primary key, counts up by itself), `book_id` (a whole number, required) and `stars` (a whole number, required).",
      ),
      p(
        "`book_id` must be a **foreign key** to `books.id`: a review for a book that does not exist is refused, and deleting a book deletes its reviews.",
      ),
    ],
    starter: "-- Make the reviews table here.\n",
    visible: [
      q(
        "book_id points at books.id",
        [["book_id", "books", "id"]],
        KEYS("reviews"),
        "create table books (id int primary key auto_increment, title varchar(100) not null);\ninsert into books (title) values ('Gitanjali'), ('Malgudi Days');",
      ),
    ],
    hidden: [
      q(
        "A review for a missing book is refused",
        [[1]],
        refuses("insert into reviews (book_id, stars) values (99, 5)"),
        "create table books (id int primary key auto_increment, title varchar(100) not null);\ninsert into books (title) values ('Gitanjali'), ('Malgudi Days');",
      ),
      q(
        "A review for a real book is allowed",
        [[0]],
        refuses("insert into reviews (book_id, stars) values (1, 5)"),
        "create table books (id int primary key auto_increment, title varchar(100) not null);\ninsert into books (title) values ('Gitanjali'), ('Malgudi Days');",
      ),
      q(
        "Deleting a book deletes its reviews",
        [[1]],
        "insert into reviews (book_id, stars) values (1, 5), (1, 4), (2, 3); delete from books where id = 1; select count(*) from reviews;",
        "create table books (id int primary key auto_increment, title varchar(100) not null);\ninsert into books (title) values ('Gitanjali'), ('Malgudi Days');",
      ),
    ],
    solution:
      "create table reviews (\n  id int primary key auto_increment,\n  book_id int not null,\n  stars int not null,\n  foreign key (book_id) references books (id) on delete cascade\n);\n",
    hints: [
      "A foreign key line is `foreign key (column) references other_table (column)`.",
      "`on delete cascade` at the end says what happens to the reviews when their book goes.",
      "foreign key (book_id) references books (id) on delete cascade",
    ],
    mistakes: ["Forgetting on delete cascade, so a book with reviews cannot be deleted"],
  },

  /* ------------------------------------------------------------------ 5: indexes */
  {
    key: "5e",
    title: "Index the city",
    statement: [
      p(
        "Searches by city on `students` are slow. Create an index named `idx_students_city` on the `city` column.",
      ),
    ],
    starter: "-- Create the index here.\n",
    visible: [
      q("The index exists on city", [["idx_students_city", "city"]], INDEXES("students"), CLASS),
    ],
    hidden: [
      q(
        "It is an ordinary index, not a unique one",
        [[1]],
        "select non_unique from information_schema.statistics where table_schema = database() and table_name = 'students' and index_name = 'idx_students_city';",
        CLASS,
      ),
      q("The data is untouched", [[9]], "select count(*) from students;", CLASS),
    ],
    solution: "create index idx_students_city on students (city);\n",
    hints: [
      "`create index` takes a name, then `on`, then the table and the column in brackets.",
      "An index changes how fast reads are, never what they return.",
      "create index idx_students_city on students (city);",
    ],
    mistakes: ["Creating a unique index, which would refuse two students from the same city"],
  },
  {
    key: "5m",
    title: "No two the same email",
    statement: [
      p(
        "The `users` table has `id`, `email` and `name`. Two people must never share an email. Add a **unique index** named `uq_users_email` on `email`.",
      ),
    ],
    starter: "-- Add the unique index here.\n",
    visible: [
      q(
        "The unique index is on email",
        [["uq_users_email", "email"]],
        INDEXES("users"),
        "create table users (id int primary key auto_increment, email varchar(100), name varchar(50));\ninsert into users (email, name) values ('asha@x.in', 'Asha'), ('ravi@x.in', 'Ravi');",
      ),
    ],
    hidden: [
      q(
        "A repeated email is refused",
        [[1]],
        refuses("insert into users (email, name) values ('asha@x.in', 'Another Asha')"),
        "create table users (id int primary key auto_increment, email varchar(100), name varchar(50));\ninsert into users (email, name) values ('asha@x.in', 'Asha'), ('ravi@x.in', 'Ravi');",
      ),
      q(
        "A new email is allowed",
        [[0]],
        refuses("insert into users (email, name) values ('meena@x.in', 'Meena')"),
        "create table users (id int primary key auto_increment, email varchar(100), name varchar(50));\ninsert into users (email, name) values ('asha@x.in', 'Asha'), ('ravi@x.in', 'Ravi');",
      ),
      q(
        "The index is unique",
        [[0]],
        "select non_unique from information_schema.statistics where table_schema = database() and table_name = 'users' and index_name = 'uq_users_email';",
        "create table users (id int primary key auto_increment, email varchar(100), name varchar(50));\ninsert into users (email, name) values ('asha@x.in', 'Asha');",
      ),
    ],
    solution: "alter table users add unique index uq_users_email (email);\n",
    hints: [
      "You can add an index to a table that exists with `alter table ... add`.",
      "`unique index` refuses a second row with the same value.",
      "alter table users add unique index uq_users_email (email);",
    ],
    mistakes: ["Making an ordinary index, which does not stop duplicates"],
  },
  {
    key: "5h",
    title: "One index for a search and a sort",
    statement: [
      p(
        "A page shows the students of one course, best marks first: `where course = ? order by marks desc`. One index can serve both the filter and the sort.",
      ),
      p(
        "Create an index named `idx_course_marks` on **`course` then `marks`**, in that order, and no other index.",
      ),
    ],
    starter: "-- Create the index here.\n",
    visible: [
      q(
        "The index covers course, then marks",
        [
          ["idx_course_marks", "course"],
          ["idx_course_marks", "marks"],
        ],
        INDEXES("students"),
        CLASS,
      ),
    ],
    hidden: [
      q(
        "There is only one extra index",
        [[1]],
        "select count(distinct index_name) from information_schema.statistics where table_schema = database() and table_name = 'students' and index_name <> 'PRIMARY';",
        CLASS,
      ),
      q(
        "course comes first",
        [
          ["course", 1],
          ["marks", 2],
        ],
        "select column_name, seq_in_index from information_schema.statistics where table_schema = database() and table_name = 'students' and index_name = 'idx_course_marks' order by seq_in_index;",
        CLASS,
      ),
    ],
    solution: "create index idx_course_marks on students (course, marks);\n",
    hints: [
      "An index can list several columns: `(course, marks)`.",
      "The order matters. The column you filter by with `=` goes first, then the one you sort by.",
      "create index idx_course_marks on students (course, marks);",
    ],
    mistakes: ["Putting marks first, which cannot serve a filter on course"],
  },

  /* ------------------------------------------------------------------ 6: transactions */
  {
    key: "6e",
    title: "Move money in one go",
    statement: [
      p(
        "`accounts` holds Asha (id 1) and Ravi (id 2). Move **300** from Asha to Ravi as **one transaction**: both updates happen, or neither does. End by committing.",
      ),
    ],
    starter: "-- Write the transaction here.\n",
    visible: [
      q(
        "Asha has 700 and Ravi 500",
        [
          [1, 700],
          [2, 500],
        ],
        "select id, balance from accounts order by id;",
        accounts(1000, 200),
      ),
    ],
    hidden: [
      q(
        "Other balances",
        [
          [1, 100],
          [2, 300],
        ],
        "select id, balance from accounts order by id;",
        accounts(400, 0),
      ),
    ],
    solution:
      "start transaction;\n\nupdate accounts set balance = balance - 300 where id = 1;\nupdate accounts set balance = balance + 300 where id = 2;\n\ncommit;\n",
    hints: [
      "`start transaction;` begins, and `commit;` makes the changes permanent.",
      "Take the money from one account and add the same amount to the other, in between.",
      "start transaction; update ... balance - 300 where id = 1; update ... balance + 300 where id = 2; commit;",
    ],
    mistakes: ["Forgetting commit, so the changes are lost when the connection closes"],
  },
  {
    key: "6m",
    title: "Undo half a step",
    statement: [
      p("Pay **100** from Asha (id 1) to Ravi (id 2) inside one transaction, with a safety net:"),
      p(
        "Start the transaction. Take 100 from Asha. Set a **savepoint** named `taken`. By mistake add **1000** to Ravi. Roll back **to the savepoint**. Add the correct 100 to Ravi. Commit.",
      ),
    ],
    starter: "-- Write the transaction here.\n",
    visible: [
      q(
        "Asha has 400 and Ravi 300",
        [
          [1, 400],
          [2, 300],
        ],
        "select id, balance from accounts order by id;",
        accounts(500, 200),
      ),
    ],
    hidden: [
      q(
        "Other balances",
        [
          [1, 800],
          [2, 100],
        ],
        "select id, balance from accounts order by id;",
        accounts(900, 0),
      ),
    ],
    solution:
      "start transaction;\n\nupdate accounts set balance = balance - 100 where id = 1;\nsavepoint taken;\n\nupdate accounts set balance = balance + 1000 where id = 2;\nrollback to savepoint taken;\n\nupdate accounts set balance = balance + 100 where id = 2;\n\ncommit;\n",
    hints: [
      "`savepoint taken;` marks a point you can come back to.",
      "`rollback to savepoint taken;` undoes everything after that point, but keeps what came before.",
      "Rollback to the savepoint, then do the correct update, then commit.",
    ],
    mistakes: ["Using a plain rollback, which undoes the whole payment"],
  },
  {
    key: "6h",
    title: "A safe transfer",
    statement: [
      p(
        "Write a stored procedure `transfer(from_id, to_id, amount)`, all whole numbers. It moves `amount` from one account to the other **in a transaction**.",
      ),
      p(
        "If the sending account has less than `amount`, or does not exist, it must change nothing and fail with `signal sqlstate '45000'` and the message `insufficient funds`. Do not write `DELIMITER` lines: your script is sent to the server whole.",
      ),
    ],
    starter: "-- Write the procedure here.\n",
    visible: [
      q(
        "transfer(1, 2, 300) moves the money",
        [
          [1, 700],
          [2, 500],
        ],
        "call transfer(1, 2, 300); select id, balance from accounts order by id;",
        accounts(1000, 200),
      ),
    ],
    hidden: [
      q(
        "A transfer that is too big is refused",
        [[1]],
        refuses("call transfer(2, 1, 5000)"),
        accounts(1000, 200),
      ),
      q(
        "A refused transfer changes nothing",
        [
          [1, 700],
          [2, 500],
        ],
        attempt(
          "call transfer(1, 2, 300); call transfer(2, 1, 5000);",
          "select id, balance from accounts order by id;",
        ),
        accounts(1000, 200),
      ),
      q(
        "An unknown account is refused",
        [[1]],
        refuses("call transfer(9, 1, 10)"),
        accounts(1000, 200),
      ),
      q(
        "A balance can be sent exactly",
        [
          [1, 1200],
          [2, 0],
        ],
        "call transfer(2, 1, 200); select id, balance from accounts order by id;",
        accounts(1000, 200),
      ),
    ],
    solution:
      "create procedure transfer(in from_id int, in to_id int, in amount int)\nbegin\n  declare available int;\n\n  start transaction;\n  select balance into available from accounts where id = from_id for update;\n\n  if available is null or available < amount then\n    rollback;\n    signal sqlstate '45000' set message_text = 'insufficient funds';\n  end if;\n\n  update accounts set balance = balance - amount where id = from_id;\n  update accounts set balance = balance + amount where id = to_id;\n  commit;\nend;\n",
    hints: [
      "Read the sender's balance with `select balance into available ... for update`. `for update` locks the row until the transaction ends.",
      "`signal sqlstate '45000' set message_text = '...'` raises an error of your own. Roll back first.",
      "if available is null or available < amount then rollback; signal sqlstate '45000' set message_text = 'insufficient funds'; end if;",
    ],
    mistakes: [
      "Checking the balance with a plain select that does not lock the row",
      "Signalling the error before rolling back",
    ],
  },

  /* ------------------------------------------------------------------ 7: designing a schema */
  {
    key: "7e",
    title: "Three tables for a shop",
    statement: [
      p("Design the first tables of an online shop. Make exactly these three, with these columns:"),
      sql(
        "customers  id (int, primary key, auto), name (varchar 80, required)\nproducts   id (int, primary key, auto), name (varchar 80, required), price (decimal 8,2, required)\norders     id (int, primary key, auto), customer_id (int, required, foreign key to customers), placed_on (date, required)",
      ),
    ],
    starter: "-- Make the three tables here.\n",
    visible: [
      q(
        "The three tables exist",
        [["customers"], ["orders"], ["products"]],
        "select table_name from information_schema.tables where table_schema = database() and table_type = 'BASE TABLE' order by table_name;",
      ),
    ],
    hidden: [
      q("orders points at customers", [["customer_id", "customers", "id"]], KEYS("orders")),
      q(
        "An order for a missing customer is refused",
        [[1]],
        refuses("insert into orders (customer_id, placed_on) values (99, '2026-01-01')"),
      ),
      q(
        "price is a decimal",
        [["decimal"]],
        "select data_type from information_schema.columns where table_schema = database() and table_name = 'products' and column_name = 'price';",
      ),
    ],
    solution:
      "create table customers (\n  id int primary key auto_increment,\n  name varchar(80) not null\n);\n\ncreate table products (\n  id int primary key auto_increment,\n  name varchar(80) not null,\n  price decimal(8, 2) not null\n);\n\ncreate table orders (\n  id int primary key auto_increment,\n  customer_id int not null,\n  placed_on date not null,\n  foreign key (customer_id) references customers (id)\n);\n",
    hints: [
      "Create `customers` first: `orders` can only point at a table that already exists.",
      "A foreign key is a line in the table: `foreign key (customer_id) references customers (id)`.",
      "Three create table statements, customers, products, then orders.",
    ],
    mistakes: ["Creating orders before customers, so the foreign key has nothing to point at"],
  },
  {
    key: "7m",
    title: "What is in each order",
    statement: [
      p(
        "An order holds many products, and a product is in many orders. That needs a table between them. The shop's `customers`, `products` and `orders` are ready. Make `order_items` with:",
      ),
      sql(
        "order_id    int, required, foreign key to orders\nproduct_id  int, required, foreign key to products\nqty         int, required, must be above 0\nprimary key made of order_id and product_id together",
      ),
    ],
    starter: "-- Make the order_items table here.\n",
    visible: [
      q(
        "The primary key is order_id then product_id",
        [
          ["order_id", 1],
          ["product_id", 2],
        ],
        "select column_name, seq_in_index from information_schema.statistics where table_schema = database() and table_name = 'order_items' and index_name = 'PRIMARY' order by seq_in_index;",
        ITEMS_SETUP(),
      ),
    ],
    hidden: [
      q(
        "Both foreign keys exist",
        [[2]],
        "select count(*) from information_schema.key_column_usage where table_schema = database() and table_name = 'order_items' and referenced_table_name is not null;",
        ITEMS_SETUP(),
      ),
      q(
        "The same product twice in one order is refused",
        [[1]],
        `insert into order_items values (1, 1, 2); ${refuses("insert into order_items values (1, 1, 3)")}`,
        ITEMS_SETUP(),
      ),
      q(
        "A quantity of 0 is refused",
        [[1]],
        refuses("insert into order_items values (1, 2, 0)"),
        ITEMS_SETUP(),
      ),
      q(
        "A product in a different order is fine",
        [[0]],
        refuses("insert into order_items values (1, 2, 4)"),
        ITEMS_SETUP(),
      ),
    ],
    solution:
      "create table order_items (\n  order_id int not null,\n  product_id int not null,\n  qty int not null,\n  primary key (order_id, product_id),\n  foreign key (order_id) references orders (id),\n  foreign key (product_id) references products (id),\n  check (qty > 0)\n);\n",
    hints: [
      "A primary key can use two columns: `primary key (order_id, product_id)`.",
      "Add a foreign key line for each of the two links, and a `check (qty > 0)`.",
      "Three kinds of line after the columns: one primary key, two foreign keys, one check.",
    ],
    mistakes: [
      "Giving the table its own id and no combined key, which allows the same product twice in one order",
    ],
  },
  {
    key: "7h",
    title: "Tidy up a flat table",
    statement: [
      p(
        "`orders_flat` holds everything in one table, with each customer repeated on every row: `id`, `customer_name`, `customer_city`, `item`, `qty`. Split it in two:",
      ),
      sql(
        "customers      id (int, primary key, auto), name, city: one row for each different customer, in name order\norders_clean   id (int, primary key, auto), customer_id (foreign key to customers), item, qty: one row for each flat row, in the flat table's id order",
      ),
      p("Fill both from `orders_flat` with `insert ... select`. Do not type the data."),
    ],
    starter: "-- Make the two tables and fill them from orders_flat.\n",
    visible: [
      q(
        "One customer row for each person",
        [
          ["Asha", "Pune"],
          ["Meena", "Pune"],
          ["Ravi", "Chennai"],
        ],
        "select name, city from customers order by id;",
        FLAT,
      ),
    ],
    hidden: [
      q(
        "Every flat row is an order of the right customer",
        [
          ["Asha", "Pen", 3],
          ["Ravi", "Ink", 1],
          ["Asha", "Bag", 1],
          ["Meena", "Pen", 2],
          ["Ravi", "Pen", 5],
        ],
        "select c.name, o.item, o.qty from orders_clean o join customers c on c.id = o.customer_id order by o.id;",
        FLAT,
      ),
      q(
        "orders_clean points at customers",
        [["customer_id", "customers", "id"]],
        KEYS("orders_clean"),
        FLAT,
      ),
      q("Three customers, not five", [[3]], "select count(*) from customers;", FLAT),
    ],
    solution:
      "create table customers (\n  id int primary key auto_increment,\n  name varchar(50) not null,\n  city varchar(50) not null\n);\n\ninsert into customers (name, city)\nselect distinct customer_name, customer_city\nfrom orders_flat\norder by customer_name;\n\ncreate table orders_clean (\n  id int primary key auto_increment,\n  customer_id int not null,\n  item varchar(50) not null,\n  qty int not null,\n  foreign key (customer_id) references customers (id)\n);\n\ninsert into orders_clean (customer_id, item, qty)\nselect c.id, f.item, f.qty\nfrom orders_flat f\njoin customers c on c.name = f.customer_name\norder by f.id;\n",
    hints: [
      "`select distinct customer_name, customer_city` gives one row for each different customer.",
      "`insert into t (a, b) select ...` fills a table from a query.",
      "For the orders, join orders_flat to customers on the name, to find each customer's new id.",
    ],
    mistakes: [
      "Inserting every flat row into customers, which repeats each person",
      "Forgetting the join, so the orders have no customer id",
    ],
  },

  /* ------------------------------------------------------------------ 8: backups and safety */
  {
    key: "8e",
    title: "A safe view",
    statement: [
      p(
        "The office should see who the students are, but not their city or marks. Create a view named `public_students` with only `id`, `name` and `course`.",
      ),
    ],
    starter: "-- Create the view here.\n",
    visible: [
      q(
        "The view shows nine students",
        [
          [1, "Asha", "CS"],
          [2, "Ravi", "CS"],
          [3, "Meena", "EC"],
          [4, "Karan", "EC"],
          [5, "Divya", "CS"],
          [6, "Imran", "ME"],
          [7, "Sneha", "ME"],
          [8, "Arjun", "EC"],
          [9, "Pooja", "CS"],
        ],
        "select * from public_students order by id;",
        CLASS,
      ),
    ],
    hidden: [
      q(
        "Only three columns",
        [["id"], ["name"], ["course"]],
        "select column_name from information_schema.columns where table_schema = database() and table_name = 'public_students' order by ordinal_position;",
        CLASS,
      ),
      q(
        "The view follows the table",
        [["EC"]],
        "update students set course = 'EC' where id = 1; select course from public_students where id = 1;",
        CLASS,
      ),
    ],
    solution: "create view public_students as\nselect id, name, course\nfrom students;\n",
    hints: [
      "A view is a saved query: `create view name as select ...`.",
      "List only the columns that may be seen.",
      "create view public_students as select id, name, course from students;",
    ],
    mistakes: ["Using select *, which shows every column, marks included"],
  },
  {
    key: "8m",
    title: "Delete without deleting",
    statement: [
      p("Deleting a student for good cannot be undone. Instead, do a **soft delete**:"),
      sql(
        "1. Add a column deleted_at (datetime, may be empty) to students.\n2. Mark Karan and Imran as removed by setting deleted_at to '2026-12-01 10:00:00'.\n3. Create a view active_students with id and name of the students that are not removed.",
      ),
    ],
    starter: "-- Write your statements here.\n",
    visible: [
      q(
        "The view hides Karan and Imran",
        [
          [1, "Asha"],
          [2, "Ravi"],
          [3, "Meena"],
          [5, "Divya"],
          [7, "Sneha"],
          [8, "Arjun"],
          [9, "Pooja"],
        ],
        "select * from active_students order by id;",
        CLASS,
      ),
    ],
    hidden: [
      q("No row was deleted", [[9]], "select count(*) from students;", CLASS),
      q(
        "The removed students are marked",
        [["Imran"], ["Karan"]],
        "select name from students where deleted_at is not null order by name;",
        CLASS,
      ),
      q(
        "deleted_at is a datetime",
        [["datetime"]],
        "select data_type from information_schema.columns where table_schema = database() and table_name = 'students' and column_name = 'deleted_at';",
        CLASS,
      ),
    ],
    solution:
      "alter table students add column deleted_at datetime null;\n\nupdate students\nset deleted_at = '2026-12-01 10:00:00'\nwhere name in ('Karan', 'Imran');\n\ncreate view active_students as\nselect id, name\nfrom students\nwhere deleted_at is null;\n",
    hints: [
      "`alter table students add column deleted_at datetime null;` adds the column.",
      "Mark the two students with an `update ... where name in (...)`.",
      "The view's where is `deleted_at is null`.",
    ],
    mistakes: ["Using delete, which removes the row for good"],
  },
  {
    key: "8h",
    title: "Keep a record of changes",
    statement: [
      p(
        "`accounts` and an empty `audit_log` (`id`, `account_id`, `old_balance`, `new_balance`) are ready. Create a **trigger** named `accounts_audit` that runs after every update on `accounts`.",
      ),
      p(
        "When, and only when, the **balance** changed, it adds a row to `audit_log` with the account id, the old balance and the new one. Changing only the owner's name must leave no trace. Do not write `DELIMITER` lines.",
      ),
    ],
    starter: "-- Write the trigger here.\n",
    visible: [
      q(
        "A balance change is logged, a name change is not",
        [[1, 1000, 900]],
        "update accounts set balance = balance - 100 where id = 1; update accounts set owner = 'Asha K' where id = 1; select account_id, old_balance, new_balance from audit_log order by id;",
        AUDIT,
      ),
    ],
    hidden: [
      q(
        "Every changed row is logged",
        [
          [1, 1000, 1050],
          [2, 200, 250],
        ],
        "update accounts set balance = balance + 50; select account_id, old_balance, new_balance from audit_log order by id;",
        AUDIT,
      ),
      q(
        "An update that changes nothing is not logged",
        [[0]],
        "update accounts set balance = balance where id = 1; select count(*) from audit_log;",
        AUDIT,
      ),
    ],
    solution:
      "create trigger accounts_audit\nafter update on accounts\nfor each row\nbegin\n  if old.balance <> new.balance then\n    insert into audit_log (account_id, old_balance, new_balance)\n    values (old.id, old.balance, new.balance);\n  end if;\nend;\n",
    hints: [
      "Inside a trigger, `old.balance` is the value before the update and `new.balance` the value after.",
      "Wrap the insert in `if old.balance <> new.balance then ... end if;`.",
      "create trigger accounts_audit after update on accounts for each row begin ... end;",
    ],
    mistakes: ["Logging every update, including name changes"],
  },

  /* ------------------------------------------------------------------ 9: scaling */
  {
    key: "9e",
    title: "Place within the course",
    statement: [
      p(
        "Write a query with `course`, `name`, `marks` and `place`, where `place` is the student's **rank within their own course** (1 is the best). Equal marks share a place. Leave out students without marks. Order by course, then place, then name.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Ranks inside each course",
        [
          ["CS", "Asha", 91, 1],
          ["CS", "Divya", 88, 2],
          ["CS", "Ravi", 78, 3],
          ["EC", "Arjun", 91, 1],
          ["EC", "Meena", 85, 2],
          ["EC", "Karan", 62, 3],
          ["ME", "Sneha", 73, 1],
          ["ME", "Imran", 55, 2],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "Ties share a place, and the next place is skipped",
        [
          ["CS", "A", 90, 1],
          ["CS", "B", 90, 1],
          ["CS", "C", 80, 3],
        ],
        students("(1, 'A', 'X', 'CS', 90), (2, 'B', 'X', 'CS', 90), (3, 'C', 'X', 'CS', 80)"),
      ),
    ],
    solution:
      "select course, name, marks,\n       rank() over (partition by course order by marks desc) as place\nfrom students\nwhere marks is not null\norder by course, place, name;\n",
    hints: [
      "A window function works over groups of rows without squeezing them into one: `rank() over (...)`.",
      "`partition by course` restarts the ranking for each course. `order by marks desc` says who is first.",
      "rank() over (partition by course order by marks desc) as place",
    ],
    mistakes: [
      "Using group by, which collapses each course to one row",
      "Using row_number, which gives tied students different places",
    ],
  },
  {
    key: "9m",
    title: "The top two of each course",
    statement: [
      p(
        "Give `course`, `name` and `marks` of the **two best** students of every course (leave out students without marks). If marks tie, the name that is first in the alphabet is ahead. Order by course, then marks high to low, then name.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Two from each course",
        [
          ["CS", "Asha", 91],
          ["CS", "Divya", 88],
          ["EC", "Arjun", 91],
          ["EC", "Meena", 85],
          ["ME", "Sneha", 73],
          ["ME", "Imran", 55],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "A course with fewer than two students, and a tie",
        [
          ["CS", "A", 90],
          ["CS", "B", 90],
          ["EC", "D", 10],
        ],
        students(
          "(1, 'A', 'X', 'CS', 90), (2, 'B', 'X', 'CS', 90), (3, 'C', 'X', 'CS', 80), (4, 'D', 'X', 'EC', 10)",
        ),
      ),
    ],
    solution:
      "with ranked as (\n  select course, name, marks,\n         row_number() over (partition by course order by marks desc, name) as n\n  from students\n  where marks is not null\n)\nselect course, name, marks\nfrom ranked\nwhere n <= 2\norder by course, marks desc, name;\n",
    hints: [
      "A `with` block names a query so the next query can use it like a table.",
      "`row_number()` numbers the rows 1, 2, 3 inside each course with no ties.",
      "Number them in the `with` block, then keep the ones where the number is at most 2.",
    ],
    mistakes: ["Putting the where n <= 2 in the same query as row_number, which is not allowed"],
  },
  {
    key: "9h",
    title: "A running total",
    statement: [
      p(
        "Give each order's `id`, `amount` and `running`: the total of all orders up to and including this one, counting by date (`placed_on`), then by id. List them in that same order.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "The total grows with each order",
        [
          [1, 500, 500],
          [2, 1200, 1700],
          [3, 300, 2000],
          [4, 800, 2800],
          [5, 200, 3000],
          [6, 150, 3150],
        ],
        SHOP,
      ),
    ],
    hidden: [
      on(
        "It follows the date, not the id",
        [
          [2, 50, 50],
          [1, 100, 150],
        ],
        shop("(1, 'Zed', 'X')", "(1, 1, 100, '2026-01-02'), (2, 1, 50, '2026-01-01')"),
      ),
    ],
    solution:
      "select id, amount,\n       sum(amount) over (order by placed_on, id) as running\nfrom orders\norder by placed_on, id;\n",
    hints: [
      "`sum(amount) over (...)` adds up a window of rows instead of collapsing them.",
      "With an `order by` inside `over`, the window grows row by row: that is a running total.",
      "sum(amount) over (order by placed_on, id) as running",
    ],
    mistakes: ["Ordering the window by id only, which ignores the dates"],
  },

  /* ------------------------------------------------------------------ test questions */
  {
    key: "ft1",
    title: "A cars table",
    statement: [
      p(
        "Make a table `cars` with `id` (a whole number, the primary key), `make` (text up to 30 characters, required) and `year` (a whole number), in that order.",
      ),
    ],
    starter: "-- Make the table here.\n",
    visible: [
      q(
        "The columns are right",
        [
          ["id", "int"],
          ["make", "varchar"],
          ["year", "int"],
        ],
        COLUMNS("cars"),
      ),
    ],
    hidden: [
      q(
        "id is the primary key",
        [["id"]],
        "select column_name from information_schema.columns where table_schema = database() and table_name = 'cars' and column_key = 'PRI';",
      ),
      q(
        "A car needs a make",
        [[1]],
        refuses("insert into cars (id, make, year) values (1, null, 2020)"),
      ),
    ],
    solution:
      "create table cars (\n  id int primary key,\n  make varchar(30) not null,\n  year int\n);\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "ft2",
    title: "Marks in a band",
    statement: [
      p("Give the `name` of students with marks from **60 to 80**, both included, A to Z."),
    ],
    starter: "-- Write your query here.\n",
    visible: [on("Three students", [["Karan"], ["Ravi"], ["Sneha"]], CLASS)],
    hidden: [
      on(
        "The ends are included",
        [["A"], ["B"]],
        students(
          "(1, 'A', 'x', 'CS', 60), (2, 'B', 'x', 'CS', 80), (3, 'C', 'x', 'CS', 81), (4, 'D', 'x', 'CS', 59)",
        ),
      ),
    ],
    solution: "select name from students where marks between 60 and 80 order by name;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "ft3",
    title: "Move one, remove one",
    statement: [p("Change Imran's city to **Pune**, and delete Karan.")],
    starter: "-- Write your statements here.\n",
    visible: [
      q(
        "Imran is in Pune and Karan is gone",
        [[6, "Pune"]],
        "select id, city from students where id in (4, 6) order by id;",
        CLASS,
      ),
    ],
    hidden: [q("Only one student was removed", [[8]], "select count(*) from students;", CLASS)],
    solution:
      "update students set city = 'Pune' where name = 'Imran';\n\ndelete from students where name = 'Karan';\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "ft4",
    title: "Students in each course",
    statement: [p("Give each `course` and how many students it has, ordered by course.")],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Three courses",
        [
          ["CS", 4],
          ["EC", 3],
          ["ME", 2],
        ],
        CLASS,
      ),
    ],
    hidden: [on("One course", [["CS", 1]], students("(1, 'A', 'x', 'CS', 10)"))],
    solution: "select course, count(*) from students group by course order by course;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "ft5",
    title: "Stock a shelf",
    statement: [
      p(
        "The empty table `stock` (`sku`, `qty`) is ready. Add **PEN** with 10, **INK** with 5 and **BAG** with 0, in one statement.",
      ),
    ],
    starter: "-- Write your statement here.\n",
    visible: [
      q(
        "Three rows",
        [
          ["BAG", 0],
          ["INK", 5],
          ["PEN", 10],
        ],
        "select sku, qty from stock order by sku;",
        "create table stock (sku varchar(10) primary key, qty int);",
      ),
    ],
    hidden: [
      q(
        "Exactly three",
        [[3]],
        "select count(*) from stock;",
        "create table stock (sku varchar(10) primary key, qty int);",
      ),
    ],
    solution: "insert into stock (sku, qty) values ('PEN', 10), ('INK', 5), ('BAG', 0);\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "ft6",
    title: "Different cities",
    statement: [p("Give each city once, A to Z.")],
    starter: "-- Write your query here.\n",
    visible: [on("Three cities", [["Chennai"], ["Delhi"], ["Pune"]], CLASS)],
    hidden: [
      on(
        "Repeated cities appear once",
        [["Agra"], ["Goa"]],
        students("(1, 'A', 'Goa', 'CS', 1), (2, 'B', 'Goa', 'CS', 2), (3, 'C', 'Agra', 'CS', 3)"),
      ),
    ],
    solution: "select distinct city from students order by city;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it1",
    title: "Big orders",
    statement: [
      p(
        "Give the customer `name` and `amount` of every order of **500 or more**, largest amount first, then by name.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Three orders",
        [
          ["Anil", 1200],
          ["Chetan", 800],
          ["Anil", 500],
        ],
        SHOP,
      ),
    ],
    hidden: [
      on(
        "A tiny shop",
        [["Yan", 500]],
        shop("(1, 'Yan', 'X')", "(1, 1, 500, '2026-01-01'), (2, 1, 499, '2026-01-02')"),
      ),
    ],
    solution:
      "select c.name, o.amount\nfrom orders o\njoin customers c on c.id = o.customer_id\nwhere o.amount >= 500\norder by o.amount desc, c.name;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it2",
    title: "Customers who never ordered",
    statement: [p("Give the `name` of every customer with **no orders**, A to Z.")],
    starter: "-- Write your query here.\n",
    visible: [on("Only Dia", [["Dia"]], SHOP)],
    hidden: [
      on(
        "Nobody has ordered",
        [["Yan"], ["Zed"]],
        shop("(1, 'Zed', 'X'), (2, 'Yan', 'Y')", "(1, null, 1, '2026-05-01')"),
      ),
    ],
    solution:
      "select c.name\nfrom customers c\nleft join orders o on o.customer_id = c.id\nwhere o.id is null\norder by c.name;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it3",
    title: "Index the buyer",
    statement: [
      p(
        "Orders are often searched by `customer_id`. Create an index named `idx_orders_customer` on it.",
      ),
    ],
    starter: "-- Create the index here.\n",
    visible: [
      q(
        "The index is on customer_id",
        [["idx_orders_customer", "customer_id"]],
        INDEXES("orders"),
        "create table orders (id int primary key, customer_id int, amount int);\ninsert into orders values (1, 1, 10), (2, 2, 20);",
      ),
    ],
    hidden: [
      q(
        "It is not unique",
        [[1]],
        "select non_unique from information_schema.statistics where table_schema = database() and table_name = 'orders' and index_name = 'idx_orders_customer';",
        "create table orders (id int primary key, customer_id int, amount int);\ninsert into orders values (1, 1, 10), (2, 1, 20);",
      ),
    ],
    solution: "create index idx_orders_customer on orders (customer_id);\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it4",
    title: "Customers who spent a lot",
    statement: [
      p(
        "Give each customer's `name` and `total` spent, only those who spent **more than 1000**, biggest first.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [on("Only Anil", [["Anil", 1850]], SHOP)],
    hidden: [
      on(
        "Exactly 1000 is not more",
        [["Big", 1001]],
        shop(
          "(1, 'Big', 'X'), (2, 'Edge', 'X')",
          "(1, 1, 1001, '2026-01-01'), (2, 2, 1000, '2026-01-02')",
        ),
      ),
    ],
    solution:
      "select c.name, sum(o.amount) as total\nfrom customers c\njoin orders o on o.customer_id = c.id\ngroup by c.id, c.name\nhaving sum(o.amount) > 1000\norder by total desc;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it5",
    title: "A paid-out transfer",
    statement: [p("Move **250** from Asha (id 1) to Ravi (id 2) in one transaction, and commit.")],
    starter: "-- Write the transaction here.\n",
    visible: [
      q(
        "Asha has 550 and Ravi 350",
        [
          [1, 550],
          [2, 350],
        ],
        "select id, balance from accounts order by id;",
        accounts(800, 100),
      ),
    ],
    hidden: [
      q(
        "Other balances",
        [
          [1, 50],
          [2, 250],
        ],
        "select id, balance from accounts order by id;",
        accounts(300, 0),
      ),
    ],
    solution:
      "start transaction;\nupdate accounts set balance = balance - 250 where id = 1;\nupdate accounts set balance = balance + 250 where id = 2;\ncommit;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "it6",
    title: "Add the link afterwards",
    statement: [
      p(
        "`orders.customer_id` was never linked to `customers`. Add a foreign key named `fk_orders_customer` from `orders.customer_id` to `customers.id`.",
      ),
    ],
    starter: "-- Add the foreign key here.\n",
    visible: [
      q(
        "The key exists",
        [["fk_orders_customer", "customer_id", "customers", "id"]],
        "select constraint_name, column_name, referenced_table_name, referenced_column_name from information_schema.key_column_usage where table_schema = database() and table_name = 'orders' and referenced_table_name is not null;",
        shop("(1, 'Anil', 'X')", "(1, 1, 5, '2026-01-01')", false),
      ),
    ],
    hidden: [
      q(
        "A missing customer is refused",
        [[1]],
        refuses("insert into orders values (9, 99, 1, '2026-01-01')"),
        shop("(1, 'Anil', 'X')", "(1, 1, 5, '2026-01-01')", false),
      ),
      q(
        "An existing customer is allowed",
        [[0]],
        refuses("insert into orders values (9, 1, 1, '2026-01-01')"),
        shop("(1, 'Anil', 'X')", "(1, 1, 5, '2026-01-01')", false),
      ),
    ],
    solution:
      "alter table orders\n  add constraint fk_orders_customer\n  foreign key (customer_id) references customers (id);\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at1",
    title: "A view of the dear ones",
    statement: [
      p(
        "Create a view `expensive_products` with the `id` and `name` of products that cost **500 or more**.",
      ),
    ],
    starter: "-- Create the view here.\n",
    visible: [
      q(
        "Two products",
        [
          [2, "Lamp"],
          [4, "Phone"],
        ],
        "select * from expensive_products order by id;",
        PRODUCTS,
      ),
    ],
    hidden: [
      q(
        "It follows new products",
        [[2], [4], [5]],
        "insert into products values (5, 'Desk', 500.00); select id from expensive_products order by id;",
        PRODUCTS,
      ),
    ],
    solution:
      "create view expensive_products as\nselect id, name from products where price >= 500;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at2",
    title: "Trim on the way in",
    statement: [
      p(
        "Create a trigger `products_trim` that runs **before every insert** into `products` and removes spaces from both ends of the `name`. Do not write `DELIMITER` lines.",
      ),
    ],
    starter: "-- Write the trigger here.\n",
    visible: [
      q(
        "The name is trimmed",
        [["Pen"]],
        "insert into products (name) values ('   Pen  '); select name from products;",
        "create table products (id int primary key auto_increment, name varchar(50));",
      ),
    ],
    hidden: [
      q(
        "A clean name is unchanged",
        [["Ink Pot"]],
        "insert into products (name) values ('Ink Pot'); select name from products;",
        "create table products (id int primary key auto_increment, name varchar(50));",
      ),
    ],
    solution:
      "create trigger products_trim\nbefore insert on products\nfor each row\nset new.name = trim(new.name);\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at3",
    title: "The best of each city",
    statement: [
      p(
        "Give `city`, `name` and `marks` of the single best student of each city (ignore missing marks; ties go to the earlier name). Order by city.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "One student per city",
        [
          ["Chennai", "Arjun", 91],
          ["Delhi", "Karan", 62],
          ["Pune", "Asha", 91],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "A tie is broken by name",
        [["Goa", "A", 5]],
        students("(1, 'B', 'Goa', 'CS', 5), (2, 'A', 'Goa', 'CS', 5)"),
      ),
    ],
    solution:
      "with ranked as (\n  select city, name, marks,\n         row_number() over (partition by city order by marks desc, name) as n\n  from students\n  where marks is not null\n)\nselect city, name, marks from ranked where n = 1 order by city;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at4",
    title: "Above their own average",
    statement: [
      p(
        "Give `course`, `name` and `marks` of every student whose marks are **above the average of their own course**. Order by course, then name.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Five students",
        [
          ["CS", "Asha", 91],
          ["CS", "Divya", 88],
          ["EC", "Arjun", 91],
          ["EC", "Meena", 85],
          ["ME", "Sneha", 73],
        ],
        CLASS,
      ),
    ],
    hidden: [
      on(
        "Equal to the average is not above",
        [["CS", "B", 20]],
        students("(1, 'A', 'x', 'CS', 10), (2, 'B', 'x', 'CS', 20), (3, 'C', 'x', 'CS', 15)"),
      ),
    ],
    solution:
      "select s.course, s.name, s.marks\nfrom students s\njoin (select course, avg(marks) as average from students group by course) c\n  on c.course = s.course\nwhere s.marks > c.average\norder by s.course, s.name;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at5",
    title: "Mark two as removed",
    statement: [
      p(
        "`students` has a `deleted_at` column that is empty for everyone. Mark **Asha** and **Ravi** as removed by setting `deleted_at` to `2026-12-01 09:00:00`. Do not delete any rows.",
      ),
    ],
    starter: "-- Write your statement here.\n",
    visible: [
      q(
        "Seven are still active",
        [["Arjun"], ["Divya"], ["Imran"], ["Karan"], ["Meena"], ["Pooja"], ["Sneha"]],
        "select name from students where deleted_at is null order by name;",
        `${CLASS}\nalter table students add column deleted_at datetime null;`,
      ),
    ],
    hidden: [
      q(
        "Nobody was deleted",
        [[9]],
        "select count(*) from students;",
        `${CLASS}\nalter table students add column deleted_at datetime null;`,
      ),
    ],
    solution:
      "update students\nset deleted_at = '2026-12-01 09:00:00'\nwhere name in ('Asha', 'Ravi');\n",
    hints: ["", "", ""],
    mistakes: [],
  },
  {
    key: "at6",
    title: "Change from the last order",
    statement: [
      p(
        "For every order give `id`, `customer_id`, `amount` and `change`: its amount minus the amount of that **customer's previous order** (by date, then id). A customer's first order has `change` empty (null). Order by id.",
      ),
    ],
    starter: "-- Write your query here.\n",
    visible: [
      on(
        "Differences between each customer's orders",
        [
          [1, 1, 500, null],
          [2, 1, 1200, 700],
          [3, 2, 300, null],
          [4, 3, 800, null],
          [5, 3, 200, -600],
          [6, 1, 150, -1050],
        ],
        SHOP,
      ),
    ],
    hidden: [
      on(
        "A small shop",
        [
          [1, 1, 100, null],
          [2, 1, 130, 30],
        ],
        shop("(1, 'Zed', 'X')", "(1, 1, 100, '2026-01-01'), (2, 1, 130, '2026-01-02')"),
      ),
    ],
    solution:
      "select id, customer_id, amount,\n       amount - lag(amount) over (partition by customer_id order by placed_on, id) as `change`\nfrom orders\norder by id;\n",
    hints: ["", "", ""],
    mistakes: [],
  },
];

const LEVEL: Record<string, Difficulty> = { e: "easy", m: "medium", h: "hard" };
const TEST_DIFFICULTY: Difficulty[] = ["easy", "easy", "medium", "medium", "medium", "hard"];

function placeOf(key: string): { id: string; moduleId: string; difficulty: Difficulty } {
  const test = /^(ft|it|at)(\d)$/.exec(key);
  if (test) {
    return {
      id: `mysql-${test[1]}-${test[2]}`,
      moduleId: "mysql-test",
      difficulty: TEST_DIFFICULTY[Number(test[2]) - 1] ?? "medium",
    };
  }
  const step = /^(\d)([emh])$/.exec(key);
  if (!step) throw new Error(`Unknown task key ${key}`);
  const level = LEVEL[step[2] ?? "e"] ?? "easy";
  return { id: `mysql-${step[1]}-${level}`, moduleId: `mysql-${step[1]}`, difficulty: level };
}

/** MySQL: the course tasks and test questions the student sees. */
export const mysqlTasks: Task[] = SPECS.map((spec) => {
  const place = placeOf(spec.key);
  return {
    id: place.id,
    moduleId: place.moduleId,
    difficulty: place.difficulty,
    title: spec.title,
    language: "mysql",
    statement: spec.statement,
    examples: [],
    starter: { "answer.sql": spec.starter },
    visibleChecks: spec.visible,
    hints: spec.hints,
    flowchartRequired: false,
  } satisfies Task;
});

/** Server only: the hidden checks, reference answers and common mistakes. */
export const mysqlTasksPrivate: Record<string, TaskPrivate> = Object.fromEntries(
  SPECS.map((spec) => [
    placeOf(spec.key).id,
    {
      hiddenChecks: spec.hidden,
      solution: { "answer.sql": spec.solution },
      commonMistakes: spec.mistakes,
    } satisfies TaskPrivate,
  ]),
);
