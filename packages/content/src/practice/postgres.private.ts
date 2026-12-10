import type { TaskPrivate } from "@witness/shared";
import { practiceId, sqlSecret, type SqlSecret } from "./build.js";

/** The same tables with other rows, so a query must answer the question, not copy the example. */
export const CAMPUS_B = `create table students (id integer primary key, name text, city text, dept text, marks integer);
insert into students values
  (1, 'Zoya', 'Indore', 'CSE', 70), (2, 'Yash', 'Surat', 'ECE', 95), (3, 'Xavier', 'Indore', 'CSE', null),
  (4, 'Aman', 'Surat', 'CSE', 85), (5, 'Bela', 'Goa', 'MECH', 85);`;

export const SHOP_B = `create table customers (id integer primary key, name text, city text);
create table orders (id integer primary key, customer_id integer references customers (id), amount integer, placed_on date);
insert into customers values (1, 'Kavya', 'Jaipur'), (2, 'Manoj', 'Jaipur'), (3, 'Om', 'Agra');
insert into orders values (1, 2, 400, '2026-03-03'), (2, 2, 100, '2026-01-09'), (3, 3, 700, '2026-03-31');`;

export const STAFF_B = `create table employees (id integer primary key, name text, dept text, salary integer, manager_id integer);
insert into employees values
  (1, 'Sara', 'Ops', 50000, null), (2, 'Tom', 'Ops', 60000, 1),
  (3, 'Uma', 'HR', 40000, null), (4, 'Ved', 'HR', 40000, 3);`;

const on = (setup: string, expected: SqlSecret["hidden"][number]["expected"], ordered = false) => ({
  setup,
  expected,
  ...(ordered ? { ordered } : {}),
});

