import type { TaskPrivate } from "@witness/shared";
import { practiceId, sqlSecret, type SqlSecret } from "./build.js";
import { CAMPUS_B, SHOP_B, STAFF_B } from "./postgres.private.js";

/** A third copy of each database, so every query is checked against two other sets of rows. */
const CAMPUS_C = `create table students (id integer primary key, name text, city text, dept text, marks integer);
insert into students values
  (1, 'Neha', 'Pune', 'ECE', 66), (2, 'Om', 'Delhi', 'CSE', 59), (3, 'Riya', 'Pune', 'CSE', null),
  (4, 'Sahil', 'Delhi', 'MECH', 80), (5, 'Tara', 'Kochi', 'ECE', 97), (6, 'Uday', 'Pune', 'CSE', 80),
  (7, 'Vani', 'Delhi', 'ECE', null);`;

const SHOP_C = `create table customers (id integer primary key, name text, city text);
create table orders (id integer primary key, customer_id integer references customers (id), amount integer, placed_on date);
insert into customers values (1, 'Gita', 'Mumbai'), (2, 'Hari', 'Mumbai'), (3, 'Isha', 'Pune'), (4, 'Jai', 'Delhi');
insert into orders values
  (1, 1, 900, '2026-01-20'), (2, 3, 450, '2026-02-02'), (3, 1, 100, '2026-02-28'),
  (4, 4, 900, '2026-03-05'), (5, 3, 650, '2026-03-09'), (6, 1, 300, '2026-04-01');`;

const STAFF_C = `create table employees (id integer primary key, name text, dept text, salary integer, manager_id integer);
insert into employees values
  (1, 'Asha', 'Design', 120000, null), (2, 'Bilal', 'Design', 125000, 1), (3, 'Chitra', 'Design', 80000, 2),
  (4, 'Dev', 'Support', 60000, null), (5, 'Esha', 'Support', 55000, 4), (6, 'Faiz', 'Support', 58000, 4),
  (7, 'Gauri', 'Support', 61000, 4);`;

const on = (setup: string, expected: SqlSecret["hidden"][number]["expected"], ordered = false) => ({
  setup,
  expected,
  ...(ordered ? { ordered } : {}),
});

