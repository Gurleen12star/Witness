import type { TaskPrivate } from "@witness/shared";
import { practiceId, sqlSecret, type SqlSecret } from "./build.js";
import { CAMPUS_B, SHOP_B, STAFF_B } from "./postgres.private.js";

/** Other copies of each database, so every query is checked against different rows. */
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

const CAMPUS_C = `create table students (id integer primary key, name text, city text, dept text, marks integer);
insert into students values
  (1, 'Neha', 'Pune', 'ECE', 66), (2, 'Om', 'Delhi', 'CSE', 59), (3, 'Riya', 'Pune', 'CSE', null),
  (4, 'Sahil', 'Delhi', 'MECH', 80), (5, 'Tara', 'Kochi', 'ECE', 97), (6, 'Uday', 'Pune', 'CSE', 80),
  (7, 'Vani', 'Delhi', 'ECE', null);`;

const CONTACTS_B = `create table contacts (id integer primary key, name text, email text);
insert into contacts values
  (1, 'Esha', 'e@x.in'), (2, 'Farhan', 'f@y.in'), (3, 'Esha R', 'e@x.in'), (4, 'Gita', 'g@y.in'), (5, 'Hari Om', 'h@x.in');`;

const CONTACTS_C = `create table contacts (id integer primary key, name text, email text);
insert into contacts values
  (1, 'Ila', 'i@x.in'), (2, 'Jai', 'j@x.in'), (3, 'Kiran', 'k@z.in'), (4, 'Lata', 'l@z.in'), (5, 'Mohan', 'm@x.in'),
  (6, 'Naina', 'j@x.in'), (7, 'Om', 'j@x.in'), (8, 'Pari K', 'k@z.in');`;

const LOGINS_B = `create table members (id integer primary key, name text);
create table logins (member_id integer references members (id), month integer);
insert into members values (1, 'Esha'), (2, 'Feroz'), (3, 'Gauri');
insert into logins values (1, 1), (1, 2), (1, 3), (1, 4), (2, 1), (2, 2), (2, 3), (2, 4), (3, 2);`;

const LOGINS_C = `create table members (id integer primary key, name text);
create table logins (member_id integer references members (id), month integer);
insert into members values (1, 'Hiya'), (2, 'Ishan'), (3, 'Jyoti'), (4, 'Kabir');
insert into logins values (1, 1), (1, 2), (1, 3), (1, 4), (2, 1), (2, 3), (2, 4), (3, 4);`;

const DEPT_B = `create table departments (id integer primary key, name text);
create table staff (id integer primary key, name text, dept_id integer references departments (id), salary integer);
insert into departments values (1, 'Ops'), (2, 'Sales'), (3, 'HR');
insert into staff values
  (1, 'Gita', 1, 40000), (2, 'Hari', 2, 55000), (3, 'Isha', 2, 60000), (4, 'Jai', 2, 45000), (5, 'Kiran', 1, 52000);`;

const DEPT_C = `create table departments (id integer primary key, name text);
create table staff (id integer primary key, name text, dept_id integer references departments (id), salary integer);
insert into departments values (1, 'Lab'), (2, 'Field'), (3, 'Admin'), (4, 'Audit');
insert into staff values
  (1, 'Lata', 1, 70000), (2, 'Mohan', 3, 30000), (3, 'Naina', 3, 35000), (4, 'Om', 1, 70000),
  (5, 'Pari', 3, 35000), (6, 'Qadir', 2, 48000);`;

const on = (setup: string, expected: SqlSecret["hidden"][number]["expected"], ordered = false) => ({
  setup,
  expected,
  ...(ordered ? { ordered } : {}),
});

