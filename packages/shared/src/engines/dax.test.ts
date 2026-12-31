import { describe, expect, it } from "vitest";
import { evaluate, type DaxCell, type DaxModel } from "./dax.js";
import { runEngine } from "./judge.js";

const days = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(from) + i * 86_400_000).toISOString().slice(0, 10),
  );
const model: DaxModel = {
  tables: {
    Sales: {
      columns: ["Date", "ProductID", "Units", "Price"],
      rows: [
        ["2025-01-10", 1, 2, 100],
        ["2025-02-10", 2, 1, 50],
        ["2025-12-31", 1, 1, 100],
        ["2026-01-15", 1, 3, 100],
        ["2026-02-01", 2, 4, 50],
        ["2026-02-20", 3, 1, 900],
      ],
    },
    Products: {
      columns: ["ProductID", "Name", "Category"],
      rows: [
        [1, "Tea", "Food"],
        [2, "Rice", "Food"],
        [3, "Lamp", "Home"],
        [4, "Rug", "Home"],
      ],
    },
    Dates: {
      columns: ["Date", "Year", "Month"],
      rows: days("2025-01-01", 730).map((d): DaxCell[] => [
        d,
        Number(d.slice(0, 4)),
        Number(d.slice(5, 7)),
      ]),
    },
  },
  relations: [
    { from: ["Sales", "ProductID"], to: ["Products", "ProductID"] },
    { from: ["Sales", "Date"], to: ["Dates", "Date"] },
  ],
};
const BASE = "Total = SUMX(Sales, Sales[Units] * Sales[Price])\n";
const by = (measure: string, ...columns: [string, string][]) => {
  const { rows, total } = evaluate(model, `${BASE}Answer = ${measure}`, {
    by: columns,
    measures: ["Answer"],
  });
  return columns.length
    ? Object.fromEntries(rows.map((row) => [row.keys.join(" "), row.values[0]]))
    : total.values[0];
};
const CATEGORY: [string, string] = ["Products", "Category"];
const NAME: [string, string] = ["Products", "Name"];
const YEAR: [string, string] = ["Dates", "Year"];
const MONTH: [string, string] = ["Dates", "Month"];

