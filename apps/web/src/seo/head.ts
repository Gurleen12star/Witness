import { pageMeta, site, type PageId } from "@/config/site";
import { faqs } from "@/content/landing";

type HeadOptions = {
  /** Public origin, for example https://witness.example. Canonical and absolute URLs need it. */
  siteUrl?: string | undefined;
  /** Which page the tags are for. */
  page?: PageId;
};
/** What a page tells search engines and link previews, wherever it comes from. */
export type HeadMeta = { path: string; title: string; description: string; indexed: boolean };

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** JSON-LD must not be able to close its own script tag. */
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

export function normalizeSiteUrl(url: string | undefined): string | undefined {
  const trimmed = url?.trim().replace(/\/+$/, "");
  return trimmed ? trimmed : undefined;
}

export function structuredData(siteUrl?: string) {
  const url = siteUrl ? `${siteUrl}/` : undefined;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: site.name,
        ...(url && { url, logo: `${siteUrl}/icon-512.png` }),
      },
      {
        "@type": "SoftwareApplication",
        name: site.name,
        description: site.description,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, Windows, macOS, Linux",
        audience: { "@type": "EducationalAudience", educationalRole: "student" },
        ...(url && { url }),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };
}

/** Builds the <head> tags for a page. Values are escaped. */
export function buildHeadTags({ siteUrl, page = "home" }: HeadOptions = {}): string {
  const origin = normalizeSiteUrl(siteUrl);
  // Structured data describes the product and its FAQ, which only the landing page shows.
  return headTags(pageMeta[page], origin, page === "home" ? structuredData(origin) : undefined);
}

/** The tags for any page: its words, its canonical address and its structured data. */
export function headTags(meta: HeadMeta, origin: string | undefined, data?: unknown): string {
  const absolute = (path: string) => (origin ? `${origin}${path}` : path);
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="robots" content="${meta.indexed ? "index, follow" : "noindex, follow"}" />`,
    origin ? `<link rel="canonical" href="${escapeHtml(absolute(meta.path))}" />` : "",
    `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${site.themeColor.light}" />`,
    `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${site.themeColor.dark}" />`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/site.webmanifest" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeHtml(site.name)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:locale" content="${site.locale}" />`,
    origin ? `<meta property="og:url" content="${escapeHtml(absolute(meta.path))}" />` : "",
    `<meta property="og:image" content="${escapeHtml(absolute("/og-image.png"))}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(`${site.name}: ${site.shortDescription}`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${escapeHtml(absolute("/og-image.png"))}" />`,
    data ? `<script type="application/ld+json">${safeJson(data)}</script>` : "",
  ];

  return tags.filter(Boolean).join("\n    ");
}