const secrets: Record<string, SqlSecret> = {
  "second-no-limit": {
    hidden: [on(STAFF_B, [[50000]]), on(STAFF_C, [[120000]])],
    solution:
      "select max(salary) as second_highest from employees where salary < (select max(salary) from employees);\n",
    mistakes: [
      "Taking the second row of a sorted list, which breaks when two people share the top salary",
    ],
  },
  "duplicate-emails": {
    hidden: [on(CONTACTS_B, [["e@x.in"]], true), on(CONTACTS_C, [["j@x.in"], ["k@z.in"]], true)],
    solution: "select email from contacts group by email having count(*) > 1 order by email;\n",
    mistakes: ["Using where count(*) > 1, which is an error: where runs before grouping"],
  },
  "rows-to-delete": {
    hidden: [on(CONTACTS_B, [[3]], true), on(CONTACTS_C, [[6], [7], [8]], true)],
    solution:
      "select id from contacts c where exists (select 1 from contacts d where d.email = c.email and d.id < c.id) order by id;\n",
    mistakes: ["Deleting every row of a duplicated email, instead of keeping the first"],
  },
  "keep-first": {
    hidden: [
      on(CONTACTS_B, [[1], [2], [4], [5]], true),
      on(CONTACTS_C, [[1], [2], [3], [4], [5]], true),
    ],
    solution:
      "select id from (select id, row_number() over (partition by email order by id) as n from contacts) t where n = 1 order by id;\n",
    mistakes: ["Forgetting partition by, so the whole table is numbered once"],
  },
  "every-month": {
    hidden: [on(LOGINS_B, [["Esha"], ["Feroz"]], true), on(LOGINS_C, [["Hiya"]], true)],
    solution:
      "select m.name from members m join logins l on l.member_id = m.id group by m.id, m.name having count(distinct l.month) = (select count(distinct month) from logins) order by m.name;\n",
    mistakes: ["Hard-coding the number of months"],
  },
  "never-logged": {
    hidden: [on(LOGINS_B, [], true), on(LOGINS_C, [["Kabir"]], true)],
    solution:
      "select m.name from members m left join logins l on l.member_id = m.id where l.member_id is null order by m.name;\n",
    mistakes: ["Using an inner join, which drops exactly the members you want"],
  },
  "empty-departments": {
    hidden: [on(DEPT_B, [["HR"]], true), on(DEPT_C, [["Audit"]], true)],
    solution:
      "select d.name from departments d left join staff s on s.dept_id = d.id where s.id is null order by d.name;\n",
    mistakes: ["Starting from staff, which can never show a department with no staff"],
  },
  "head-count-zero": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Sales", 3],
          ["Ops", 2],
          ["HR", 0],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Admin", 3],
          ["Lab", 2],
          ["Field", 1],
          ["Audit", 0],
        ],
        true,
      ),
    ],
    solution:
      "select d.name, count(s.id) as people from departments d left join staff s on s.dept_id = d.id group by d.id, d.name order by people desc, d.name;\n",
    mistakes: ["Using count(*), which counts the NULL row and shows 1 instead of 0"],
  },
  "top-paid-per-dept": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Ops", "Kiran"],
          ["Sales", "Isha"],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Admin", "Naina"],
          ["Admin", "Pari"],
          ["Field", "Qadir"],
          ["Lab", "Lata"],
          ["Lab", "Om"],
        ],
        true,
      ),
    ],
    solution:
      "select d.name as dept, s.name as person from (select name, dept_id, salary, rank() over (partition by dept_id order by salary desc) as r from staff) s join departments d on d.id = s.dept_id where s.r = 1 order by d.name, s.name;\n",
    mistakes: ["Using row_number(), which drops one of two tied people"],
  },
  "second-per-dept": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Ops", 40000],
          ["Sales", 55000],
        ],
        true,
      ),
      on(DEPT_C, [["Admin", 30000]], true),
    ],
    solution:
      "select d.name as dept, t.salary from (select dept_id, salary, dense_rank() over (partition by dept_id order by salary desc) as r from staff) t join departments d on d.id = t.dept_id where t.r = 2 group by d.name, t.salary order by d.name;\n",
    mistakes: ["Using rank(), which skips 2 after a tie at the top"],
  },
  "where-and-having": {
    hidden: [
      on(CAMPUS_B, [["CSE"], ["ECE"], ["MECH"]], true),
      on(CAMPUS_C, [["CSE"], ["ECE"], ["MECH"]], true),
    ],
    solution:
      "select dept from students where marks >= 60 group by dept having avg(marks) > 70 order by dept;\n",
    mistakes: ["Putting avg(marks) > 70 in where"],
  },
  "how-many-cities": {
    hidden: [on(CAMPUS_B, [[3]]), on(CAMPUS_C, [[3]])],
    solution: "select count(distinct city) as cities from students;\n",
    mistakes: ["count(city), which counts every student"],
  },
  "gap-to-top": {
    hidden: [
      on(
        STAFF_B,
        [
          ["Uma", 0],
          ["Ved", 0],
          ["Sara", 10000],
          ["Tom", 0],
        ],
        true,
      ),
      on(
        STAFF_C,
        [
          ["Asha", 5000],
          ["Bilal", 0],
          ["Chitra", 45000],
          ["Dev", 1000],
          ["Esha", 6000],
          ["Faiz", 3000],
          ["Gauri", 0],
        ],
        true,
      ),
    ],
    solution:
      "select name, max(salary) over (partition by dept) - salary as gap from employees order by dept, name;\n",
    mistakes: ["Using group by, which collapses the rows you want to keep"],
  },
  "order-number": {
    hidden: [
      on(
        SHOP_B,
        [
          [1, 2],
          [2, 1],
          [3, 1],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          [1, 1],
          [2, 1],
          [3, 2],
          [4, 1],
          [5, 2],
          [6, 3],
        ],
        true,
      ),
    ],
    solution:
      "select id, row_number() over (partition by customer_id order by placed_on, id) as n from orders order by id;\n",
    mistakes: ["Numbering all orders together"],
  },
  "latest-order-each": {
    hidden: [
      on(
        SHOP_B,
        [
          ["Manoj", 400],
          ["Om", 700],
        ],
        true,
      ),
      on(
        SHOP_C,
        [
          ["Gita", 300],
          ["Isha", 650],
          ["Jai", 900],
        ],
        true,
      ),
    ],
    solution:
      "select name, amount from (select c.name, o.amount, row_number() over (partition by c.id order by o.placed_on desc, o.id desc) as n from customers c join orders o on o.customer_id = c.id) t where n = 1 order by name;\n",
    mistakes: ["Using max(placed_on) with the amount, which gives the wrong amount"],
  },
  "above-own-average": {
    hidden: [on(SHOP_B, [[1]], true), on(SHOP_C, [[1], [5]], true)],
    solution:
      "select id from orders o where amount > (select avg(amount) from orders where customer_id = o.customer_id) order by id;\n",
    mistakes: ["Comparing with the average of all orders"],
  },
  "high-and-low": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Goa", 1, 0],
          ["Indore", 0, 2],
          ["Surat", 2, 0],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Delhi", 1, 2],
          ["Kochi", 1, 0],
          ["Pune", 1, 2],
        ],
        true,
      ),
    ],
    solution:
      "select city, sum(case when marks >= 80 then 1 else 0 end) as high, sum(case when marks >= 80 then 0 else 1 end) as other from students group by city order by city;\n",
    mistakes: ["Counting missing marks as neither group"],
  },
  "marks-or-zero": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Aman", 85],
          ["Bela", 85],
          ["Xavier", 0],
          ["Yash", 95],
          ["Zoya", 70],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha", 66],
          ["Om", 59],
          ["Riya", 0],
          ["Sahil", 80],
          ["Tara", 97],
          ["Uday", 80],
          ["Vani", 0],
        ],
        true,
      ),
    ],
    solution: "select name, coalesce(marks, 0) as marks from students order by name;\n",
    mistakes: ["Writing marks = 0 instead of replacing the value"],
  },
  initials: {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Aman", "A"],
          ["Bela", "B"],
          ["Xavier", "X"],
          ["Yash", "Y"],
          ["Zoya", "Z"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha", "N"],
          ["Om", "O"],
          ["Riya", "R"],
          ["Sahil", "S"],
          ["Tara", "T"],
          ["Uday", "U"],
          ["Vani", "V"],
        ],
        true,
      ),
    ],
    solution: "select name, upper(left(name, 1)) as initial from students order by name;\n",
    mistakes: ["Using substring without a length, which returns the whole rest of the name"],
  },
  "name-and-city": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Aman (Surat)"],
          ["Bela (Goa)"],
          ["Xavier (Indore)"],
          ["Yash (Surat)"],
          ["Zoya (Indore)"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha (Pune)"],
          ["Om (Delhi)"],
          ["Riya (Pune)"],
          ["Sahil (Delhi)"],
          ["Tara (Kochi)"],
          ["Uday (Pune)"],
          ["Vani (Delhi)"],
        ],
        true,
      ),
    ],
    solution: "select name || ' (' || city || ')' as label from students order by name;\n",
    mistakes: ["Forgetting the space before the bracket"],
  },
  "order-span": {
    hidden: [
      on(SHOP_B, [[2, 53]], true),
      on(
        SHOP_C,
        [
          [1, 71],
          [3, 35],
        ],
        true,
      ),
    ],
    solution:
      "select customer_id, max(placed_on) - min(placed_on) as days from orders group by customer_id having count(*) >= 2 order by customer_id;\n",
    mistakes: ["Subtracting in the wrong order, which gives a negative number"],
  },
  "weekend-orders": {
    hidden: [on(SHOP_B, [], true), on(SHOP_C, [[3]], true)],
    solution: "select id from orders where extract(dow from placed_on) in (0, 6) order by id;\n",
    mistakes: ["Counting from Monday as 0"],
  },
  "city-union": {
    hidden: [on(CAMPUS_B, [["Surat"]], true), on(CAMPUS_C, [["Delhi"], ["Kochi"]], true)],
    solution:
      "select city from students where marks >= 90 union select city from students where marks < 60 order by city;\n",
    mistakes: ["Using union all, which keeps repeated cities"],
  },
  "has-big-order": {
    hidden: [on(SHOP_B, [], true), on(SHOP_C, [["Gita"], ["Jai"]], true)],
    solution:
      "select c.name from customers c where exists (select 1 from orders o where o.customer_id = c.id and o.amount >= 800) order by c.name;\n",
    mistakes: ["Joining orders, which lists a customer once for every big order"],
  },
  "no-big-order": {
    hidden: [
      on(SHOP_B, [["Kavya"], ["Manoj"], ["Om"]], true),
      on(SHOP_C, [["Hari"], ["Isha"]], true),
    ],
    solution:
      "select c.name from customers c where not exists (select 1 from orders o where o.customer_id = c.id and o.amount >= 800) order by c.name;\n",
    mistakes: ["Using a join with amount < 800, which still lists people who have a big order too"],
  },
  "dept-top-two": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["CSE", "Aman"],
          ["CSE", "Zoya"],
          ["ECE", "Yash"],
          ["MECH", "Bela"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["CSE", "Uday"],
          ["CSE", "Om"],
          ["ECE", "Tara"],
          ["ECE", "Neha"],
          ["MECH", "Sahil"],
        ],
        true,
      ),
    ],
    solution:
      "select dept, name from (select dept, name, marks, row_number() over (partition by dept order by marks desc, name) as n from students where marks is not null) t where n <= 2 order by dept, n;\n",
    mistakes: ["Using limit 2, which only works on the whole table"],
  },
  "two-halves": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Yash", 1],
          ["Aman", 1],
          ["Bela", 2],
          ["Zoya", 2],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Tara", 1],
          ["Sahil", 1],
          ["Uday", 1],
          ["Neha", 2],
          ["Om", 2],
        ],
        true,
      ),
    ],
    solution:
      "select name, ntile(2) over (order by marks desc, name) as half from students where marks is not null order by marks desc, name;\n",
    mistakes: ["Not breaking ties by name, so the halves aren't fixed"],
  },
  "staff-with-dept": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Gita", "Ops"],
          ["Hari", "Sales"],
          ["Isha", "Sales"],
          ["Jai", "Sales"],
          ["Kiran", "Ops"],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Lata", "Lab"],
          ["Mohan", "Admin"],
          ["Naina", "Admin"],
          ["Om", "Lab"],
          ["Pari", "Admin"],
          ["Qadir", "Field"],
        ],
        true,
      ),
    ],
    solution:
      "select s.name as person, d.name as dept from staff s join departments d on d.id = s.dept_id order by s.name;\n",
    mistakes: ["Joining on the wrong columns"],
  },
  "payroll-with-zero": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Sales", 160000],
          ["Ops", 92000],
          ["HR", 0],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Lab", 140000],
          ["Admin", 100000],
          ["Field", 48000],
          ["Audit", 0],
        ],
        true,
      ),
    ],
    solution:
      "select d.name, coalesce(sum(s.salary), 0) as total from departments d left join staff s on s.dept_id = d.id group by d.id, d.name order by total desc, d.name;\n",
    mistakes: ["Leaving NULL for empty departments"],
  },
  "rich-departments": {
    hidden: [on(DEPT_B, [], true), on(DEPT_C, [["Lab"]], true)],
    solution:
      "select d.name from departments d join staff s on s.dept_id = d.id group by d.id, d.name having avg(s.salary) > 55000 order by d.name;\n",
    mistakes: ["Filtering salaries with where, which averages the wrong people"],
  },
  "same-city-pairs": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Aman", "Yash"],
          ["Xavier", "Zoya"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Neha", "Riya"],
          ["Neha", "Uday"],
          ["Om", "Sahil"],
          ["Om", "Vani"],
          ["Riya", "Uday"],
          ["Sahil", "Vani"],
        ],
        true,
      ),
    ],
    solution:
      "select a.name as first, b.name as second from students a join students b on a.city = b.city and a.name < b.name order by a.name, b.name;\n",
    mistakes: ["Using <> which lists every pair twice"],
  },
  "same-dept-as-one": {
    hidden: [on(CAMPUS_B, [["Aman"], ["Xavier"]], true), on(CAMPUS_C, [["Tara"], ["Vani"]], true)],
    solution:
      "select name from students where dept = (select dept from students where id = 1) and id <> 1 order by name;\n",
    mistakes: ["Including student 1 in the list"],
  },
  "name-contains": {
    hidden: [on(CAMPUS_B, [["Aman"]], true), on(CAMPUS_C, [["Vani"]], true)],
    solution: "select name from students where name ilike '%an%' order by name;\n",
    mistakes: ["Using like, which misses a capital AN"],
  },
  "names-by-city": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["Goa", "Bela"],
          ["Indore", "Xavier, Zoya"],
          ["Surat", "Aman, Yash"],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["Delhi", "Om, Sahil, Vani"],
          ["Kochi", "Tara"],
          ["Pune", "Neha, Riya, Uday"],
        ],
        true,
      ),
    ],
    solution:
      "select city, string_agg(name, ', ' order by name) as names from students group by city order by city;\n",
    mistakes: ["Leaving out the order inside string_agg"],
  },
  "rounded-average": {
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
      on(
        CAMPUS_C,
        [
          ["CSE", 70],
          ["ECE", 82],
          ["MECH", 80],
        ],
        true,
      ),
    ],
    solution:
      "select dept, round(avg(marks)) as average from students group by dept order by dept;\n",
    mistakes: ["Using integer division, which cuts the decimals off instead of rounding"],
  },
  "max-per-dept-name": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Ops", 52000],
          ["Sales", 60000],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Admin", 35000],
          ["Field", 48000],
          ["Lab", 70000],
        ],
        true,
      ),
    ],
    solution:
      "select d.name, max(s.salary) as top from departments d join staff s on s.dept_id = d.id group by d.id, d.name order by d.name;\n",
    mistakes: ["Grouping by salary"],
  },
  "above-dept-average-name": {
    hidden: [
      on(DEPT_B, [["Hari"], ["Isha"], ["Kiran"]], true),
      on(DEPT_C, [["Naina"], ["Pari"]], true),
    ],
    solution:
      "select name from staff s where salary > (select avg(salary) from staff where dept_id = s.dept_id) order by name;\n",
    mistakes: ["Comparing with the company-wide average"],
  },
  "big-cities": {
    hidden: [on(SHOP_B, [["Jaipur"]], true), on(SHOP_C, [["Mumbai"]], true)],
    solution: "select city from customers group by city having count(*) > 1 order by city;\n",
    mistakes: ["Counting orders instead of customers"],
  },
  "percent-passed": {
    hidden: [on(CAMPUS_B, [[80]]), on(CAMPUS_C, [[57]])],
    solution:
      "select round(100.0 * count(*) filter (where marks >= 60) / count(*)) as percent from students;\n",
    mistakes: ["Dividing two integers, which gives 0"],
  },
  "filter-counts": {
    hidden: [
      on(
        CAMPUS_B,
        [
          ["CSE", 3, 1],
          ["ECE", 1, 1],
          ["MECH", 1, 1],
        ],
        true,
      ),
      on(
        CAMPUS_C,
        [
          ["CSE", 3, 1],
          ["ECE", 3, 1],
          ["MECH", 1, 1],
        ],
        true,
      ),
    ],
    solution:
      "select dept, count(*) as total, count(*) filter (where marks >= 80) as high from students group by dept order by dept;\n",
    mistakes: ["Using where marks >= 80, which hides the total"],
  },
  "days-to-next": {
    hidden: [
      on(SHOP_B, [[2, 53]], true),
      on(
        SHOP_C,
        [
          [1, 39],
          [2, 35],
          [3, 32],
        ],
        true,
      ),
    ],
    solution:
      "select id, days from (select id, lead(placed_on) over (partition by customer_id order by placed_on, id) - placed_on as days from orders) t where days is not null order by id;\n",
    mistakes: ["Looking at the next row of the whole table"],
  },
  "two-months": {
    hidden: [on(SHOP_B, [[2]], true), on(SHOP_C, [[1], [3]], true)],
    solution:
      "select customer_id from orders group by customer_id having count(distinct date_trunc('month', placed_on)) >= 2 order by customer_id;\n",
    mistakes: ["Comparing only the month number, which merges January of two years"],
  },
  "by-domain": {
    hidden: [
      on(
        CONTACTS_B,
        [
          ["x.in", 3],
          ["y.in", 2],
        ],
        true,
      ),
      on(
        CONTACTS_C,
        [
          ["x.in", 5],
          ["z.in", 3],
        ],
        true,
      ),
    ],
    solution:
      "select split_part(email, '@', 2) as domain, count(*) as people from contacts group by domain order by people desc, domain;\n",
    mistakes: ["Counting characters instead of splitting"],
  },
  "longest-email": {
    hidden: [on(CONTACTS_B, [[1]]), on(CONTACTS_C, [[1]])],
    solution: "select id from contacts order by length(email) desc, id limit 1;\n",
    mistakes: ["Forgetting the tie-break by id"],
  },
  "full-names": {
    hidden: [on(CONTACTS_B, [[3], [5]], true), on(CONTACTS_C, [[8]], true)],
    solution: "select id from contacts where name like '% %' order by id;\n",
    mistakes: ["Searching for the empty string"],
  },
  "copies-of-each": {
    hidden: [
      on(
        CONTACTS_B,
        [
          [1, 2],
          [2, 1],
          [3, 2],
          [4, 1],
          [5, 1],
        ],
        true,
      ),
      on(
        CONTACTS_C,
        [
          [1, 1],
          [2, 3],
          [3, 2],
          [4, 1],
          [5, 1],
          [6, 3],
          [7, 3],
          [8, 2],
        ],
        true,
      ),
    ],
    solution:
      "select id, count(*) over (partition by email) as copies from contacts order by id;\n",
    mistakes: ["Using group by, which gives one row per email"],
  },
  "latest-per-email": {
    hidden: [
      on(
        CONTACTS_B,
        [
          ["e@x.in", 3],
          ["f@y.in", 2],
          ["g@y.in", 4],
          ["h@x.in", 5],
        ],
        true,
      ),
      on(
        CONTACTS_C,
        [
          ["i@x.in", 1],
          ["j@x.in", 7],
          ["k@z.in", 8],
          ["l@z.in", 4],
          ["m@x.in", 5],
        ],
        true,
      ),
    ],
    solution: "select email, max(id) as newest from contacts group by email order by email;\n",
    mistakes: ["Selecting name too, which isn't allowed after grouping"],
  },
  "months-active": {
    hidden: [
      on(
        LOGINS_B,
        [
          ["Esha", 4],
          ["Feroz", 4],
          ["Gauri", 1],
        ],
        true,
      ),
      on(
        LOGINS_C,
        [
          ["Hiya", 4],
          ["Ishan", 3],
          ["Jyoti", 1],
          ["Kabir", 0],
        ],
        true,
      ),
    ],
    solution:
      "select m.name, count(l.month) as months from members m left join logins l on l.member_id = m.id group by m.id, m.name order by months desc, m.name;\n",
    mistakes: ["Using count(*), which makes a member with no logins show 1"],
  },
  "first-month": {
    hidden: [
      on(
        LOGINS_B,
        [
          ["Esha", 1],
          ["Feroz", 1],
          ["Gauri", 2],
        ],
        true,
      ),
      on(
        LOGINS_C,
        [
          ["Hiya", 1],
          ["Ishan", 1],
          ["Jyoti", 4],
        ],
        true,
      ),
    ],
    solution:
      "select m.name, min(l.month) as first_month from members m join logins l on l.member_id = m.id group by m.id, m.name order by m.name;\n",
    mistakes: ["Using a left join, which shows a NULL month for members who never logged in"],
  },
  "missed-month-two": {
    hidden: [on(LOGINS_B, [], true), on(LOGINS_C, [["Ishan"]], true)],
    solution:
      "select m.name from members m where exists (select 1 from logins where member_id = m.id and month = 1) and not exists (select 1 from logins where member_id = m.id and month = 2) order by m.name;\n",
    mistakes: ["Checking month 1 and month 2 in the same row of logins, which can never match"],
  },
  "both-months": {
    hidden: [on(LOGINS_B, [["Esha"], ["Feroz"]], true), on(LOGINS_C, [["Hiya"]], true)],
    solution:
      "select m.name from members m join logins l on l.member_id = m.id where l.month in (1, 2) group by m.id, m.name having count(distinct l.month) = 2 order by m.name;\n",
    mistakes: ["where month = 1 and month = 2, which no row can satisfy"],
  },
  "second-order": {
    hidden: [
      on(SHOP_B, [[2, 400]], true),
      on(
        SHOP_C,
        [
          [1, 100],
          [3, 650],
        ],
        true,
      ),
    ],
    solution:
      "select customer_id, amount from (select customer_id, amount, row_number() over (partition by customer_id order by placed_on, id) as n from orders) t where n = 2 order by customer_id;\n",
    mistakes: ["Using offset 1 for the whole table"],
  },
  "dept-share": {
    hidden: [
      on(
        DEPT_B,
        [
          ["Ops", 37],
          ["Sales", 63],
        ],
        true,
      ),
      on(
        DEPT_C,
        [
          ["Admin", 35],
          ["Field", 17],
          ["Lab", 49],
        ],
        true,
      ),
    ],
    solution:
      "select d.name, round(100.0 * sum(s.salary) / (select sum(salary) from staff)) as percent from departments d join staff s on s.dept_id = d.id group by d.id, d.name order by d.name;\n",
    mistakes: ["Dividing integers, which gives 0"],
  },
  "mid-earners": {
    hidden: [on(STAFF_B, [["Tom"]], true), on(STAFF_C, [["Chitra"], ["Dev"], ["Gauri"]], true)],
    solution: "select name from employees where salary between 60000 and 100000 order by name;\n",
    mistakes: ["Using > and < which leaves out the ends"],
  },
  "highest-in-city": {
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
      "select city, name from (select city, name, rank() over (partition by city order by marks desc) as r from students where marks is not null) t where r = 1 order by city, name;\n",
    mistakes: ["Using max(marks) with name in a group by"],
  },
};

export const pgPractice3Private: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries(secrets).map(([slug, secret]) => [
    practiceId("postgresql", slug),
    sqlSecret(secret),
  ]),
);
