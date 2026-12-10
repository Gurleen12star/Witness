/**
 * The PostgreSQL problems whose answer or wording needs MySQL's own functions. The rest carry over
 * unchanged. `text` swaps wording in the problem; `hints` replace the three hints.
 */
export type MysqlFix = {
  text?: [string, string][];
  hints?: [string, string, string];
  solution: string;
  mistakes: string[];
};

export const MYSQL_FIXES: Record<string, MysqlFix> = {
  "top-three": {
    hints: [
      "Sort, then keep only the first three rows.",
      "A student with no marks has to be left out before you cut the list.",
      "where marks is not null order by marks desc, name limit 3.",
    ],
    solution:
      "select name from students where marks is not null order by marks desc, name limit 3;\n",
    mistakes: [
      "Forgetting the null test, so a class with fewer than three marks lists a student without any",
    ],
  },
  "monthly-sales": {
    hints: [
      "Turn each date into its month first.",
      "date_format(placed_on, '%Y-%m') gives the month as text.",
      "Group by that, sum, and order.",
    ],
    solution:
      "select date_format(placed_on, '%Y-%m') as month, sum(amount) as total from orders group by month order by month;\n",
    mistakes: ["Grouping by placed_on, which gives one row per day"],
  },
  "first-order": {
    hints: [
      "The earliest date is the min.",
      "min(o.placed_on) per customer.",
      "date_format(..., '%Y-%m-%d') shows it as text.",
    ],
    solution:
      "select c.name, date_format(min(o.placed_on), '%Y-%m-%d') as first from customers c join orders o on o.customer_id = c.id group by c.id, c.name order by min(o.placed_on), c.name;\n",
    mistakes: ["max instead of min"],
  },
  "previous-order": {
    hints: [
      "lag looks at the row before.",
      "Partition by customer so it doesn't look at someone else's order.",
      "amount - lag(amount) over (partition by customer_id order by placed_on)",
    ],
    solution:
      "select id, customer_id, amount - lag(amount) over (partition by customer_id order by placed_on) as difference from orders order by customer_id, placed_on;\n",
    mistakes: ["Leaving out partition by, so it compares with another customer"],
  },
  "name-and-city": {
    hints: [
      "concat joins text.",
      "concat(name, ' (', city, ')')",
      "Remember the spaces inside the quotes.",
    ],
    solution: "select concat(name, ' (', city, ')') as label from students order by name;\n",
    mistakes: [
      "Using || to join text: in MySQL it means OR",
      "Forgetting the space before the bracket",
    ],
  },
  "order-span": {
    hints: [
      "datediff gives the days between two dates.",
      "datediff(max(placed_on), min(placed_on)) per customer.",
      "having count(*) >= 2 leaves out one-order customers.",
    ],
    solution:
      "select customer_id, datediff(max(placed_on), min(placed_on)) as days from orders group by customer_id having count(*) >= 2 order by customer_id;\n",
    mistakes: ["Giving datediff the dates in the wrong order, which gives a negative number"],
  },
  "weekend-orders": {
    hints: [
      "dayofweek gives the day of the week of a date.",
      "dayofweek(placed_on): Sunday is 1, Saturday is 7.",
      "where ... in (1, 7)",
    ],
    solution: "select id from orders where dayofweek(placed_on) in (1, 7) order by id;\n",
    mistakes: ["Counting from Monday as 1"],
  },
  "name-contains": {
    text: [["Use `ilike`.", "Use `like`: in MySQL it ignores capitals."]],
    hints: [
      "like with the usual collation ignores capitals.",
      "% on both sides means 'anywhere'.",
      "name like '%an%'",
    ],
    solution: "select name from students where name like '%an%' order by name;\n",
    mistakes: ["Using = instead of like"],
  },
  "names-by-city": {
    hints: [
      "group_concat joins the values of a group into text.",
      "group_concat(name order by name separator ', ')",
      "Group by city.",
    ],
    solution:
      "select city, group_concat(name order by name separator ', ') as names from students group by city order by city;\n",
    mistakes: ["Leaving out the order inside group_concat"],
  },
  "percent-passed": {
    hints: [
      "Count the passers and divide by everyone.",
      "sum(marks >= 60) adds up 1 for each student who passed.",
      "Multiply by 100.0 first so the division isn't whole-number.",
    ],
    solution: "select round(100.0 * sum(marks >= 60) / count(*)) as percent from students;\n",
    mistakes: ["Dividing in the wrong order, which gives 0 or a fraction"],
  },
  "filter-counts": {
    hints: [
      "Two counts, two different rules.",
      "count(case when ... then 1 end) counts only the rows that match.",
      "count(case when marks >= 80 then 1 end)",
    ],
    solution:
      "select dept, count(*) as total, count(case when marks >= 80 then 1 end) as high from students group by dept order by dept;\n",
    mistakes: ["Using where marks >= 80, which hides the total"],
  },
  "days-to-next": {
    hints: [
      "lead looks at the next row of the same group.",
      "datediff(lead(placed_on) over (partition by customer_id order by placed_on, id), placed_on)",
      "The last order of each customer has no next: filter it out in an outer query.",
    ],
    solution:
      "select id, days from (select id, datediff(lead(placed_on) over (partition by customer_id order by placed_on, id), placed_on) as days from orders) t where days is not null order by id;\n",
    mistakes: ["Looking at the next row of the whole table"],
  },
  "two-months": {
    hints: [
      "date_format(date, '%Y-%m') turns a date into its year and month.",
      "Count the distinct months for each customer.",
      "having count(distinct date_format(placed_on, '%Y-%m')) >= 2",
    ],
    solution:
      "select customer_id from orders group by customer_id having count(distinct date_format(placed_on, '%Y-%m')) >= 2 order by customer_id;\n",
    mistakes: ["Comparing only the month number, which merges January of two years"],
  },
  "by-domain": {
    hints: [
      "substring_index cuts text at a separator.",
      "substring_index(email, '@', -1) is the part after the last @.",
      "Group by that expression (or its alias).",
    ],
    solution:
      "select substring_index(email, '@', -1) as domain, count(*) as people from contacts group by domain order by people desc, domain;\n",
    mistakes: ["Counting characters instead of splitting"],
  },
};
