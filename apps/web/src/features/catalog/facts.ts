import { courseQuestions } from "@witness/content/questions";
import { isDeskCourseId, type Course, type DeskTrackId, type TrackId } from "@witness/shared";
import { loadProblems, questionsIn, type Problem } from "@/features/desk/problems";
import { coursesOf, type CatalogPage } from "./catalog";

/** A question shown with its answer, as on a flashcard. */
export type Sample = { question: string; answer: string; why: string };
export type CourseFacts = { problems: Problem[]; questions: number; samples: Sample[] };

const SAMPLES = 6;

/** Questions that read well on their own: short, one line, no code to look at. */
async function samplesOf(course: Course): Promise<Sample[]> {
  if (!isDeskCourseId(course.id)) return [];
  const all = await courseQuestions(course.id);
  const fit = all.flatMap(({ block }): Sample[] => {
    if (block.type !== "check") return [];
    const answer = block.options[block.answer] ?? "";
    return !/\n|\(which|of these/i.test(block.question) &&
      block.question.length > 24 &&
      block.question.length < 150 &&
      answer.length > 2
      ? [{ question: block.question, answer, why: block.why }]
      : [];
  });
  // Spread over the course, not all from its first module.
  const step = Math.max(1, Math.floor(fit.length / SAMPLES));
  return fit.filter((_, i) => i % step === 0).slice(0, SAMPLES);
}

export async function factsOf(course: Course, track: TrackId): Promise<CourseFacts> {
  if (track === "full_stack") return { problems: [], questions: 0, samples: [] };
  const problems = (await loadProblems(track as DeskTrackId)).filter(
    (problem) => problem.courseId === course.id,
  );
  return { problems, questions: questionsIn(course.id), samples: await samplesOf(course) };
}

/** The facts a page shows: one course's, or the sums of a track. */
export async function pageFacts(page: CatalogPage) {
  if (page.kind === "course") return { facts: await factsOf(page.course, page.track) };
  if (page.kind === "tracks") return {};
  const list = await Promise.all(coursesOf(page.track).map((c) => factsOf(c, page.track)));
  return {
    counts: {
      problems: list.reduce((sum, facts) => sum + facts.problems.length, 0),
      questions: list.reduce((sum, facts) => sum + facts.questions, 0),
    },
  };
}
export type PageFacts = {
  facts?: CourseFacts;
  counts?: { problems: number; questions: number };
};
