import { describe, expect, it } from "vitest";
import { site } from "@/config/site";
import { faqs } from "@/content/landing";
import { buildHeadTags, normalizeSiteUrl, structuredData } from "./head";

describe("buildHeadTags", () => {
  it("includes the title, description and social tags", () => {
    const html = buildHeadTags();
    expect(html).toContain(`<title>${site.title}</title>`);
    expect(html).toContain('name="description"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });

  it("adds canonical and absolute image URLs only when the site URL is known", () => {
    expect(buildHeadTags()).not.toContain('rel="canonical"');
    expect(buildHeadTags()).toContain('content="/og-image.png"');

    const html = buildHeadTags({ siteUrl: "https://witness.example/" });
    expect(html).toContain('<link rel="canonical" href="https://witness.example/" />');
    expect(html).toContain('content="https://witness.example/og-image.png"');
  });

  it("emits valid, script-safe JSON-LD", () => {
    const html = buildHeadTags({ siteUrl: "https://witness.example" });
    const json = /<script type="application\/ld\+json">(.*)<\/script>/.exec(html)?.[1];
    expect(json).toBeDefined();
    expect(JSON.parse(json ?? "")).toEqual(structuredData("https://witness.example"));
    expect(json).not.toContain("</");
  });

  it("publishes the FAQ as structured data, matching the questions on the page", () => {
    const graph = structuredData()["@graph"];
    const faq = graph.find((node) => node["@type"] === "FAQPage");
    expect(faq && "mainEntity" in faq ? faq.mainEntity.length : 0).toBe(faqs.length);
  });
});

describe("buildHeadTags for the account page", () => {
  it("has its own title and canonical URL, stays out of search results and skips JSON-LD", () => {
    const html = buildHeadTags({ siteUrl: "https://witness.example", page: "auth" });
    expect(html).toContain("<title>Sign up or log in | Witness</title>");
    expect(html).toContain('<link rel="canonical" href="https://witness.example/auth/" />');
    expect(html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(html).not.toContain("application/ld+json");
  });
});

describe("normalizeSiteUrl", () => {
  it("trims whitespace and trailing slashes and treats empty as missing", () => {
    expect(normalizeSiteUrl(" https://a.example/// ")).toBe("https://a.example");
    expect(normalizeSiteUrl("")).toBeUndefined();
    expect(normalizeSiteUrl(undefined)).toBeUndefined();
  });
});
