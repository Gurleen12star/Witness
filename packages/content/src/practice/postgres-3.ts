import type { Task } from "@witness/shared";
import { sqlTask } from "./build.js";
import { CAMPUS, CAMPUS_TABLE, SHOP, SHOP_TABLES, STAFF, STAFF_TABLE } from "./postgres.js";

export const CONTACTS = `create table contacts (id integer primary key, name text, email text);
insert into contacts values
  (1, 'Aarav', 'aarav@mail.in'), (2, 'Bhavna', 'bhavna@mail.in'), (3, 'Aarav K', 'aarav@mail.in'),
  (4, 'Chirag', 'chirag@sky.in'), (5, 'Bhavna S', 'bhavna@mail.in'), (6, 'Aarav M', 'aarav@mail.in'),
  (7, 'Divya', 'divya@sky.in');`;

export const CONTACTS_TABLE = `contacts
id | name     | email
 1 | Aarav    | aarav@mail.in
 2 | Bhavna   | bhavna@mail.in
 3 | Aarav K  | aarav@mail.in
 4 | Chirag   | chirag@sky.in
 5 | Bhavna S | bhavna@mail.in
 6 | Aarav M  | aarav@mail.in
 7 | Divya    | divya@sky.in`;

export const LOGINS = `create table members (id integer primary key, name text);
create table logins (member_id integer references members (id), month integer);
insert into members values (1, 'Aditi'), (2, 'Bharat'), (3, 'Charu'), (4, 'Deep');
insert into logins values (1, 1), (1, 2), (1, 3), (1, 4), (2, 1), (2, 3), (3, 2), (3, 3), (3, 4);`;

export const LOGINS_TABLE = `members
id | name
 1 | Aditi
 2 | Bharat
 3 | Charu
 4 | Deep

logins (one row for each month a member logged in)
member_id | month
 1        | 1
 1        | 2
 1        | 3
 1        | 4
 2        | 1
 2        | 3
 3        | 2
 3        | 3
 3        | 4`;

export const DEPT = `create table departments (id integer primary key, name text);
create table staff (id integer primary key, name text, dept_id integer references departments (id), salary integer);
insert into departments values (1, 'Design'), (2, 'Support'), (3, 'Legal'), (4, 'Finance');
insert into staff values
  (1, 'Asha', 1, 90000), (2, 'Bilal', 1, 70000), (3, 'Chitra', 2, 50000),
  (4, 'Dev', 2, 65000), (5, 'Esha', 2, 65000), (6, 'Faiz', 4, 80000);`;

export const DEPT_TABLE = `departments
id | name
 1 | Design
 2 | Support
 3 | Legal
 4 | Finance

staff
id | name   | dept_id | salary
 1 | Asha   | 1       | 90000
 2 | Bilal  | 1       | 70000
 3 | Chitra | 2       | 50000
 4 | Dev    | 2       | 65000
 5 | Esha   | 2       | 65000
 6 | Faiz   | 4       | 80000`;

const campus = { setup: CAMPUS, tables: CAMPUS_TABLE };
const shop = { setup: SHOP, tables: SHOP_TABLES };
const staff = { setup: STAFF, tables: STAFF_TABLE };
const contacts = { setup: CONTACTS, tables: CONTACTS_TABLE };
const logins = { setup: LOGINS, tables: LOGINS_TABLE };
const dept = { setup: DEPT, tables: DEPT_TABLE };