const secrets: Record<string, SqlSecret> = {
  "pune-students": {
    hidden: [on(CAMPUS_B, [], true), on(CAMPUS_C, [["Neha"], ["Riya"], ["Uday"]], true)],
    solution: "select name from students where city = 'Pune' order by name;\n",
    mistakes: ["Writing Pune without quotes, which PostgreSQL reads as a column name"],
  },
  "marks-high-to-low": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Yash", 95],
          ["Aman", 85],
          ["Bela", 85],
          ["Zoya", 70],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Tara", 97],
          ["Sahil", 80],
          ["Uday", 80],
          ["Neha", 66],
          ["Om", 59],
        ],
        true,
      ),
    ],
    solution:
      "select name, marks from students where marks is not null order by marks desc, name;\n",
    mistakes: ["Leaving the NULL row in: PostgreSQL sorts NULL first when sorting descending"],
  },
  "not-cse": {
    hidden: [
      on(CAMPUS_B, [["Bela"], ["Yash"]], true),
      on(CAMPUS_C, [["Neha"], ["Sahil"], ["Tara"], ["Vani"]], true),
    ],
    solution: "select name from students where dept <> 'CSE' order by name;\n",
    mistakes: ["Using = instead of <>"],
  },
  "two-cities": {
    hidden: [
      on(CAMPUS_B, [], true),
      on(CAMPUS_C, [["Neha"], ["Om"], ["Riya"], ["Sahil"], ["Uday"], ["Vani"]], true),
    ],
    solution: "select name from students where city in ('Pune', 'Delhi') order by name;\n",
    mistakes: ["Writing city = 'Pune' and city = 'Delhi', which no row can match"],
  },
  "ends-with-a": {
    hidden: [
      on(CAMPUS_B, [["Bela"], ["Zoya"]], true),
      on(CAMPUS_C, [["Neha"], ["Riya"], ["Tara"]], true),
    ],
    solution: "select name from students where name like '%a' order by name;\n",
    mistakes: ["'a%', which finds names that start with a"],
  },
  "short-names": {
    hidden: [
      on(CAMPUS_B, [["Aman"], ["Bela"], ["Yash"], ["Zoya"]], true),
      on(CAMPUS_C, [["Neha"], ["Riya"], ["Tara"], ["Uday"], ["Vani"]], true),
    ],
    solution: "select name from students where length(name) = 4 order by name;\n",
    mistakes: ["Using like '%%%%', where % can match nothing"],
  },
  "lowest-marks": {
    hidden: [on(CAMPUS_B, [[70]]), on(CAMPUS_C, [[59]])],
    solution: "select min(marks) from students;\n",
    mistakes: ["Sorting and taking the first row without dropping NULL"],
  },
  "dept-total": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["CSE", 155],
          ["ECE", 95],
          ["MECH", 85],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["CSE", 139],
          ["ECE", 163],
          ["MECH", 80],
        ],
        true,
      ),
    ],
    solution: "select dept, sum(marks) as total from students group by dept order by dept;\n",
    mistakes: ["Leaving out group by, which is an error with dept in the select list"],
  },
  "dept-sizes": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["CSE", 3],
          ["ECE", 1],
          ["MECH", 1],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["CSE", 3],
          ["ECE", 3],
          ["MECH", 1],
        ],
        true,
      ),
    ],
    solution:
      "select dept, count(*) as students from students group by dept order by students desc, dept;\n",
    mistakes: ["count(marks), which skips students whose marks are missing"],
  },
  "missing-by-dept": {
    hidden: [
      on(CAMPUS_B, [["CSE", 1]], true),
      on(
        CAMPUS_C,
        [
          ["CSE", 1],
          ["ECE", 1],
        ],
        true,
      ),
    ],
    solution:
      "select dept, count(*) as missing from students where marks is null group by dept order by dept;\n",
    mistakes: ["count(marks), which is always 0 for missing marks"],
  },
  "loud-names": {
    hidden: [on(CAMPUS_B, [["YASH"]], true), on(CAMPUS_C, [["NEHA"], ["TARA"], ["VANI"]], true)],
    solution: "select upper(name) as name from students where dept = 'ECE' order by name;\n",
    mistakes: ["Sorting before filtering doesn't matter; forgetting the filter does"],
  },
  "pass-or-fail": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Zoya", "pass"],
          ["Yash", "pass"],
          ["Xavier", "no marks"],
          ["Aman", "pass"],
          ["Bela", "pass"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha", "pass"],
          ["Om", "fail"],
          ["Riya", "no marks"],
          ["Sahil", "pass"],
          ["Tara", "pass"],
          ["Uday", "pass"],
          ["Vani", "no marks"],
        ],
        true,
      ),
    ],
    solution:
      "select name, case when marks is null then 'no marks' when marks >= 60 then 'pass' else 'fail' end as result from students order by id;\n",
    mistakes: ["Missing marks falling through to fail"],
  },
  "strong-cities": {
    hidden: [on(CAMPUS_B, [["Goa"], ["Surat"]], true), on(CAMPUS_C, [["Kochi"]], true)],
    solution: "select city from students group by city having avg(marks) > 75 order by city;\n",
    mistakes: ["Using where avg(marks) > 75, which is an error"],
  },
  "third-best": {
    hidden: [on(CAMPUS_B, [[70]]), on(CAMPUS_C, [[66]])],
    solution:
      "select distinct marks from students where marks is not null order by marks desc limit 1 offset 2;\n",
    mistakes: ["Forgetting distinct, so a tie for first counts twice"],
  },
  "second-page": {
    hidden: [
      on(CAMPUS_B, [["Aman"], ["Bela"]], true),
      on(CAMPUS_C, [["Sahil"], ["Tara"], ["Uday"]], true),
    ],
    solution: "select name from students order by id limit 3 offset 3;\n",
    mistakes: ["offset 2, which repeats the last student of page one"],
  },
  "dept-dense-rank": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Aman", "CSE", 1],
          ["Zoya", "CSE", 2],
          ["Yash", "ECE", 1],
          ["Bela", "MECH", 1],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Uday", "CSE", 1],
          ["Om", "CSE", 2],
          ["Tara", "ECE", 1],
          ["Neha", "ECE", 2],
          ["Sahil", "MECH", 1],
        ],
        true,
      ),
    ],
    solution:
      "select name, dept, dense_rank() over (partition by dept order by marks desc) as pos from students where marks is not null order by dept, pos, name;\n",
    mistakes: ["rank(), which skips a number after a tie"],
  },
  "city-toppers": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Goa", "Bela"],
          ["Indore", "Zoya"],
          ["Surat", "Yash"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Delhi", "Sahil"],
          ["Kochi", "Tara"],
          ["Pune", "Uday"],
        ],
        true,
      ),
    ],
    solution:
      "select city, name from (select city, name, row_number() over (partition by city order by marks desc, name) as n from students where marks is not null) ranked where n = 1 order by city;\n",
    mistakes: ["Using max(marks) with name in group by, which gives every student"],
  },
  "gap-to-average": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Zoya", -8],
          ["Yash", 0],
          ["Aman", 8],
          ["Bela", 0],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha", -16],
          ["Om", -11],
          ["Sahil", 0],
          ["Tara", 16],
          ["Uday", 11],
        ],
        true,
      ),
    ],
    solution:
      "select name, round(marks - avg(marks) over (partition by dept)) as gap from students where marks is not null order by id;\n",
    mistakes: ["Using group by, which squashes students into one row per department"],
  },
  "big-orders": {
    hidden: [
      on(SHOP_B, [[3, 700]], true),
      on(
        SHOP_C,
        [
          [1, 900],
          [4, 900],
          [5, 650],
        ],
        true,
      ),
    ],
    solution: "select id, amount from orders where amount >= 500 order by amount desc;\n",
    mistakes: ["> 500, which drops an order of exactly 500"],
  },
  "mumbai-customers": {
    hidden: [on(SHOP_B, [], true), on(SHOP_C, [["Gita"], ["Hari"]], true)],
    solution: "select name from customers where city = 'Mumbai' order by name;\n",
    mistakes: ["Joining orders, which repeats a customer once per order"],
  },
  "shop-summary": {
    hidden: [on(SHOP_B, [[3, 1200]]), on(SHOP_C, [[6, 3300]])],
    solution: "select count(*) as orders, sum(amount) as total from orders;\n",
    mistakes: ["Adding group by customer_id, which gives one row per customer"],
  },
  "monthly-sales": {
    hidden: [
      on(
        SHOP_B,
        [
          ["2026-01", 100],
          ["2026-03", 1100],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          ["2026-01", 900],
          ["2026-02", 550],
          ["2026-03", 1550],
          ["2026-04", 300],
        ],
        true,
      ),
    ],
    solution:
      "select to_char(placed_on, 'YYYY-MM') as month, sum(amount) as total from orders group by month order by month;\n",
    mistakes: ["Grouping by placed_on, which gives one row per day"],
  },
  "who-ordered-what": {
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
      on(
        SHOP_C,
        [
          ["Gita", 900],
          ["Isha", 450],
          ["Gita", 100],
          ["Jai", 900],
          ["Isha", 650],
          ["Gita", 300],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, o.amount from orders o join customers c on c.id = o.customer_id order by o.id;\n",
    mistakes: ["Joining on c.id = o.id, which matches the wrong rows"],
  },
  "orders-each": {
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
      on(
        SHOP_C,
        [
          ["Gita", 3],
          ["Hari", 0],
          ["Isha", 2],
          ["Jai", 1],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, count(o.id) as orders from customers c left join orders o on o.customer_id = c.id group by c.id, c.name order by c.name;\n",
    mistakes: ["count(*), which gives 1 to a customer with no orders"],
  },
  "average-order": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Manoj", 250],
          ["Om", 700],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          ["Gita", 433],
          ["Isha", 550],
          ["Jai", 900],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, round(avg(o.amount)) as average from customers c join orders o on o.customer_id = c.id group by c.id, c.name order by c.name;\n",
    mistakes: ["Grouping only by name, which merges two customers who share a name"],
  },
  "first-order": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Manoj", "2026-01-09"],
          ["Om", "2026-03-31"],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          ["Gita", "2026-01-20"],
          ["Isha", "2026-02-02"],
          ["Jai", "2026-03-05"],
        ],
        true,
      ),
    ],
    solution:
      "select c.name, to_char(min(o.placed_on), 'YYYY-MM-DD') as first from customers c join orders o on o.customer_id = c.id group by c.id, c.name order by min(o.placed_on), c.name;\n",
    mistakes: ["max instead of min"],
  },
  "big-spenders": {
    hidden: [on(SHOP_B, [], true), on(SHOP_C, [["Gita"]], true)],
    solution:
      "select c.name from customers c join orders o on o.customer_id = c.id group by c.id, c.name having sum(o.amount) > 2 * (select avg(amount) from orders) order by c.name;\n",
    mistakes: ["Comparing each order, not each customer's total"],
  },
  "biggest-buyer": {
    hidden: [on(SHOP_B, [["Om"]], true), on(SHOP_C, [["Gita"], ["Jai"]], true)],
    solution:
      "select distinct c.name from customers c join orders o on o.customer_id = c.id where o.amount = (select max(amount) from orders) order by c.name;\n",
    mistakes: ["order by amount desc limit 1, which misses a tie"],
  },
  "late-orders": {
    hidden: [on(SHOP_B, [[2]]), on(SHOP_C, [[4]])],
    solution: "select count(*) from orders where placed_on > '2026-02-10';\n",
    mistakes: [">=, which counts 10 February itself"],
  },
  "repeat-customers": {
    hidden: [on(SHOP_B, [["Manoj"]], true), on(SHOP_C, [["Gita"], ["Isha"]], true)],
    solution:
      "select c.name from customers c join orders o on o.customer_id = c.id group by c.id, c.name having count(*) > 1 order by c.name;\n",
    mistakes: ["where count(*) > 1, which is an error"],
  },
  "order-share": {
    hidden: [
      on(
        SHOP_B,
        [
          [1, 33.3],
          [2, 8.3],
          [3, 58.3],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          [1, 27.3],
          [2, 13.6],
          [3, 3.0],
          [4, 27.3],
          [5, 19.7],
          [6, 9.1],
        ],
        true,
      ),
    ],
    solution:
      "select id, round(amount * 100.0 / sum(amount) over (), 1) as percent from orders order by id;\n",
    mistakes: ["Integer division: amount * 100 / total drops the decimals"],
  },
  "previous-order": {
    hidden: [
      on(
        SHOP_B,
        [
          [2, 2, null],
          [1, 2, 300],
          [3, 3, null],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          [1, 1, null],
          [3, 1, -800],
          [6, 1, 200],
          [2, 3, null],
          [5, 3, 200],
          [4, 4, null],
        ],
        true,
      ),
    ],
    solution:
      "select id, customer_id, amount - lag(amount) over (partition by customer_id order by placed_on) as change from orders order by customer_id, placed_on;\n",
    mistakes: ["Leaving out partition by, so it compares with another customer"],
  },
  "dept-payroll": {
    hidden: [
      on(
        STAFF_B,
        [
          ["Ops", 110000],
          ["HR", 80000],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Design", 325000],
          ["Support", 234000],
        ],
        true,
      ),
    ],
    solution:
      "select dept, sum(salary) as total from employees group by dept order by total desc;\n",
    mistakes: ["Sorting by dept instead of the total"],
  },
  "with-manager": {
    hidden: [
      on(
        STAFF_B,
        [
          ["Sara", null],
          ["Tom", "Sara"],
          ["Uma", null],
          ["Ved", "Uma"],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Asha", null],
          ["Bilal", "Asha"],
          ["Chitra", "Bilal"],
          ["Dev", null],
          ["Esha", "Dev"],
          ["Faiz", "Dev"],
          ["Gauri", "Dev"],
        ],
        true,
      ),
    ],
    solution:
      "select e.name, m.name as manager from employees e left join employees m on m.id = e.manager_id order by e.id;\n",
    mistakes: ["A plain join, which drops the heads of department"],
  },
  "team-size": {
    hidden: [
      on(
        STAFF_B,
        [
          ["Sara", 1],
          ["Uma", 1],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Asha", 1],
          ["Bilal", 1],
          ["Dev", 3],
        ],
        true,
      ),
    ],
    solution:
      "select m.name, count(*) as reports from employees e join employees m on m.id = e.manager_id group by m.id, m.name order by m.name;\n",
    mistakes: ["Grouping by e.name, the employee, instead of the manager"],
  },
  raise: {
    hidden: [
      on(
        STAFF_B,
        [
          ["Sara", 55000],
          ["Tom", 66000],
          ["Uma", 44000],
          ["Ved", 44000],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Asha", 132000],
          ["Bilal", 137500],
          ["Chitra", 88000],
          ["Dev", 66000],
          ["Esha", 60500],
          ["Faiz", 63800],
          ["Gauri", 67100],
        ],
        true,
      ),
    ],
    solution: "select name, round(salary * 1.1) as new_salary from employees order by id;\n",
    mistakes: ["salary * 10 / 100, which is just the raise, not the new salary"],
  },
  "top-earner": {
    hidden: [on(STAFF_B, [["Tom"]]), on(STAFF_C, [["Bilal"]])],
    solution: "select name from employees order by salary desc limit 1;\n",
    mistakes: ["Sorting ascending, which gives the lowest"],
  },
  "earns-more": {
    hidden: [on(STAFF_B, [["Tom"]], true), on(STAFF_C, [["Bilal"], ["Gauri"]], true)],
    solution:
      "select e.name from employees e join employees m on m.id = e.manager_id where e.salary > m.salary order by e.name;\n",
    mistakes: ["Comparing against the highest salary in the company"],
  },
  "dept-best": {
    hidden: [
      on(
        STAFF_B,
        [
          ["HR", "Uma"],
          ["HR", "Ved"],
          ["Ops", "Tom"],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Design", "Bilal"],
          ["Support", "Gauri"],
        ],
        true,
      ),
    ],
    solution:
      "select e.dept, e.name from employees e where e.salary = (select max(x.salary) from employees x where x.dept = e.dept) order by e.dept, e.name;\n",
    mistakes: ["Comparing with the company's top salary"],
  },
  "salary-bands": {
    hidden: [
      on(STAFF_B, [["under 80k", 4]], true),
      on(
        STAFF_C,
        [
          ["80k and over", 3],
          ["under 80k", 4],
        ],
        true,
      ),
    ],
    solution:
      "select case when salary < 80000 then 'under 80k' else '80k and over' end as band, count(*) as people from employees group by band order by band;\n",
    mistakes: ["<= 80000, which puts exactly 80000 in the wrong band"],
  },
  "not-managers": {
    hidden: [
      on(STAFF_B, [["Tom"], ["Ved"]], true),
      on(STAFF_C, [["Chitra"], ["Esha"], ["Faiz"], ["Gauri"]], true),
    ],
    solution:
      "select e.name from employees e where not exists (select 1 from employees r where r.manager_id = e.id) order by e.name;\n",
    mistakes: ["not in (select manager_id ...), which gives nothing because the list has a NULL"],
  },
  "payroll-so-far": {
    hidden: [
      on(
        STAFF_B,
        [
          ["Uma", "HR", 40000],
          ["Ved", "HR", 80000],
          ["Sara", "Ops", 50000],
          ["Tom", "Ops", 110000],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Asha", "Design", 120000],
          ["Bilal", "Design", 245000],
          ["Chitra", "Design", 325000],
          ["Dev", "Support", 60000],
          ["Esha", "Support", 115000],
          ["Faiz", "Support", 173000],
          ["Gauri", "Support", 234000],
        ],
        true,
      ),
    ],
    solution:
      "select name, dept, sum(salary) over (partition by dept order by id) as so_far from employees order by dept, id;\n",
    mistakes: ["Leaving out order by in the window, which gives the full total on every row"],
  },
};

export const pgPractice2Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("postgresql", slug),
    sqlSecret(secret),
  ]),
);
