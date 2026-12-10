import type { Task } from "@witness/shared";
import { sqlTask } from "./build.js";

/** The college's students. Pooja's marks aren't in yet. */
export const CAMPUS = `create table students (id integer primary key, name text, city text, dept text, marks integer);
insert into students values
  (1, 'Asha', 'Pune', 'CSE', 91), (2, 'Ravi', 'Chennai', 'CSE', 78), (3, 'Meena', 'Pune', 'ECE', 85),
  (4, 'Karan', 'Delhi', 'ECE', 62), (5, 'Divya', 'Chennai', 'CSE', 88), (6, 'Imran', 'Delhi', 'MECH', 55),
  (7, 'Sneha', 'Pune', 'MECH', 73), (8, 'Arjun', 'Chennai', 'ECE', 91), (9, 'Pooja', 'Delhi', 'CSE', null);`;

export const CAMPUS_TABLE = `students
id | name   | city    | dept | marks
 1 | Asha   | Pune    | CSE  | 91
 2 | Ravi   | Chennai | CSE  | 78
 3 | Meena  | Pune    | ECE  | 85
 4 | Karan  | Delhi   | ECE  | 62
 5 | Divya  | Chennai | CSE  | 88
 6 | Imran  | Delhi   | MECH | 55
 7 | Sneha  | Pune    | MECH | 73
 8 | Arjun  | Chennai | ECE  | 91
 9 | Pooja  | Delhi   | CSE  | null`;

/** A small online shop: customers and their orders. Dia hasn't ordered yet. */
export const SHOP = `create table customers (id integer primary key, name text, city text);
create table orders (id integer primary key, customer_id integer references customers (id), amount integer, placed_on date);
insert into customers values (1, 'Anil', 'Mumbai'), (2, 'Bina', 'Pune'), (3, 'Chetan', 'Mumbai'), (4, 'Dia', 'Kochi');
insert into orders values
  (1, 1, 500, '2026-01-05'), (2, 1, 1200, '2026-02-10'), (3, 2, 300, '2026-02-11'),
  (4, 3, 800, '2026-03-01'), (5, 3, 200, '2026-03-15'), (6, 1, 150, '2026-03-20');`;

export const SHOP_TABLES = `customers
id | name   | city
 1 | Anil   | Mumbai
 2 | Bina   | Pune
 3 | Chetan | Mumbai
 4 | Dia    | Kochi

orders
id | customer_id | amount | placed_on
 1 | 1           | 500    | 2026-01-05
 2 | 1           | 1200   | 2026-02-10
 3 | 2           | 300    | 2026-02-11
 4 | 3           | 800    | 2026-03-01
 5 | 3           | 200    | 2026-03-15
 6 | 1           | 150    | 2026-03-20`;

/** A company's staff. A manager_id points at another employee; heads of department have none. */
export const STAFF = `create table employees (id integer primary key, name text, dept text, salary integer, manager_id integer);
insert into employees values
  (1, 'Lakshmi', 'Engineering', 150000, null), (2, 'Vikram', 'Engineering', 90000, 1),
  (3, 'Nisha', 'Engineering', 95000, 1), (4, 'Rahul', 'Sales', 70000, null),
  (5, 'Farah', 'Sales', 65000, 4), (6, 'Tenzin', 'Sales', 72000, 4);`;

export const STAFF_TABLE = `employees
id | name    | dept        | salary | manager_id
 1 | Lakshmi | Engineering | 150000 | null
 2 | Vikram  | Engineering | 90000  | 1
 3 | Nisha   | Engineering | 95000  | 1
 4 | Rahul   | Sales       | 70000  | null
 5 | Farah   | Sales       | 65000  | 4
 6 | Tenzin  | Sales       | 72000  | 4`;

const campus = { setup: CAMPUS, tables: CAMPUS_TABLE };
const shop = { setup: SHOP, tables: SHOP_TABLES };
const staff = { setup: STAFF, tables: STAFF_TABLE };

