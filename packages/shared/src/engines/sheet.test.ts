import { describe, expect, it } from "vitest";
import {
  formatNumber,
  moveFormula,
  readWork,
  serialOf,
  sheetFrom,
  showCell,
  workOut,
} from "./sheet.js";

const data = sheetFrom(`
Item | City | Units | Price | Date
Tea | Pune | 10 | 40 | 2026-01-31
Lamp | Delhi | 2 | 450 | 2026-02-10
Chair | Pune | 1 | 1900 | 2026-02-28
Pen | Mumbai | 100 | 5 | 2026-03-02
Tea | Delhi | 5 | 42 | 2026-03-15
`);
const ask = (formula: string, more: Record<string, string> = {}) =>
  showCell(workOut({ ...data, ...more, H1: formula }).cells[0]?.[7]);

describe("the spreadsheet", () => {
  it.each([
    ["=SUM(C2:C6)", "118"],
    ["=1+2*3^2", "19"],
    ["=-2^2", "4"],
    ["=10%*50", "5"],
    ['="a"&1+1', "a2"],
    ["=1/0", "#DIV/0!"],
    ['=SUMIFS(C2:C6,B2:B6,"Pune")', "11"],
    ['=SUMIFS(C2:C6,A2:A6,"T*",D2:D6,">40")', "5"],
    ['=COUNTIF(D2:D6,">=42")', "3"],
    ['=AVERAGEIF(B2:B6,"Delhi",D2:D6)', "246"],
    ["=SUMPRODUCT(C2:C6,D2:D6)", "3910"],
    ['=SUMPRODUCT((B2:B6="Pune")*C2:C6)', "11"],
    ['=VLOOKUP("Chair",A2:D6,4,FALSE)', "1900"],
    ['=VLOOKUP("Sofa",A2:D6,4,FALSE)', "#N/A"],
    ['=IFERROR(VLOOKUP("Sofa",A2:D6,4,FALSE),"none")', "none"],
    ['=XLOOKUP("Tea",A2:A6,C2:C6,0,0,-1)', "5"],
    ["=INDEX(A2:A6,MATCH(MAX(D2:D6),D2:D6,0))", "Chair"],
    ['=IF(AND(C2>5,B2="pune"),"yes","no")', "yes"],
    ['=IFS(C2>50,"a",C2>5,"b",TRUE,"c")', "b"],
    ['=TEXTJOIN(", ",TRUE,UNIQUE(A2:A6))', "Tea, Lamp, Chair, Pen"],
    ["=ROUND(2.345,2)", "2.35"],
    ['=TEXT(1234567.891,"#,##0.00")', "1,234,567.89"],
    ['=TEXT(E2,"mmm yyyy")', "Jan 2026"],
    ["=DAY(EDATE(E2,1))", "28"],
    ["=MONTH(EOMONTH(E2,0))", "1"],
    ["=NETWORKDAYS(DATE(2026,3,2),DATE(2026,3,8))", "5"],
    ['=DATEDIF(DATE(2024,5,20),DATE(2026,5,19),"Y")', "1"],
    ["=MEDIAN(C2:C6)", "5"],
    ["=LARGE(D2:D6,2)", "450"],
    ["=RANK(D3,D2:D6)", "2"],
    ["=LET(x,2,y,x*3,x+y)", "8"],
    ['=SUM(FILTER(C2:C6,B2:B6="Delhi"))', "7"],
    ['=PROPER("asha RAO-nair")', "Asha Rao-Nair"],
    ['=TRIM("  a   b ")', "a b"],
    ["=ROUND(PMT(0.01,12,-1000),2)", "88.85"],
    ["=SUMPRODUCT(1/COUNTIFS(B2:B6,B2:B6))", "3"],
    ["=SUMPRODUCT((MONTH(E2:E6)=3)*C2:C6)", "105"],
    ["=SUM(XLOOKUP(A2:A3,A2:A6,C2:C6))", "12"],
    ["=NOPE(1)", "#NAME?"],
    ["=SUM(A2:A6)", "0"],
    ["=A2+1", "#VALUE!"],
  ])("works out %s", (formula, want) => expect(ask(formula)).toBe(want));

  it("spills an array and lets other cells read it", () => {
    const { cells } = workOut({ ...data, G1: "=UNIQUE(B2:B6)", H1: "=COUNTA(G1:G3)", H2: "=G2" });
    expect(cells.slice(0, 3).map((row) => row[6])).toEqual(["Pune", "Delhi", "Mumbai"]);
    expect([cells[0]?.[7], cells[1]?.[7]]).toEqual([3, "Delhi"]);
    expect(showCell(workOut({ ...data, G1: "=UNIQUE(B2:B6)", G2: "taken" }).cells[0]?.[6])).toBe(
      "#SPILL!",
    );
  });

  it("names a circle instead of looping", () => {
    expect(showCell(workOut({ A1: "=B1", B1: "=A1" }).cells[0]?.[0])).toBe("#CIRC!");
  });

  it("copies a formula down the way dragging does", () => {
    expect(moveFormula('=B2*$C$1+C$2&"B2"', 2, 1)).toBe('=C4*$C$1+D$2&"B2"');
    const { cells } = readWork("# totals\nF2:F4: =C2*D2\nG1 = SUM(F2:F4)");
    expect(cells).toEqual({ F2: "=C2*D2", F3: "=C3*D3", F4: "=C4*D4", G1: "=SUM(F2:F4)" });
    expect(readWork("hello").problems[0]).toMatch(/^Line 1/);
  });

  it("writes numbers and dates in the usual formats", () => {
    expect(formatNumber(0.1234, "0.0%")).toBe("12.3%");
    expect(formatNumber(serialOf(2026, 4, 5), "dd-mmm-yy")).toBe("05-Apr-26");
    expect(formatNumber(-1500, "₹#,##0")).toBe("-₹1,500");
  });

  it("says in words what is wrong with a formula", () => {
    expect(workOut({ A1: "=SUM(1,2" }).problems["A1"]).toMatch(/“\)” is missing/);
    expect(workOut({ A1: "=1+*2" }).problems["A1"]).toMatch(/can't stand here/);
  });
});
