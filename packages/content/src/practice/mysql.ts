import type { Block, Check, Task } from "@witness/shared";
import { practiceId, practiceModule } from "./build.js";
import { MYSQL_FIXES } from "./mysql-fixes.js";
import { pgPractice } from "./postgres.js";
import { pgPractice2 } from "./postgres-2.js";
import { pgPractice3 } from "./postgres-3.js";

/** PostgreSQL's way of writing a column type, in MySQL's. The rows and queries are the same. */
export const forMysql = (sql: string): string => sql.replace(/\binteger\b/gi, "int");

const swap = (text: string, pairs: [string, string][]) =>
  pairs.reduce((out, [from, to]) => out.split(from).join(to), text);

const slugOf = (id: string) => id.replace(/^p-pg-/, "");

const convertCheck = (check: Check): Check =>
  check.kind === "sql" && check.setup ? { ...check, setup: forMysql(check.setup) } : check;

/**
 * MySQL practice: the same questions as the PostgreSQL bank, over the same small databases. Most
 * are answered the same way in both; the ones that rely on PostgreSQL's own functions (dates as
 * text, string joining, `ilike`) are re-written here with MySQL's, and every problem is checked
 * against a real MySQL server by the tests.
 */
export const mysqlPractice: Task[] = [...pgPractice, ...pgPractice2, ...pgPractice3].map(
  (task): Task => {
    const slug = slugOf(task.id);
    const fix = MYSQL_FIXES[slug];
    const statement: Block[] = task.statement.map((block) =>
      block.type === "p" && fix?.text ? { ...block, text: swap(block.text, fix.text) } : block,
    );
    return {
      ...task,
      id: practiceId("mysql", slug),
      moduleId: practiceModule("mysql"),
      language: "mysql",
      statement,
      visibleChecks: task.visibleChecks.map(convertCheck),
      hints: fix?.hints ?? task.hints,
    };
  },
);
