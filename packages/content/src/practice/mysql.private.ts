import type { TaskPrivate } from "@witness/shared";
import { practiceId } from "./build.js";
import { forMysql } from "./mysql.js";
import { MYSQL_FIXES } from "./mysql-fixes.js";
import { pgPracticePrivate } from "./postgres.private.js";
import { pgPractice2Private } from "./postgres-2.private.js";
import { pgPractice3Private } from "./postgres-3.private.js";

/** Mistakes that name PostgreSQL's behaviour, in MySQL's words. */
const REWORDED: Record<string, string> = {
  "Writing CSE in double quotes, which PostgreSQL reads as a column name":
    "Writing CSE without single quotes, which MySQL reads as a column name",
  "Writing Pune without quotes, which PostgreSQL reads as a column name":
    "Writing Pune without quotes, which MySQL reads as a column name",
  "Leaving the NULL row in: PostgreSQL sorts NULL first when sorting descending":
    "Leaving the NULL row in the results, because nothing asked for it to be left out",
};

/** Server only: the MySQL bank's hidden tests and reference answers (see `mysql.ts`). */
export const mysqlPracticePrivate: Record<string, TaskPrivate> = Object.fromEntries(
  Object.entries({ ...pgPracticePrivate, ...pgPractice2Private, ...pgPractice3Private }).map(
    ([id, secret]) => {
      const slug = id.replace(/^p-pg-/, "");
      const fix = MYSQL_FIXES[slug];
      const mistakes = (fix?.mistakes ?? secret.commonMistakes).map(
        (text) => REWORDED[text] ?? text,
      );
      return [
        practiceId("mysql", slug),
        {
          hiddenChecks: secret.hiddenChecks.map((check) =>
            check.kind === "sql" && check.setup
              ? { ...check, setup: forMysql(check.setup) }
              : check,
          ),
          solution: fix ? { "answer.sql": fix.solution } : secret.solution,
          commonMistakes: mistakes,
        } satisfies TaskPrivate,
      ];
    },
  ),
);
