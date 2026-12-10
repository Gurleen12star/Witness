import type { Check } from "@witness/shared";
import { judgeSql } from "@witness/shared";
import { afterAll, describe, expect, it } from "vitest";
import { runMysql, stopMysql } from "./mysql.js";

type SqlCheck = Extract<Check, { kind: "sql" }>;
const check = (rows: SqlCheck["rows"], extra: Partial<SqlCheck> = {}): SqlCheck => ({
  kind: "sql",
  label: "rows",
  rows,
  ...extra,
});

describe("MySQL tasks", () => {
  afterAll(() => stopMysql());

  it("runs a student's script against real MySQL", async () => {
    const wanted = check(
      [
        ["Asha", 91],
        ["Ravi", 78],
      ],
      { ordered: true },
    );
    const [outcome] = await runMysql(
      {
        "answer.sql":
          "create table s (name varchar(20), marks int);\ninsert into s values ('Asha', 91), ('Ravi', 78);\nselect name, marks from s order by marks desc;",
      },
      [wanted],
    );
    expect(outcome?.ok).toBe(true);
    expect(judgeSql(wanted, outcome ?? { ok: false, error: "none" }).passed).toBe(true);
  }, 90_000);

  it("keeps submissions apart and reports a mistake in MySQL's words", async () => {
    const [first] = await runMysql(
      { "answer.sql": "create table t (a int); select count(*) from t;" },
      [check([[0]])],
    );
    expect(first?.ok).toBe(true);
    const [again] = await runMysql({ "answer.sql": "select count(*) from t;" }, [check([[0]])]);
    expect(again?.ok).toBe(false);
    const [broken] = await runMysql({ "answer.sql": "selct 1;" }, [check([[1]])]);
    expect(broken?.ok).toBe(false);
  }, 30_000);

  it("runs a check's own setup and query", async () => {
    const wanted = check([[2]], {
      setup: "create table n (v int); insert into n values (1),(2);",
      query: "select max(v) from n;",
    });
    const [outcome] = await runMysql({ "answer.sql": "" }, [wanted]);
    expect(outcome?.ok).toBe(true);
    expect(judgeSql(wanted, outcome ?? { ok: false, error: "none" }).passed).toBe(true);
  }, 30_000);
});
