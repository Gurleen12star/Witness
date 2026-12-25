import { rolesFor, TRACK_IDS, TRACKS, type DeskTrackId, type TrackId } from "@witness/shared";
import { createContext, useContext, type ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { Container } from "@/components/ui/Container";
import { site } from "@/config/site";
import { RichText } from "@/features/workspace/blocks/RichText";
import {
  coursePath,
  coursesOf,
  headingOf,
  modulesOf,
  trackName,
  trackPath,
  type CatalogPage as Page,
} from "./catalog";
import type { CourseFacts, PageFacts } from "./facts";

/** Turns a path from the site's root into a link that works from this page's folder. */
export type Linker = (path: string) => string | null;
const Links = createContext<Linker>((path) => path);

const count = (value: number, one: string, many = `${one}s`) =>
  `${value.toLocaleString("en-IN")} ${value === 1 ? one : many}`;

/** A link to another page of the site, or plain text where that page wasn't built. */
function To({
  path,
  className,
  children,
}: {
  path: string;
  className?: string;
  children: ReactNode;
}) {
  const href = useContext(Links)(path);
  return href ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <span className={className}>{children}</span>
  );
}

const cta =
  "inline-flex h-12 items-center justify-center rounded-lg bg-ink px-6 text-[1rem] font-semibold text-canvas transition-colors hover:bg-ink/85";

/** One page about a track or a course: read by people and by search engines, no script needed. */
export function CatalogPage({
  page,
  facts,
  counts,
  link,
}: PageFacts & { page: Page; link: Linker }) {
  return (
    <Links value={link}>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to the content
      </a>
      <header className="border-b border-line">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Logo href={link("/") ?? "/"} />
          <nav aria-label="Main" className="flex items-center gap-1 text-[0.9375rem] sm:gap-3">
            <To path="/tracks/" className="rounded-md px-2.5 py-2 text-muted hover:text-ink">
              All tracks
            </To>
            <To
              path="/auth/"
              className="inline-flex h-9 items-center rounded-md bg-ink px-3.5 font-medium whitespace-nowrap text-canvas hover:bg-ink/85"
            >
              Start learning
            </To>
          </nav>
        </Container>
      </header>
      <main id="main" className="pb-20">
        {page.kind === "tracks" ? (
          <Tracks />
        ) : page.kind === "track" ? (
          <Track track={page.track} lead={page.lead} counts={counts} />
        ) : (
          <CourseBody page={page} facts={facts} />
        )}
      </main>
      <footer className="border-t border-line">
        <Container className="grid gap-8 py-10 text-[0.9375rem]">
          <nav aria-label="Tracks">
            <ul className="flex flex-wrap gap-x-7 gap-y-3 text-muted">
              {TRACK_IDS.map((track) => (
                <li key={track}>
                  <To path={trackPath(track)} className="hover:text-ink">
                    {trackName(track)}
                  </To>
                </li>
              ))}
            </ul>
          </nav>
          <p className="text-[0.875rem] text-muted">
            © {site.year} {site.name}. {site.shortDescription}
          </p>
        </Container>
      </footer>
    </Links>
  );
}