const secrets: Record<string, SqlSecret> = {
  "cse-names": {
    hidden: [on(CAMPUS_B, [["Aman"], ["Xavier"], ["Zoya"]], true)],
    solution: "select name from students where dept = 'CSE' order by name;\n",
    mistakes: ["Writing CSE in double quotes, which PostgreSQL reads as a column name"],
  },
  "head-count": {
    hidden: [on(CAMPUS_B, [[5]])],
    solution: "select count(*) from students;\n",
    mistakes: ["count(marks), which skips the student with no marks"],
  },
  "no-marks": {
    hidden: [on(CAMPUS_B, [["Xavier"]])],
    solution: "select name from students where marks is null;\n",
    mistakes: ["where marks = null, which is never true"],
  },
  "distinct-cities": {
    hidden: [on(CAMPUS_B, [["Goa"], ["Indore"], ["Surat"]], true)],
    solution: "select distinct city from students order by city;\n",
    mistakes: ["Forgetting distinct, so cities repeat"],
  },
  "starts-with-a": {
    hidden: [on(CAMPUS_B, [["Aman"]])],
    solution: "select name from students where name like 'A%';\n",
    mistakes: ["'%A%', which also finds an A in the middle"],
  },
  "marks-between": {
    hidden: [on(CAMPUS_B, [["Zoya"]])],
    solution: "select name from students where marks between 60 and 80;\n",
    mistakes: ["> 60 and < 80, which leaves out the two ends"],
  },
  toppers: {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Yash", 95],
          ["Aman", 85],
          ["Bela", 85],
        ],
        true,
      ),
    ],
    solution: "select name, marks from students where marks >= 85 order by marks desc, name;\n",
    mistakes: ["> 85, which leaves out 85 itself", "Sorting by name first"],
  },
  "top-three": {
    hidden: [on(CAMPUS_B, [["Yash"], ["Aman"], ["Bela"]], true)],
    solution: "select name from students order by marks desc nulls last, name limit 3;\n",
    mistakes: ["Forgetting nulls last, so a student with no marks comes first"],
  },
  "dept-average": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["CSE", 78],
          ["ECE", 95],
          ["MECH", 85],
        ],
        true,
      ),
    ],
    solution: "select dept, round(avg(marks)) from students group by dept order by dept;\n",
    mistakes: ["Dividing sum(marks) by count(*), which counts the missing marks"],
  },
  "best-per-dept": {
    hidden: [
      on(CAMPUS_B, [
        ["CSE", 85],
        ["ECE", 95],
        ["MECH", 85],
      ]),
    ],
    solution: "select dept, max(marks) from students group by dept;\n",
    mistakes: ["Adding name to the select, which group by won't allow"],
  },
  "city-count": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Indore", 2],
          ["Surat", 2],
          ["Goa", 1],
        ],
        true,
      ),
    ],
    solution: "select city, count(*) from students group by city order by count(*) desc, city;\n",
    mistakes: ["Sorting by city only"],
  },
  "strong-depts": {
    hidden: [on(CAMPUS_B, [["ECE"], ["MECH"]])],
    solution: "select dept from students group by dept having avg(marks) > 80;\n",
    mistakes: ["Putting avg(marks) > 80 in a WHERE"],
  },
  "above-average": {
    hidden: [on(CAMPUS_B, [["Yash"], ["Aman"], ["Bela"]])],
    solution: "select name from students where marks > (select avg(marks) from students);\n",
    mistakes: ["Typing the average in by hand"],
  },
  "grade-band": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Zoya", "B"],
          ["Yash", "A"],
          ["Xavier", "Absent"],
          ["Aman", "A"],
          ["Bela", "A"],
        ],
        true,
      ),
    ],
    solution:
      "select name,\n  case\n    when marks is null then 'Absent'\n    when marks >= 85 then 'A'\n    when marks >= 70 then 'B'\n    else 'C'\n  end\nfrom students\norder by id;\n",
    mistakes: ["Checking marks >= 70 before >= 85", "Leaving NULL to the else branch"],
  },
  "order-names": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Manoj", 400],
          ["Manoj", 100],
          ["Om", 700],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, o.amount\nfrom orders o\njoin customers c on c.id = o.customer_id\norder by o.id;\n",
    mistakes: ["Joining on c.id = o.id instead of o.customer_id"],
  },
  "march-orders": {
    hidden: [on(SHOP_B, [[2]])],
    solution:
      "select count(*) from orders where placed_on >= '2026-03-01' and placed_on < '2026-04-01';\n",
    mistakes: ["placed_on <= '2026-03-30', which misses 31 March"],
  },
  spend: {
    hidden: [
      on(
        SHOP_B,
        [
          ["Om", 700],
          ["Manoj", 500],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, sum(o.amount)\nfrom customers c\njoin orders o on o.customer_id = c.id\ngroup by c.id, c.name\norder by sum(o.amount) desc;\n",
    mistakes: ["Grouping by amount", "Sorting by name"],
  },
  "never-ordered": {
    hidden: [on(SHOP_B, [["Kavya"]])],
    solution:
      "select c.name\nfrom customers c\nleft join orders o on o.customer_id = c.id\nwhere o.id is null;\n",
    mistakes: ["An inner join, which drops the very customers you want"],
  },
  "orders-per-customer": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Kavya", 0],
          ["Manoj", 2],
          ["Om", 1],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, count(o.id)\nfrom customers c\nleft join orders o on o.customer_id = c.id\ngroup by c.id, c.name\norder by c.name;\n",
    mistakes: ["count(*), which gives 1 to a customer with no orders"],
  },
  "biggest-order": {
    hidden: [on(SHOP_B, [["Om"]])],
    solution:
      "select c.name\nfrom orders o\njoin customers c on c.id = o.customer_id\norder by o.amount desc\nlimit 1;\n",
    mistakes: ["Finding the customer with the biggest total instead of the biggest single order"],
  },
  "city-revenue": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Agra", 700],
          ["Jaipur", 500],
        ],
        true,
      ),
    ],
    solution:
      "select c.city, sum(o.amount)\nfrom customers c\njoin orders o on o.customer_id = c.id\ngroup by c.city\norder by c.city;\n",
    mistakes: ["Grouping by customer instead of city"],
  },
  "running-total": {
    hidden: [
      on(
        SHOP_B,
        [
          [1, 400, 400],
          [2, 100, 500],
          [3, 700, 1200],
        ],
        true,
      ),
    ],
    solution: "select id, amount, sum(amount) over (order by id)\nfrom orders\norder by id;\n",
    mistakes: ["Using group by, which gives one row per group instead of per order"],
  },
  managers: {
    hidden: [
      on(
        STAFF_B,
        [
          ["Tom", "Sara"],
          ["Ved", "Uma"],
        ],
        true,
      ),
    ],
    solution:
      "select e.name, m.name\nfrom employees e\njoin employees m on m.id = e.manager_id\norder by e.id;\n",
    mistakes: ["Joining on e.id = m.manager_id, which turns the answer round"],
  },
  "second-salary": {
    hidden: [on(STAFF_B, [[50000]])],
    solution: "select distinct salary from employees order by salary desc limit 1 offset 1;\n",
    mistakes: ["Forgetting distinct, so a shared salary counts twice"],
  },
  "above-dept-average": {
    hidden: [on(STAFF_B, [["Tom"]])],
    solution:
      "select e.name\nfrom employees e\nwhere e.salary > (select avg(x.salary) from employees x where x.dept = e.dept);\n",
    mistakes: ["Comparing with the company's average instead of the department's"],
  },
  "salary-rank": {
    hidden: [
      on(STAFF_B, [
        ["Uma", "HR", 1],
        ["Ved", "HR", 1],
        ["Tom", "Ops", 1],
        ["Sara", "Ops", 2],
      ]),
    ],
    solution:
      "select name, dept, rank() over (partition by dept order by salary desc) as pos\nfrom employees\norder by dept, pos;\n",
    mistakes: ["Leaving out partition by, so the ranking runs across the whole company"],
  },
};

export const pgPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("postgresql", slug),
    sqlSecret(secret),
  ]),
);