/** PostgreSQL practice: reading, grouping, joining and window queries over three small databases. */
export const pgPractice: Task[] = [
  sqlTask({
    ...campus,
    slug: "cse-names",
    title: "CSE students",
    difficulty: "easy",
    tags: ["select", "where", "order by"],
    text: ["List the names of the students in the CSE department, in alphabetical order."],
    expected: [["Asha"], ["Divya"], ["Pooja"], ["Ravi"]],
    ordered: true,
    hints: [
      "You need one column, a filter and a sort.",
      "where dept = 'CSE' keeps only CSE students. Text goes in single quotes.",
      "select name from students where dept = 'CSE' order by name;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "head-count",
    title: "How many students?",
    difficulty: "easy",
    tags: ["count"],
    text: ["Give the number of students in the table, as one row with one column."],
    expected: [[9]],
    hints: [
      "An aggregate function counts rows.",
      "count(*) counts every row, whatever is in it.",
      "select count(*) from students;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "no-marks",
    title: "Marks not in yet",
    difficulty: "easy",
    tags: ["null", "where"],
    text: ["List the names of the students whose marks are missing."],
    expected: [["Pooja"]],
    hints: [
      "A missing value is NULL, and NULL is never equal to anything, even itself.",
      "marks = null is never true. There's a special test for NULL.",
      "where marks is null.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "distinct-cities",
    title: "Where they come from",
    difficulty: "easy",
    tags: ["distinct", "order by"],
    text: ["List each city the students come from once, in alphabetical order."],
    expected: [["Chennai"], ["Delhi"], ["Pune"]],
    ordered: true,
    hints: [
      "Several students share a city, so a plain select repeats them.",
      "One keyword after select removes repeated rows.",
      "select distinct city from students order by city;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "starts-with-a",
    title: "Names starting with A",
    difficulty: "easy",
    tags: ["like", "where"],
    text: ["List the names of the students whose names start with a capital A."],
    expected: [["Asha"], ["Arjun"]],
    hints: [
      "Patterns are matched with LIKE.",
      "In a LIKE pattern, % stands for any number of characters.",
      "where name like 'A%'.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "marks-between",
    title: "The middle band",
    difficulty: "easy",
    tags: ["between", "where"],
    text: ["List the names of the students who scored from 60 to 80 marks, both included."],
    expected: [["Ravi"], ["Karan"], ["Sneha"]],
    hints: [
      "Two conditions, or one keyword that means both.",
      "BETWEEN includes both ends.",
      "where marks between 60 and 80.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "toppers",
    title: "The toppers",
    difficulty: "easy",
    tags: ["where", "order by"],
    text: [
      "List the name and marks of every student with 85 marks or more, highest marks first. Students with the same marks go in alphabetical order.",
    ],
    expected: [
      ["Arjun", 91],
      ["Asha", 91],
      ["Divya", 88],
      ["Meena", 85],
    ],
    ordered: true,
    hints: [
      "Filter first, then sort by two columns.",
      "order by can take several columns: the second only decides ties in the first.",
      "order by marks desc, name.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "top-three",
    title: "Top three",
    difficulty: "medium",
    tags: ["order by", "limit", "null"],
    text: [
      "List the names of the three students with the highest marks, highest first, ties in alphabetical order. A student with no marks must never be in the top three.",
    ],
    expected: [["Arjun"], ["Asha"], ["Divya"]],
    ordered: true,
    hints: [
      "Sort, then keep only the first three rows.",
      "Careful: in PostgreSQL a descending sort puts NULLs first.",
      "order by marks desc nulls last, name limit 3.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "dept-average",
    title: "Average by department",
    difficulty: "medium",
    tags: ["group by", "avg"],
    text: [
      "For each department, give the department and its average marks rounded to a whole number, in alphabetical order of department. Missing marks don't count.",
    ],
    expected: [
      ["CSE", 86],
      ["ECE", 79],
      ["MECH", 64],
    ],
    ordered: true,
    hints: [
      "Group the rows by department, then average each group.",
      "avg ignores NULLs already. round(value) rounds to a whole number.",
      "select dept, round(avg(marks)) from students group by dept order by dept;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "best-per-dept",
    title: "Best in each department",
    difficulty: "medium",
    tags: ["group by", "max"],
    text: ["For each department, give the department and its highest marks."],
    expected: [
      ["CSE", 91],
      ["ECE", 91],
      ["MECH", 73],
    ],
    hints: [
      "One row per department means grouping.",
      "max gives the largest value in each group.",
      "select dept, max(marks) from students group by dept;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "city-count",
    title: "Students per city",
    difficulty: "medium",
    tags: ["group by", "count", "order by"],
    text: [
      "For each city, give the city and how many students come from it. Most students first; cities with the same count in alphabetical order.",
    ],
    expected: [
      ["Chennai", 3],
      ["Delhi", 3],
      ["Pune", 3],
    ],
    ordered: true,
    hints: [
      "Group by city and count each group.",
      "You can sort by an aggregate: order by count(*) desc.",
      "select city, count(*) from students group by city order by count(*) desc, city;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "strong-depts",
    title: "Strong departments",
    difficulty: "medium",
    tags: ["group by", "having"],
    text: ["List the departments whose average marks are above 80."],
    expected: [["CSE"]],
    hints: [
      "WHERE filters rows before grouping. You need to filter the groups.",
      "HAVING filters groups, and can use aggregates.",
      "select dept from students group by dept having avg(marks) > 80;",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "above-average",
    title: "Above the class average",
    difficulty: "medium",
    tags: ["subquery", "avg"],
    text: ["List the names of the students whose marks are above the average of all the marks."],
    expected: [["Asha"], ["Ravi"], ["Meena"], ["Divya"], ["Arjun"]],
    hints: [
      "You can't write avg in a WHERE directly. Work the average out in its own query.",
      "A query in brackets can stand where a value goes: a subquery.",
      "where marks > (select avg(marks) from students).",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "grade-band",
    title: "Grade bands",
    difficulty: "medium",
    tags: ["case", "null"],
    text: [
      "For every student, in id order, give the name and a grade: `A` for 85 or more, `B` for 70 to 84, `C` below 70, and `Absent` when the marks are missing.",
    ],
    expected: [
      ["Asha", "A"],
      ["Ravi", "B"],
      ["Meena", "A"],
      ["Karan", "C"],
      ["Divya", "A"],
      ["Imran", "C"],
      ["Sneha", "B"],
      ["Arjun", "A"],
      ["Pooja", "Absent"],
    ],
    ordered: true,
    hints: [
      "CASE picks a value from the first condition that's true.",
      "Check for NULL first, or it falls through to the last branch.",
      "case when marks is null then 'Absent' when marks >= 85 then 'A' when marks >= 70 then 'B' else 'C' end.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "order-names",
    title: "Who ordered what",
    difficulty: "easy",
    tags: ["join"],
    text: ["For every order, in order id order, give the customer's name and the order's amount."],
    expected: [
      ["Anil", 500],
      ["Anil", 1200],
      ["Bina", 300],
      ["Chetan", 800],
      ["Chetan", 200],
      ["Anil", 150],
    ],
    ordered: true,
    hints: [
      "The name is in customers and the amount in orders: join them.",
      "They match where orders.customer_id equals customers.id.",
      "select c.name, o.amount from orders o join customers c on c.id = o.customer_id order by o.id;",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "march-orders",
    title: "Orders in March",
    difficulty: "easy",
    tags: ["dates", "count"],
    text: ["How many orders were placed in March 2026? One row, one column."],
    expected: [[3]],
    hints: [
      "Compare dates as you'd compare numbers.",
      "March runs from 1 March up to, but not including, 1 April.",
      "where placed_on >= '2026-03-01' and placed_on < '2026-04-01'.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "spend",
    title: "Spend per customer",
    difficulty: "medium",
    tags: ["join", "group by", "sum"],
    text: [
      "For each customer who has ordered, give their name and the total of their orders, biggest total first.",
    ],
    expected: [
      ["Anil", 1850],
      ["Chetan", 1000],
      ["Bina", 300],
    ],
    ordered: true,
    hints: [
      "Join, then group by customer.",
      "sum(amount) adds up each group.",
      "group by c.id, c.name order by sum(o.amount) desc.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "never-ordered",
    title: "Never ordered",
    difficulty: "medium",
    tags: ["left join", "null"],
    text: ["List the names of the customers who have never placed an order."],
    expected: [["Dia"]],
    hints: [
      "An inner join drops customers with no orders. Keep them instead.",
      "A LEFT JOIN keeps every customer; where there's no order, the order's columns are NULL.",
      "from customers c left join orders o on o.customer_id = c.id where o.id is null.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "orders-per-customer",
    title: "Orders per customer",
    difficulty: "medium",
    tags: ["left join", "count"],
    text: [
      "For every customer, give their name and how many orders they placed, including those with none, in alphabetical order of name.",
    ],
    expected: [
      ["Anil", 3],
      ["Bina", 1],
      ["Chetan", 2],
      ["Dia", 0],
    ],
    ordered: true,
    hints: [
      "Customers with no orders must stay: a left join.",
      "count(*) counts the row a left join makes even when there's no order. Count something that's NULL then.",
      "count(o.id) counts only real orders.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "biggest-order",
    title: "The biggest order",
    difficulty: "medium",
    tags: ["join", "order by", "limit"],
    text: ["Give the name of the customer who placed the single biggest order."],
    expected: [["Anil"]],
    hints: [
      "Sort the orders by amount and keep the first.",
      "Join to customers to turn the customer_id into a name.",
      "order by o.amount desc limit 1.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "city-revenue",
    title: "Revenue by city",
    difficulty: "medium",
    tags: ["join", "group by", "sum"],
    text: [
      "For each city with at least one order, give the city and the total of its customers' orders, in alphabetical order of city.",
    ],
    expected: [
      ["Mumbai", 2850],
      ["Pune", 300],
    ],
    ordered: true,
    hints: [
      "The city is in customers and the amounts in orders.",
      "An inner join leaves out cities with no orders, which is what you want.",
      "group by c.city order by c.city.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "running-total",
    title: "Running total",
    difficulty: "hard",
    tags: ["window functions"],
    text: [
      "In order id order, give each order's id, its amount, and the total of all amounts so far, this order included.",
    ],
    expected: [
      [1, 500, 500],
      [2, 1200, 1700],
      [3, 300, 2000],
      [4, 800, 2800],
      [5, 200, 3000],
      [6, 150, 3150],
    ],
    ordered: true,
    hints: [
      "GROUP BY would squash the rows. A window function adds a value to each row instead.",
      "sum(...) over (order by ...) is a sum up to the current row.",
      "select id, amount, sum(amount) over (order by id) from orders order by id;",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "managers",
    title: "Who reports to whom",
    difficulty: "medium",
    tags: ["self join"],
    text: [
      "For every employee who has a manager, in employee id order, give the employee's name and their manager's name.",
    ],
    expected: [
      ["Vikram", "Lakshmi"],
      ["Nisha", "Lakshmi"],
      ["Farah", "Rahul"],
      ["Tenzin", "Rahul"],
    ],
    ordered: true,
    hints: [
      "Both names are in the same table: join it to itself.",
      "Give the table two names, such as e for the employee and m for the manager.",
      "from employees e join employees m on m.id = e.manager_id order by e.id.",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "second-salary",
    title: "Second highest salary",
    difficulty: "medium",
    tags: ["subquery", "distinct"],
    text: [
      "Give the second highest salary in the company. If two people share the top salary, it still counts once.",
    ],
    expected: [[95000]],
    hints: [
      "Take the different salaries, highest first, and skip one.",
      "distinct removes repeats; offset skips rows.",
      "select distinct salary from employees order by salary desc limit 1 offset 1;",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "above-dept-average",
    title: "Above their department's average",
    difficulty: "hard",
    tags: ["correlated subquery", "avg"],
    text: [
      "List the names of the employees who earn more than the average salary of their own department.",
    ],
    expected: [["Lakshmi"], ["Rahul"], ["Tenzin"]],
    hints: [
      "Each employee is compared with a different average: their department's.",
      "A subquery can use the outer row's columns: it's worked out again for each employee.",
      "where e.salary > (select avg(salary) from employees x where x.dept = e.dept).",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "salary-rank",
    title: "Rank within the department",
    difficulty: "hard",
    tags: ["window functions", "rank"],
    text: [
      "Give each employee's name, department and rank by salary within their department (1 for the highest). Order by department, then rank.",
    ],
    expected: [
      ["Lakshmi", "Engineering", 1],
      ["Nisha", "Engineering", 2],
      ["Vikram", "Engineering", 3],
      ["Tenzin", "Sales", 1],
      ["Rahul", "Sales", 2],
      ["Farah", "Sales", 3],
    ],
    ordered: true,
    hints: [
      "Ranking restarts in each department: a window with a partition.",
      "rank() over (partition by dept order by salary desc).",
      "Name the window's column, such as as pos, and order by dept, pos.",
    ],
  }),
];