function Crumbs({ trail }: { trail: { path?: string; label: string }[] }) {
  return (
    <nav aria-label="Where you are" className="text-[0.875rem] text-muted">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {trail.map(({ path, label }, i) => (
          <li key={label} className="flex min-w-0 items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {path ? (
              <To path={path} className="hover:text-ink">
                {label}
              </To>
            ) : (
              <span aria-current="page" className="min-w-0 break-words">
                {label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Hero({
  crumbs,
  title,
  lead,
  facts,
}: {
  crumbs: ReactNode;
  title: string;
  lead: string;
  facts: string[];
}) {
  return (
    <section className="catalog-hero border-b border-line">
      <Container className="py-10 sm:py-16">
        {crumbs}
        <h1 className="mt-5 max-w-[22ch] text-[2.125rem] leading-[1.08] font-semibold tracking-[-0.03em] text-balance break-words sm:text-[3.25rem]">
          {title}
        </h1>
        <p className="mt-5 max-w-[62ch] text-[1.0625rem] leading-relaxed text-pretty text-muted sm:text-[1.1875rem]">
          {lead}
        </p>
        {facts.length > 0 && (
          <ul className="mt-7 flex flex-wrap gap-2.5">
            {facts.map((fact) => (
              <li
                key={fact}
                className="rounded-full border border-line-strong bg-canvas px-4 py-1.5 text-[0.9375rem] font-medium tabular-nums"
              >
                {fact}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8">
          <To path="/auth/" className={cta}>
            Start learning
          </To>
        </div>
      </Container>
    </section>
  );
}

function Tracks() {
  return (
    <>
      <Hero
        crumbs={<Crumbs trail={[{ path: "/", label: "Home" }, { label: "Tracks" }]} />}
        title="Six tracks, one place to learn them"
        lead="Pick where you want to go. Every track has lessons with labs, practice that's graded on hidden tests, timed tests with a report, and the hiring rounds of the jobs it leads to."
        facts={[]}
      />
      <Container className="grid gap-5 pt-12 sm:grid-cols-2 lg:grid-cols-3">
        {TRACK_IDS.map((track) => (
          <article
            key={track}
            className="flex min-w-0 flex-col rounded-2xl border border-line p-6 transition-colors hover:border-line-strong"
          >
            <h2 className="text-[1.25rem] font-semibold text-balance">
              <To path={trackPath(track)} className="hover:text-signal">
                {trackName(track)}
              </To>
            </h2>
            <p className="mt-2 text-[0.9375rem] text-pretty text-muted">
              {TRACKS[track].description}
            </p>
            <p className="mt-auto pt-5 text-[0.875rem] text-muted">
              {coursesOf(track)
                .slice(0, 5)
                .map((course) => course.title)
                .join(", ")}
              {coursesOf(track).length > 5 && ` and ${coursesOf(track).length - 5} more`}
            </p>
          </article>
        ))}
      </Container>
    </>
  );
}

const HOW = [
  {
    title: "Learn",
    text: "Short lessons with pictures and code you can run. Every module ends with a lab, a quiz and three problems.",
  },
  {
    title: "Practise",
    text: "At your own pace with hints, or against the clock. Hidden tests grade your code, and the report says what to work on.",
  },
  {
    title: "Get hired",
    text: "Go through a full process: online assessment, technical rounds, interviews with Witty, and the talk with HR.",
  },
];

function Track({
  track,
  lead,
  counts,
}: {
  track: TrackId;
  lead: string;
  counts: PageFacts["counts"];
}) {
  const courses = coursesOf(track);
  const roles =
    track === "full_stack"
      ? []
      : rolesFor(track as DeskTrackId).filter((role) => role.id !== "not_sure");
  const modules = courses.reduce((sum, course) => sum + modulesOf(course).length, 0);
  return (
    <>
      <Hero
        crumbs={
          <Crumbs
            trail={[
              { path: "/", label: "Home" },
              { path: "/tracks/", label: "Tracks" },
              { label: trackName(track) },
            ]}
          />
        }
        title={headingOf(track)}
        lead={lead}
        facts={[
          count(courses.length, "course"),
          count(modules, "module"),
          ...(counts?.problems ? [count(counts.problems, "practice problem")] : []),
          ...(counts?.questions ? [count(counts.questions, "interview question")] : []),
        ]}
      />
      <Container className="grid gap-14 pt-14">
        <section aria-labelledby="courses">
          <h2 id="courses" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
            The courses
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <li
                key={course.id}
                className="flex min-w-0 flex-col rounded-2xl border border-line p-5 transition-colors hover:border-line-strong"
              >
                <h3 className="text-[1.0625rem] font-semibold">
                  <To path={coursePath(course.id)} className="hover:text-signal">
                    {course.title}
                  </To>
                </h3>
                <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">{course.summary}</p>
                <p className="mt-auto pt-4 text-[0.8125rem] text-muted tabular-nums">
                  {count(modulesOf(course).length, "module")}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="how">
          <h2 id="how" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
            How it works
          </h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {HOW.map((step) => (
              <li key={step.title} className="border-t-2 border-signal pt-4">
                <h3 className="text-[1.0625rem] font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[0.9375rem] text-pretty text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>
        {roles.length > 0 && (
          <section aria-labelledby="roles">
            <h2 id="roles" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
              Roles it prepares you for
            </h2>
            <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {roles.map((role) => (
                <div key={role.id} className="min-w-0">
                  <dt className="font-semibold">{role.label}</dt>
                  <dd className="mt-1 text-[0.9375rem] text-pretty text-muted">
                    {role.description}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </Container>
    </>
  );
}

function CourseBody({
  page: { course, track, blurb },
  facts,
}: {
  page: Extract<Page, { kind: "course" }>;
  facts: CourseFacts | undefined;
}) {
  const others = coursesOf(track)
    .filter((entry) => entry.id !== course.id)
    .slice(0, 6);
  return (
    <>
      <Hero
        crumbs={
          <Crumbs
            trail={[
              { path: "/", label: "Home" },
              { path: "/tracks/", label: "Tracks" },
              { path: trackPath(track), label: trackName(track) },
              { label: course.title },
            ]}
          />
        }
        title={course.title}
        lead={blurb}
        facts={[
          count(modulesOf(course).length, "module"),
          ...(facts?.problems.length ? [count(facts.problems.length, "practice problem")] : []),
          ...(facts?.questions ? [count(facts.questions, "interview question")] : []),
        ]}
      />
      <Container className="grid gap-14 pt-14">
        <section aria-labelledby="syllabus">
          <h2 id="syllabus" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
            What you'll learn
          </h2>
          <div className="mt-6 grid gap-8">
            {course.levels
              .filter((level) => level.modules.length)
              .map((level) => (
                <section key={level.id} aria-label={level.title}>
                  <h3 className="text-[1rem] font-semibold text-signal">{level.title}</h3>
                  <ol className="mt-3 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    {level.modules.map((module) => (
                      <li key={module.id} className="min-w-0 border-t border-line pt-3">
                        <h4 className="font-semibold break-words">{module.title}</h4>
                        <p className="mt-1 text-[0.9375rem] text-pretty break-words text-muted">
                          <RichText text={module.summary} />
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
          </div>
        </section>
        {facts && facts.samples.length > 0 && (
          <section aria-labelledby="questions">
            <h2 id="questions" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
              {course.title} interview questions
            </h2>
            <p className="mt-2 max-w-[62ch] text-[0.9375rem] text-pretty text-muted">
              {facts.samples.length} of {facts.questions}. In the course you choose an answer first,
              then read why it's right.
            </p>
            <div className="mt-6 grid gap-3">
              {facts.samples.map((sample) => (
                <details
                  key={sample.question}
                  className="group rounded-xl border border-line px-5 py-4 open:border-line-strong"
                >
                  <summary className="cursor-pointer font-medium text-pretty break-words marker:text-signal">
                    <RichText text={sample.question} />
                  </summary>
                  <p className="mt-3 text-[0.9375rem] font-semibold break-words">
                    <RichText text={sample.answer} />
                  </p>
                  <p className="mt-1 text-[0.9375rem] text-pretty break-words text-muted">
                    <RichText text={sample.why} />
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}
        {facts && facts.problems.length > 0 && (
          <section aria-labelledby="problems">
            <h2 id="problems" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
              Problems to practise on
            </h2>
            <ul className="mt-6 grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {facts.problems
                .filter((_, i) => i % Math.max(1, Math.floor(facts.problems.length / 15)) === 0)
                .slice(0, 15)
                .map((problem) => (
                  <li
                    key={problem.id}
                    className="flex min-w-0 justify-between gap-3 border-t border-line pt-2.5 text-[0.9375rem]"
                  >
                    <span className="min-w-0 break-words">{problem.title}</span>
                    <span className="shrink-0 text-muted">{problem.difficulty}</span>
                  </li>
                ))}
            </ul>
          </section>
        )}
        {others.length > 0 && (
          <section aria-labelledby="more">
            <h2 id="more" className="text-[1.75rem] font-semibold tracking-[-0.02em]">
              More in {trackName(track)}
            </h2>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {others.map((entry) => (
                <li key={entry.id}>
                  <To
                    path={coursePath(entry.id)}
                    className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 py-1.5 text-[0.9375rem] hover:border-ink"
                  >
                    {entry.title}
                  </To>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
