import { site } from "@/config/site";
import {
  coursePath,
  coursesOf,
  modulesOf,
  trackName,
  trackPath,
  type CatalogPage,
} from "@/features/catalog/catalog";
import type { PageFacts } from "@/features/catalog/facts";

type Node = Record<string, unknown>;

/** Schema.org data for a track or a course page: what it teaches, who by, and where it sits. */
export function catalogData(page: CatalogPage, { facts }: PageFacts, origin?: string): Node {
  const url = (path: string) => (origin ? `${origin}${path}` : undefined);
  const provider = {
    "@type": "Organization",
    name: site.name,
    ...(origin && { url: `${origin}/` }),
  };
  const trail: [string, string][] = [
    ["Home", "/"],
    ["Tracks", "/tracks/"],
    ...(page.kind === "tracks"
      ? []
      : ([[trackName(page.track), trackPath(page.track)]] as [string, string][])),
    ...(page.kind === "course" ? ([[page.course.title, page.path]] as [string, string][]) : []),
  ];
  const graph: Node[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: trail.map(([name, path], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        ...(origin && { item: url(path) }),
      })),
    },
  ];
  if (page.kind === "track")
    graph.push({
      "@type": "ItemList",
      name: page.title,
      itemListElement: coursesOf(page.track).map((course, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Course",
          name: course.title,
          description: course.summary,
          provider,
          ...(origin && { url: url(coursePath(course.id)) }),
        },
      })),
    });
  if (page.kind === "course") {
    graph.push({
      "@type": "Course",
      name: page.course.title,
      description: page.blurb,
      provider,
      inLanguage: "en",
      educationalLevel: page.course.levels.map((level) => level.title).join(", "),
      teaches: modulesOf(page.course).map(({ module }) => module.title),
      ...(origin && { url: url(page.path) }),
      hasCourseInstance: {
        "@type": "CourseInstance",
        courseMode: "Online",
        courseWorkload: `PT${Math.max(4, modulesOf(page.course).length * 3)}H`,
      },
    });
    if (facts?.samples.length)
      graph.push({
        "@type": "Quiz",
        about: { "@type": "Thing", name: page.course.title },
        hasPart: facts.samples.map((sample) => ({
          "@type": "Question",
          eduQuestionType: "Flashcard",
          text: plain(sample.question),
          acceptedAnswer: {
            "@type": "Answer",
            text: `${plain(sample.answer)}. ${plain(sample.why)}`,
          },
        })),
      });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** Text without the marks for code and bold. */
const plain = (text: string) => text.replace(/`|\*\*/g, "");