/** PostgreSQL practice, third set: the questions interviews ask, over a few more small databases. */
export const pgPractice3: Task[] = [
  sqlTask({
    ...staff,
    slug: "second-no-limit",
    title: "Second highest, no LIMIT",
    difficulty: "medium",
    tags: ["subquery", "max"],
    text: [
      "Give the second highest distinct salary as one value, without using `limit`, `offset` or a window function. (A classic interview question.)",
    ],
    expected: [[95000]],
    hints: [
      "The highest salary is easy: max(salary).",
      "The second highest is the biggest salary that is below the highest.",
      "Put the first query inside the where of the second.",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "duplicate-emails",
    title: "Emails used twice",
    difficulty: "easy",
    tags: ["group by", "having"],
    text: [
      "List every email address that belongs to more than one contact, in alphabetical order, once each.",
    ],
    expected: [["aarav@mail.in"], ["bhavna@mail.in"]],
    ordered: true,
    hints: [
      "Group the rows by email.",
      "having filters groups, the way where filters rows.",
      "having count(*) > 1",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "rows-to-delete",
    title: "Which rows to delete",
    difficulty: "medium",
    tags: ["correlated subquery"],
    text: [
      "Each email should stay once, on the contact with the smallest id. List the ids of the contacts that should be deleted, smallest first.",
    ],
    expected: [[3], [5], [6]],
    ordered: true,
    hints: [
      "A row is extra if another row with the same email has a smaller id.",
      "exists (select 1 from contacts d where ...)",
      "Compare d.email = c.email and d.id < c.id.",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "keep-first",
    title: "Keep one per email",
    difficulty: "medium",
    tags: ["window functions"],
    text: [
      "List the id of the one contact to keep for each email: the one with the smallest id. Use `row_number()`. Smallest id first.",
    ],
    expected: [[1], [2], [4], [7]],
    ordered: true,
    hints: [
      "Number the rows inside each email.",
      "row_number() over (partition by email order by id)",
      "Keep the rows numbered 1, using a subquery.",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "every-month",
    title: "Logged in every month",
    difficulty: "medium",
    tags: ["group by", "having"],
    text: [
      "List the names of members who logged in during every month that appears in `logins`, in alphabetical order.",
    ],
    expected: [["Aditi"]],
    ordered: true,
    hints: [
      "How many months are there in total? A subquery can tell you.",
      "Count each member's distinct months.",
      "Keep members whose count equals the total.",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "never-logged",
    title: "Never logged in",
    difficulty: "easy",
    tags: ["left join"],
    text: ["List the names of members who have no login at all, in alphabetical order."],
    expected: [["Deep"]],
    ordered: true,
    hints: [
      "A left join keeps members even without logins.",
      "Those members get NULL in the logins columns.",
      "where l.member_id is null",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "empty-departments",
    title: "Departments with nobody",
    difficulty: "easy",
    tags: ["left join"],
    text: ["List the names of departments that have no staff, in alphabetical order."],
    expected: [["Legal"]],
    ordered: true,
    hints: [
      "Start from departments and left join staff.",
      "Departments without staff get NULL staff columns.",
      "where s.id is null",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "head-count-zero",
    title: "Head count, zeros included",
    difficulty: "medium",
    tags: ["left join", "count"],
    text: [
      "For every department, give its name and how many people work in it (0 if nobody). Biggest first; ties alphabetical.",
    ],
    expected: [
      ["Support", 3],
      ["Design", 2],
      ["Finance", 1],
      ["Legal", 0],
    ],
    ordered: true,
    hints: [
      "Left join so empty departments stay.",
      "count(s.id) counts only real staff rows, so empty departments give 0.",
      "count(*) would give 1 for them.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "top-paid-per-dept",
    title: "Top earner of each department",
    difficulty: "medium",
    tags: ["window functions", "rank"],
    text: [
      "For each department that has staff, give its name and the name of the person paid the most. If two people tie, list both. Order by department name, then person name.",
    ],
    expected: [
      ["Design", "Asha"],
      ["Finance", "Faiz"],
      ["Support", "Dev"],
      ["Support", "Esha"],
    ],
    ordered: true,
    hints: [
      "Rank people inside each department by salary.",
      "rank() gives tied people the same rank.",
      "Keep rank 1, then join to get the department's name.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "second-per-dept",
    title: "Second highest in each department",
    difficulty: "hard",
    tags: ["window functions", "rank"],
    text: [
      "For each department with at least two different salaries, give its name and its second highest distinct salary. Order by department name.",
    ],
    expected: [
      ["Design", 70000],
      ["Support", 50000],
    ],
    ordered: true,
    hints: [
      "dense_rank has no gaps after ties.",
      "Rank distinct salaries inside each department, highest first.",
      "Keep rank 2; group by to show each salary once.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "where-and-having",
    title: "Filter rows, then groups",
    difficulty: "medium",
    tags: ["having", "avg"],
    text: [
      "Looking only at students who scored at least 60, find the departments whose average marks are above 70. Give the department names in alphabetical order.",
    ],
    expected: [["CSE"], ["ECE"], ["MECH"]],
    ordered: true,
    hints: [
      "where filters rows before grouping.",
      "having filters groups after.",
      "Use both in the same query.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "how-many-cities",
    title: "How many cities?",
    difficulty: "easy",
    tags: ["count", "distinct"],
    text: ["Give the number of different cities the students come from, as one value."],
    expected: [[3]],
    hints: [
      "count(city) counts rows.",
      "Add distinct inside the count.",
      "select count(distinct city) from students;",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "gap-to-top",
    title: "How far below the top",
    difficulty: "medium",
    tags: ["window functions", "max"],
    text: [
      "For each employee give the name and how much less they earn than the highest paid person in their department. Order by department, then name.",
    ],
    expected: [
      ["Lakshmi", 0],
      ["Nisha", 55000],
      ["Vikram", 60000],
      ["Farah", 7000],
      ["Rahul", 2000],
      ["Tenzin", 0],
    ],
    ordered: true,
    hints: [
      "A window max keeps every row.",
      "max(salary) over (partition by dept)",
      "Subtract the person's own salary.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "order-number",
    title: "Order number for each customer",
    difficulty: "medium",
    tags: ["window functions"],
    text: [
      "For each order give its id and how many orders that customer has placed up to and including it (by date, then id). Order by order id.",
    ],
    expected: [
      [1, 1],
      [2, 2],
      [3, 1],
      [4, 1],
      [5, 2],
      [6, 3],
    ],
    ordered: true,
    hints: [
      "Number the orders inside each customer.",
      "row_number() over (partition by customer_id order by placed_on, id)",
      "Sort the final list by id.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "latest-order-each",
    title: "Each customer's latest order",
    difficulty: "medium",
    tags: ["window functions"],
    text: [
      "For each customer who has ordered, give their name and the amount of their most recent order (latest date; if two share a date, the higher id). Order by name.",
    ],
    expected: [
      ["Anil", 150],
      ["Bina", 300],
      ["Chetan", 200],
    ],
    ordered: true,
    hints: [
      "Number each customer's orders from the newest.",
      "order by placed_on desc, id desc",
      "Keep number 1 in an outer query.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "above-own-average",
    title: "Bigger than your usual",
    difficulty: "medium",
    tags: ["correlated subquery"],
    text: [
      "List the ids of orders whose amount is higher than the average amount of the same customer's orders, in id order.",
    ],
    expected: [[2], [4]],
    ordered: true,
    hints: [
      "The average depends on the row you are looking at.",
      "That is a correlated subquery.",
      "(select avg(amount) from orders where customer_id = o.customer_id)",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "high-and-low",
    title: "High and low scorers by city",
    difficulty: "medium",
    tags: ["case", "sum"],
    text: [
      "For each city give the city, how many students scored 80 or more (`high`), and how many did not (`other`, counting missing marks). Order by city.",
    ],
    expected: [
      ["Chennai", 2, 1],
      ["Delhi", 0, 3],
      ["Pune", 2, 1],
    ],
    ordered: true,
    hints: [
      "case turns each row into 1 or 0.",
      "Add the 1s up with sum.",
      "A missing mark isn't >= 80, so case sends it to else.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "marks-or-zero",
    title: "Marks, or 0",
    difficulty: "easy",
    tags: ["coalesce", "order by"],
    text: [
      "List each student's name and marks, showing 0 where the marks are missing. Order by name.",
    ],
    expected: [
      ["Arjun", 91],
      ["Asha", 91],
      ["Divya", 88],
      ["Imran", 55],
      ["Karan", 62],
      ["Meena", 85],
      ["Pooja", 0],
      ["Ravi", 78],
      ["Sneha", 73],
    ],
    ordered: true,
    hints: [
      "There's a function that replaces NULL.",
      "coalesce(marks, 0)",
      "It gives the first value that isn't NULL.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "initials",
    title: "First letters",
    difficulty: "easy",
    tags: ["strings", "order by"],
    text: [
      "List each student's name and the first letter of the name in capitals, ordered by name.",
    ],
    expected: [
      ["Arjun", "A"],
      ["Asha", "A"],
      ["Divya", "D"],
      ["Imran", "I"],
      ["Karan", "K"],
      ["Meena", "M"],
      ["Pooja", "P"],
      ["Ravi", "R"],
      ["Sneha", "S"],
    ],
    ordered: true,
    hints: [
      "left(text, n) takes the first n letters.",
      "upper() makes capitals.",
      "upper(left(name, 1))",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "name-and-city",
    title: "Name and city together",
    difficulty: "easy",
    tags: ["strings", "order by"],
    text: [
      "Give one column, like `Asha (Pune)`, for each student: the name, a space, and the city in brackets. Order by name.",
    ],
    expected: [
      ["Arjun (Chennai)"],
      ["Asha (Pune)"],
      ["Divya (Chennai)"],
      ["Imran (Delhi)"],
      ["Karan (Delhi)"],
      ["Meena (Pune)"],
      ["Pooja (Delhi)"],
      ["Ravi (Chennai)"],
      ["Sneha (Pune)"],
    ],
    ordered: true,
    hints: [
      "|| joins text.",
      "name || ' (' || city || ')'",
      "Remember the spaces inside the quotes.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "order-span",
    title: "Days between first and last order",
    difficulty: "medium",
    tags: ["dates", "group by"],
    text: [
      "For each customer with at least two orders, give the customer id and the number of days between their first and last order. Order by customer id.",
    ],
    expected: [
      [1, 74],
      [3, 14],
    ],
    ordered: true,
    hints: [
      "Subtracting two dates gives a number of days.",
      "max(placed_on) - min(placed_on) per customer.",
      "having count(*) >= 2 leaves out one-order customers.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "weekend-orders",
    title: "Weekend orders",
    difficulty: "medium",
    tags: ["dates", "order by"],
    text: ["List the ids of orders placed on a Saturday or a Sunday, in id order."],
    expected: [[4], [5]],
    ordered: true,
    hints: [
      "extract can pull the day of the week out of a date.",
      "extract(dow from placed_on): Sunday is 0, Saturday is 6.",
      "where ... in (0, 6)",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "city-union",
    title: "Top and bottom cities",
    difficulty: "medium",
    tags: ["union", "order by"],
    text: [
      "Give the cities of students who scored 90 or more, together with the cities of students who scored below 60, each city once, in alphabetical order.",
    ],
    expected: [["Chennai"], ["Delhi"], ["Pune"]],
    ordered: true,
    hints: [
      "Two queries, one list.",
      "union joins them and removes repeats.",
      "order by goes once, at the very end.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "has-big-order",
    title: "Customers with a big order",
    difficulty: "medium",
    tags: ["subquery"],
    text: [
      "List the names of customers who have at least one order of 800 or more, in alphabetical order. Use `exists`.",
    ],
    expected: [["Anil"], ["Chetan"]],
    ordered: true,
    hints: [
      "exists asks: is there at least one such row?",
      "exists (select 1 from orders o where o.customer_id = c.id and o.amount >= 800)",
      "No join means no repeated names.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "no-big-order",
    title: "Customers without a big order",
    difficulty: "medium",
    tags: ["subquery"],
    text: [
      "List the names of customers who have no order of 800 or more (including people with no orders at all), in alphabetical order.",
    ],
    expected: [["Bina"], ["Dia"]],
    ordered: true,
    hints: [
      "It's the opposite of the last problem.",
      "not exists (...)",
      "Customers with no orders pass too.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "dept-top-two",
    title: "Two best in each department",
    difficulty: "medium",
    tags: ["window functions"],
    text: [
      "For each department give the names of its two highest scorers, best first; if marks tie, alphabetical. Leave out students with no marks. Order by department, then that order.",
    ],
    expected: [
      ["CSE", "Asha"],
      ["CSE", "Divya"],
      ["ECE", "Arjun"],
      ["ECE", "Meena"],
      ["MECH", "Sneha"],
      ["MECH", "Imran"],
    ],
    ordered: true,
    hints: [
      "Number students inside each department by marks.",
      "row_number() over (partition by dept order by marks desc, name)",
      "Keep numbers 1 and 2.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "two-halves",
    title: "Top half and bottom half",
    difficulty: "hard",
    tags: ["window functions"],
    text: [
      "Among students who have marks, split them into two halves with `ntile(2)`: the higher marks are half 1. Give the name and the half, ordered by marks (high first), then name.",
    ],
    expected: [
      ["Arjun", 1],
      ["Asha", 1],
      ["Divya", 1],
      ["Meena", 1],
      ["Ravi", 2],
      ["Sneha", 2],
      ["Karan", 2],
      ["Imran", 2],
    ],
    ordered: true,
    hints: [
      "ntile(2) cuts an ordered list into two equal parts.",
      "ntile(2) over (order by marks desc, name)",
      "Filter out the missing marks first.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "staff-with-dept",
    title: "Who works where",
    difficulty: "easy",
    tags: ["join"],
    text: ["List each person's name and their department's name, ordered by person name."],
    expected: [
      ["Asha", "Design"],
      ["Bilal", "Design"],
      ["Chitra", "Support"],
      ["Dev", "Support"],
      ["Esha", "Support"],
      ["Faiz", "Finance"],
    ],
    ordered: true,
    hints: [
      "staff holds a department id, not its name.",
      "Join on staff.dept_id = departments.id.",
      "Give the two name columns different aliases.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "payroll-with-zero",
    title: "Payroll for every department",
    difficulty: "medium",
    tags: ["left join", "sum"],
    text: [
      "For every department give its name and the total of its salaries, with 0 for a department with nobody. Biggest total first; ties alphabetical.",
    ],
    expected: [
      ["Support", 180000],
      ["Design", 160000],
      ["Finance", 80000],
      ["Legal", 0],
    ],
    ordered: true,
    hints: [
      "Left join keeps empty departments.",
      "sum over no rows is NULL.",
      "coalesce(sum(s.salary), 0) makes it 0.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "rich-departments",
    title: "Well-paid departments",
    difficulty: "medium",
    tags: ["join", "having"],
    text: [
      "List the names of departments whose average salary is above 55000, in alphabetical order.",
    ],
    expected: [["Design"], ["Finance"], ["Support"]],
    ordered: true,
    hints: [
      "Join, group by department, then filter the groups.",
      "having avg(s.salary) > 55000",
      "Group by the department, not by person.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "same-city-pairs",
    title: "Pairs from one city",
    difficulty: "hard",
    tags: ["self join"],
    text: [
      "List every pair of students from the same city as two names, the alphabetically earlier first. Each pair once. Order by the first name, then the second.",
    ],
    expected: [
      ["Arjun", "Divya"],
      ["Arjun", "Ravi"],
      ["Asha", "Meena"],
      ["Asha", "Sneha"],
      ["Divya", "Ravi"],
      ["Imran", "Karan"],
      ["Imran", "Pooja"],
      ["Karan", "Pooja"],
      ["Meena", "Sneha"],
    ],
    ordered: true,
    hints: [
      "Join the table to itself.",
      "Match the cities: a.city = b.city.",
      "a.name < b.name stops a pair appearing twice and a student pairing with themselves.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "same-dept-as-one",
    title: "Same department as student 1",
    difficulty: "medium",
    tags: ["subquery"],
    text: [
      "List the names of the other students in the same department as the student with id 1, in alphabetical order.",
    ],
    expected: [["Divya"], ["Pooja"], ["Ravi"]],
    ordered: true,
    hints: [
      "First find student 1's department with a small query.",
      "Use it in where dept = (...).",
      "Leave student 1 out with id <> 1.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "name-contains",
    title: "Names containing 'an'",
    difficulty: "easy",
    tags: ["like", "order by"],
    text: [
      "List the names that contain the letters `an` anywhere, upper or lower case, in alphabetical order. Use `ilike`.",
    ],
    expected: [["Imran"], ["Karan"]],
    ordered: true,
    hints: [
      "like cares about capitals; ilike doesn't.",
      "% on both sides means 'anywhere'.",
      "name ilike '%an%'",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "names-by-city",
    title: "Names in one cell",
    difficulty: "medium",
    tags: ["group by", "strings"],
    text: [
      "For each city give the city and its students' names joined by `, ` in alphabetical order, as one text. Order by city.",
    ],
    expected: [
      ["Chennai", "Arjun, Divya, Ravi"],
      ["Delhi", "Imran, Karan, Pooja"],
      ["Pune", "Asha, Meena, Sneha"],
    ],
    ordered: true,
    hints: [
      "string_agg joins the values of a group into text.",
      "string_agg(name, ', ' order by name)",
      "Group by city.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "rounded-average",
    title: "Whole-number averages",
    difficulty: "easy",
    tags: ["avg", "group by"],
    text: [
      "For each department give the department and its average marks rounded to a whole number. Order by department.",
    ],
    expected: [
      ["CSE", 86],
      ["ECE", 79],
      ["MECH", 64],
    ],
    ordered: true,
    hints: [
      "avg may give decimals.",
      "round(x) rounds to the nearest whole number.",
      "round(avg(marks))",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "max-per-dept-name",
    title: "Highest salary per department",
    difficulty: "easy",
    tags: ["join", "max"],
    text: [
      "For each department that has staff, give its name and its highest salary. Order by department name.",
    ],
    expected: [
      ["Design", 90000],
      ["Finance", 80000],
      ["Support", 65000],
    ],
    ordered: true,
    hints: [
      "Join, then group by department.",
      "max(s.salary) inside each group.",
      "An inner join leaves out empty departments.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "above-dept-average-name",
    title: "Above their department's average",
    difficulty: "medium",
    tags: ["correlated subquery"],
    text: [
      "List the names of staff who earn more than the average of their own department, in alphabetical order.",
    ],
    expected: [["Asha"], ["Dev"], ["Esha"]],
    ordered: true,
    hints: [
      "The average belongs to the person's department.",
      "Correlate the subquery on dept_id.",
      "salary > (select avg(salary) from staff where dept_id = s.dept_id)",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "big-cities",
    title: "Cities with several customers",
    difficulty: "easy",
    tags: ["group by", "having"],
    text: ["List the cities that have more than one customer, in alphabetical order."],
    expected: [["Mumbai"]],
    ordered: true,
    hints: ["Group the customers by city.", "Keep groups bigger than one.", "having count(*) > 1"],
  }),
  sqlTask({
    ...campus,
    slug: "percent-passed",
    title: "Percent who passed",
    difficulty: "hard",
    tags: ["count", "case"],
    text: [
      "Pass marks are 60. Give the percentage of all students (those with missing marks count as not passed) who passed, rounded to a whole number, as one value.",
    ],
    expected: [[78]],
    hints: [
      "Count the passers and divide by everyone.",
      "count(*) filter (where marks >= 60) counts only matching rows.",
      "Multiply by 100.0 first so the division isn't whole-number.",
    ],
  }),
  sqlTask({
    ...campus,
    slug: "filter-counts",
    title: "Total and high scorers",
    difficulty: "medium",
    tags: ["count", "group by"],
    text: [
      "For each department give the department, how many students it has (`total`), and how many scored 80 or more (`high`). Order by department.",
    ],
    expected: [
      ["CSE", 4, 2],
      ["ECE", 3, 2],
      ["MECH", 2, 0],
    ],
    ordered: true,
    hints: [
      "Two counts, two different rules.",
      "filter (where ...) limits one aggregate without touching the other.",
      "count(*) filter (where marks >= 80)",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "days-to-next",
    title: "Days until the next order",
    difficulty: "hard",
    tags: ["window functions", "dates"],
    text: [
      "For each order that has a later order by the same customer, give the order id and how many days pass until that next order. Order by order id.",
    ],
    expected: [
      [1, 36],
      [2, 38],
      [4, 14],
    ],
    ordered: true,
    hints: [
      "lead looks at the next row of the same group.",
      "lead(placed_on) over (partition by customer_id order by placed_on, id)",
      "The last order of each customer has no next: filter it out in an outer query.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "two-months",
    title: "Ordered in different months",
    difficulty: "hard",
    tags: ["group by", "dates"],
    text: [
      "List the customer ids who placed orders in at least two different months (the same month of different years counts as different). Order by id.",
    ],
    expected: [[1]],
    ordered: true,
    hints: [
      "date_trunc('month', date) turns a date into the first day of its month.",
      "Count the distinct months for each customer.",
      "having count(distinct date_trunc('month', placed_on)) >= 2",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "by-domain",
    title: "Contacts by email provider",
    difficulty: "medium",
    tags: ["group by", "strings"],
    text: [
      "Give each email domain (the part after `@`) and how many contacts use it. Most first; ties alphabetical.",
    ],
    expected: [
      ["mail.in", 5],
      ["sky.in", 2],
    ],
    ordered: true,
    hints: [
      "split_part cuts text at a separator.",
      "split_part(email, '@', 2) is the part after the @.",
      "Group by that expression (or its alias).",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "longest-email",
    title: "Longest email",
    difficulty: "easy",
    tags: ["strings", "order by"],
    text: ["Give the id of the contact whose email is the longest. If two tie, the smaller id."],
    expected: [[2]],
    hints: [
      "length() measures text.",
      "Sort by length, longest first.",
      "limit 1 keeps the winner.",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "full-names",
    title: "Names with a surname",
    difficulty: "easy",
    tags: ["like", "order by"],
    text: [
      "List the ids of contacts whose name has a space in it (a first name and a surname), in id order.",
    ],
    expected: [[3], [5], [6]],
    ordered: true,
    hints: [
      "A space is just a character.",
      "like '% %' means: anything, a space, anything.",
      "select id from contacts where name like '% %'",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "copies-of-each",
    title: "Who shares an email",
    difficulty: "medium",
    tags: ["window functions", "count"],
    text: [
      "For every contact give the id and how many contacts (including itself) have the same email. Order by id.",
    ],
    expected: [
      [1, 3],
      [2, 2],
      [3, 3],
      [4, 1],
      [5, 2],
      [6, 3],
      [7, 1],
    ],
    ordered: true,
    hints: [
      "You want a count without collapsing the rows.",
      "That's a window function.",
      "count(*) over (partition by email)",
    ],
  }),
  sqlTask({
    ...contacts,
    slug: "latest-per-email",
    title: "Newest contact per email",
    difficulty: "easy",
    tags: ["max", "group by"],
    text: ["For each email give the email and the largest id that uses it. Order by email."],
    expected: [
      ["aarav@mail.in", 6],
      ["bhavna@mail.in", 5],
      ["chirag@sky.in", 4],
      ["divya@sky.in", 7],
    ],
    ordered: true,
    hints: [
      "One row per email means group by email.",
      "max(id) is the newest.",
      "select email, max(id) from contacts group by email",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "months-active",
    title: "Active months for everyone",
    difficulty: "medium",
    tags: ["left join", "count"],
    text: [
      "For every member give the name and the number of months they logged in (0 for none). Most first; ties alphabetical.",
    ],
    expected: [
      ["Aditi", 4],
      ["Charu", 3],
      ["Bharat", 2],
      ["Deep", 0],
    ],
    ordered: true,
    hints: [
      "Left join keeps members with no logins.",
      "count(l.month) skips the NULLs of a missing login.",
      "Group by the member.",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "first-month",
    title: "Joined in month",
    difficulty: "easy",
    tags: ["min", "group by"],
    text: [
      "For each member who logged in at least once, give the name and their earliest month. Order by name.",
    ],
    expected: [
      ["Aditi", 1],
      ["Bharat", 1],
      ["Charu", 2],
    ],
    ordered: true,
    hints: [
      "Join, group by member.",
      "min(l.month)",
      "An inner join drops members who never logged in.",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "missed-month-two",
    title: "Here in month 1, gone in month 2",
    difficulty: "medium",
    tags: ["subquery"],
    text: [
      "List the names of members who logged in during month 1 but not during month 2, in alphabetical order.",
    ],
    expected: [["Bharat"]],
    ordered: true,
    hints: [
      "Two questions about each member.",
      "exists for month 1, not exists for month 2.",
      "Put both in the where.",
    ],
  }),
  sqlTask({
    ...logins,
    slug: "both-months",
    title: "Back in month two",
    difficulty: "medium",
    tags: ["group by", "having"],
    text: [
      "List the names of members who logged in during both month 1 and month 2, in alphabetical order.",
    ],
    expected: [["Aditi"]],
    ordered: true,
    hints: [
      "Keep only the logins of months 1 and 2.",
      "Count the distinct months for each member.",
      "Keep members with both: count = 2.",
    ],
  }),
  sqlTask({
    ...shop,
    slug: "second-order",
    title: "The second order",
    difficulty: "hard",
    tags: ["window functions"],
    text: [
      "For each customer who has at least two orders, give the customer id and the amount of their second order (by date, then id). Order by customer id.",
    ],
    expected: [
      [1, 1200],
      [3, 200],
    ],
    ordered: true,
    hints: [
      "Number each customer's orders.",
      "row_number() over (partition by customer_id order by placed_on, id)",
      "Keep number 2.",
    ],
  }),
  sqlTask({
    ...dept,
    slug: "dept-share",
    title: "Share of the payroll",
    difficulty: "hard",
    tags: ["join", "sum"],
    text: [
      "For each department with staff, give its name and its share of the whole payroll as a percentage rounded to a whole number. Order by department name.",
    ],
    expected: [
      ["Design", 38],
      ["Finance", 19],
      ["Support", 43],
    ],
    ordered: true,
    hints: [
      "You need each department's total and the grand total.",
      "The grand total is a scalar subquery.",
      "100.0 * sum(s.salary) / (select sum(salary) from staff)",
    ],
  }),
  sqlTask({
    ...staff,
    slug: "mid-earners",
    title: "In the middle",
    difficulty: "medium",
    tags: ["where", "order by"],
    text: [
      "List the names of employees who earn between 60000 and 100000 (both included), in alphabetical order.",
    ],
    expected: [["Farah"], ["Nisha"], ["Rahul"], ["Tenzin"], ["Vikram"]],
    ordered: true,
    hints: ["between includes both ends.", "salary between 60000 and 100000", "Sort by name."],
  }),
  sqlTask({
    ...campus,
    slug: "highest-in-city",
    title: "Best student of a city",
    difficulty: "medium",
    tags: ["window functions", "rank"],
    text: [
      "For each city with marks recorded, give the city and the name of its best scorer. If two tie, list both. Order by city, then name.",
    ],
    expected: [
      ["Chennai", "Arjun"],
      ["Delhi", "Karan"],
      ["Pune", "Asha"],
    ],
    ordered: true,
    hints: [
      "Rank students inside each city.",
      "rank() keeps ties together.",
      "Keep rank 1 and leave out missing marks.",
    ],
  }),
];