describe("measures", () => {
  it("adds up, row by row and in a report", () => {
    expect(by("SUM(Sales[Units])")).toBe(12);
    expect(by("[Total]", CATEGORY)).toEqual({ Food: 850, Home: 900 });
    expect(by("COUNTROWS(Products)", CATEGORY)).toEqual({ Food: 2, Home: 2 });
    expect(by("AVERAGE(Sales[Price])")).toBeCloseTo(1300 / 6);
    expect(by("DISTINCTCOUNT(Sales[ProductID])", YEAR)).toEqual({ "2025": 2, "2026": 3 });
  });

  it("lets a filter reach the many side, never the one side", () => {
    // A category filters sales; a product still counts though nobody bought it.
    expect(by("COUNTROWS(Sales)", NAME)).toEqual({ Lamp: 1, Rice: 2, Tea: 3 });
    expect(by("COUNTROWS(Products)", NAME)).toEqual({ Lamp: 1, Rice: 1, Rug: 1, Tea: 1 });
  });

  it("changes the filters with CALCULATE", () => {
    expect(by('CALCULATE([Total], Products[Category] = "Food")', CATEGORY)).toEqual({
      Food: 850,
      Home: 850,
    });
    expect(by('CALCULATE([Total], KEEPFILTERS(Products[Category] = "Food"))', CATEGORY)).toEqual({
      Food: 850,
    });
    expect(by("DIVIDE([Total], CALCULATE([Total], ALL(Products)))", CATEGORY)).toEqual({
      Food: 850 / 1750,
      Home: 900 / 1750,
    });
    expect(by("CALCULATE([Total], ALL(Sales))", CATEGORY)).toEqual({ Food: 1750, Home: 1750 });
    expect(
      by("CALCULATE([Total], ALLEXCEPT(Products, Products[Category]))", CATEGORY, NAME),
    ).toMatchObject({ "Food Tea": 850, "Home Rug": 900 });
    expect(by("CALCULATE([Total], FILTER(Sales, Sales[Units] > 2))")).toBe(500);
    expect(by('CALCULATE([Total], Products[Name] IN {"Tea", "Lamp"})')).toBe(1500);
  });

  it("turns a row into a filter when a measure is called in a loop", () => {
    expect(by("MAXX(VALUES(Products[Name]), [Total])")).toBe(900);
    expect(by("SUMX(Products, CALCULATE(SUM(Sales[Units])))")).toBe(12);
    // Without CALCULATE every row sees the same total.
    expect(by("SUMX(Products, SUM(Sales[Units]))")).toBe(48);
    expect(by("COUNTROWS(FILTER(VALUES(Products[Name]), [Total] > 500))")).toBe(2);
  });

  it("ranks, and picks the top", () => {
    expect(by("RANKX(ALL(Products[Name]), [Total])", NAME)).toEqual({
      Lamp: 1,
      Tea: 2,
      Rice: 3,
      Rug: 4,
    });
    expect(by("CALCULATE([Total], TOPN(1, ALL(Products[Name]), [Total]))")).toBe(900);
  });

  it("compares with other dates", () => {
    expect(by("CALCULATE([Total], SAMEPERIODLASTYEAR(Dates[Date]))", YEAR)).toEqual({
      "2026": 350,
    });
    expect(by("TOTALYTD([Total], Dates[Date])", YEAR, MONTH)).toMatchObject({
      "2025 1": 200,
      "2025 2": 250,
      "2025 11": 250,
      "2025 12": 350,
      "2026 2": 1400,
    });
    expect(by("CALCULATE([Total], DATEADD(Dates[Date], -1, MONTH))", YEAR, MONTH)).toEqual({
      "2025 2": 200,
      "2025 3": 50,
      "2026 1": 100,
      "2026 2": 300,
      "2026 3": 1100,
    });
  });

  it("counts in days", () => {
    expect(
      by(
        "\n  VAR last = MAX(Dates[Date])\n  RETURN CALCULATE([Total], FILTER(ALL(Dates), Dates[Date] <= last && Dates[Date] > last - 31))",
        YEAR,
        MONTH,
      ),
    ).toMatchObject({ "2025 12": 100, "2026 1": 300, "2026 2": 1100 });
    expect(by("MAX(Dates[Date]) - MIN(Dates[Date])", YEAR)).toEqual({ "2025": 364, "2026": 364 });
  });

  it("reads VAR, SWITCH, IF and RELATED", () => {
    expect(
      by(
        "\n  VAR all = CALCULATE([Total], ALL(Products))\n  VAR mine = [Total]\n  RETURN ROUND(DIVIDE(mine, all) * 100, 1)",
        CATEGORY,
      ),
    ).toEqual({ Food: 48.6, Home: 51.4 });
    expect(by('SWITCH(TRUE(), [Total] > 870, "big", "small")', CATEGORY)).toEqual({
      Food: "small",
      Home: "big",
    });
    expect(by('SUMX(Sales, IF(RELATED(Products[Category]) = "Food", Sales[Units], 0))')).toBe(11);
  });

  it("says what is wrong", () => {
    expect(by("Sales[Units]")).toMatchObject({ error: expect.stringMatching(/whole column/) });
    expect(by("SUM(Sales[Nope])")).toMatchObject({ error: "Sales has no column Nope" });
    expect(by("SUM(Sales[Units]")).toMatchObject({
      error: expect.stringMatching(/“\)” is missing/),
    });
    expect(by("1 / 0")).toMatchObject({ error: expect.stringMatching(/DIVIDE/) });
  });
});

describe("a report that can't be drawn", () => {
  it("says which table or column of the “by” line is missing", () => {
    const run = (by: string) =>
      runEngine({ "measures.dax": `-- by ${by}\nTotal = SUM(Sales[Amount])\n` }, [], "dax")
        .problems;
    expect(run("Products[Category]")).toEqual([]);
    expect(run("Products[Name]")).toEqual(["Products has no column Name"]);
    expect(run("Shops[City]")).toEqual(["There's no table called Shops"]);
  });
});
