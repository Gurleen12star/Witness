import { describe, expect, it } from "vitest";
import { getInterviewList, INTERVIEW, interviewCompanies } from "./interview.js";
import { getPracticeEntry } from "./practice/index.js";

describe("the interview lists", () => {
  it("has three lists of exactly fifty problems", () => {
    expect(INTERVIEW.map((list) => list.id)).toEqual(["product", "service", "placement"]);
    for (const list of INTERVIEW) expect(list.items, list.id).toHaveLength(50);
  });

  it("only points at problems that exist, once each per list", () => {
    for (const list of INTERVIEW) {
      const ids = list.items.map((item) => item.id);
      expect(new Set(ids).size, list.id).toBe(ids.length);
      for (const id of ids) expect(getPracticeEntry(id), `${list.id}: ${id}`).toBeDefined();
      expect(list.items.map((item) => item.number)).toEqual(ids.map((_, index) => index + 1));
    }
  });

  it("names a company only with a public https source", () => {
    for (const list of INTERVIEW)
      for (const item of list.items)
        for (const report of item.reports) {
          expect(report.company.length).toBeGreaterThan(1);
          expect(report.source.url, item.id).toMatch(/^https:\/\//);
          expect(report.source.label.length).toBeGreaterThan(5);
        }
  });

  it("lists the companies of a list, most reported first", () => {
    const product = getInterviewList("product");
    expect(product).toBeDefined();
    const companies = interviewCompanies(product!);
    expect(companies.length).toBeGreaterThan(3);
    for (let i = 1; i < companies.length; i++)
      expect(companies[i - 1]!.count).toBeGreaterThanOrEqual(companies[i]!.count);
    expect(getInterviewList("nope")).toBeUndefined();
  });
});
