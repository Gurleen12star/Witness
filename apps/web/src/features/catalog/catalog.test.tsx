import { render, screen } from "@testing-library/react";
import { DESK_COURSE_IDS } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { TRACK_PAGES } from "@/config/site";
import { catalogData } from "@/seo/catalog-data";
import { catalogPages, coursePath, trackPath } from "./catalog";
import { CatalogPage } from "./CatalogPage";
import { pageFacts } from "./facts";

const pages = catalogPages();
const pageAt = (path: string) => {
  const page = pages.find((entry) => entry.path === path);
  if (!page) throw new Error(`${path} isn't there`);
  return page;
};

describe("the public pages", () => {
  it("have one address, title and description each, short enough for a search result", () => {
    for (const key of ["path", "title", "description"] as const)
      expect(new Set(pages.map((page) => page[key])).size, key).toBe(pages.length);
    for (const page of pages) {
      expect(page.path).toMatch(/^\/[a-z0-9/-]+\/$/);
      expect(page.description.length, page.path).toBeLessThanOrEqual(160);
      expect(page.description.length, page.path).toBeGreaterThan(50);
    }
  });

  it("cover every course of the desks, and the tracks the landing page links to", () => {
    const paths = new Set(pages.map((page) => page.path));
    for (const id of DESK_COURSE_IDS) expect(paths.has(coursePath(id)), id).toBe(true);
    for (const { slug } of TRACK_PAGES) expect(paths.has(`/tracks/${slug}/`), slug).toBe(true);
  });

  it("show a course's modules, questions with answers, and the way back", async () => {
    const page = pageAt(coursePath("os"));
    render(<CatalogPage page={page} link={(path) => path} {...await pageFacts(page)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Operating Systems");
    expect(screen.getByRole("heading", { name: "CPU Scheduling" })).toBeDefined();
    expect(document.querySelectorAll("details").length).toBe(6);
    const crumbs = screen.getByRole("navigation", { name: "Where you are" });
    expect(crumbs.querySelector(`a[href="${trackPath("fundamentals")}"]`)).not.toBeNull();
  });

  it("leave out links to pages that weren't built", () => {
    const page = pageAt(trackPath("dsa"));
    render(
      <CatalogPage page={page} link={(path) => (path.startsWith("/courses/") ? null : path)} />,
    );
    expect(document.querySelector('a[href^="/courses/"]')).toBeNull();
  });

  it("describe themselves for search engines", async () => {
    const page = pageAt(coursePath("dbms"));
    const data = catalogData(page, await pageFacts(page), "https://witness.example");
    const text = JSON.stringify(data);
    expect(text).toContain('"@type":"Course"');
    expect(text).toContain('"item":"https://witness.example/courses/dbms/"');
    expect(text).not.toContain("**");
  });
});
