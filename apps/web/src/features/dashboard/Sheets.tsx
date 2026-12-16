import { sheetsFor, type Sheet, type SheetKind } from "@witness/content";
import { useMemo, type CSSProperties } from "react";
import type { DashboardData } from "./DashboardPage";
import { useHeadingFocus } from "./focus";
import { taskHref, type Route } from "./model";
import { Bar, DifficultyLabel, DoneMark, Panel, Pill, TabHeading } from "./parts";

import { SHEET_PREFIX } from "./own-routes";

const KINDS: Record<SheetKind, { label: string; tone: "signal" | "success" | "plain" | "muted" }> =
  {
    placement: { label: "Placement series", tone: "signal" },
    internship: { label: "Internship grind", tone: "success" },
    oa: { label: "OA style", tone: "plain" },
    company: { label: "Company reported", tone: "muted" },
  };

function useSheets(data: DashboardData): Sheet[] {
  return useMemo(
    () => sheetsFor(data.workspace.stack, data.practice.problems),
    [data.workspace.stack, data.practice.problems],
  );
}

function tally(sheet: Sheet, status: DashboardData["practice"]["status"]) {
  const ids = sheet.sections.flatMap((section) => section.problems.map((problem) => problem.id));
  const solved = ids.filter((id) => status[id]?.solved).length;
  return { total: ids.length, solved, share: ids.length ? solved / ids.length : 0 };
}

const open = (onNavigate: (route: Route) => void, id: string | null) =>
  onNavigate({
    tab: "practice",
    course: null,
    practiceCourse: id === null ? null : `${SHEET_PREFIX}${id}`,
  });

/** On the Practice tab: the series, grinds and OA sheets, then the company sheets. */
export function SheetsPanel({
  data,
  onNavigate,
}: {
  data: DashboardData;
  onNavigate: (route: Route) => void;
}) {
  const sheets = useSheets(data);
  const general = sheets.filter((sheet) => sheet.kind !== "company");
  const companies = sheets.filter((sheet) => sheet.kind === "company");
  return (
    <section aria-labelledby="sheets-title" className="space-y-4">
      <div className="dash-rise [--dash-delay:80ms]">
        <h2 id="sheets-title" className="text-[1.25rem] font-semibold tracking-[-0.01em]">
          Placement sheets
        </h2>
        <p className="mt-1 max-w-[62ch] text-[0.875rem] text-muted">
          Lists to work through in order, in your stack&apos;s languages: a placement series, an
          internship grind, sittings shaped like company online tests, and problems reported at real
          companies.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {general.map((sheet, index) => (
          <li key={sheet.id} className="min-w-0">
            <SheetCard
              sheet={sheet}
              data={data}
              index={index}
              onOpen={() => open(onNavigate, sheet.id)}
            />
          </li>
        ))}
      </ul>
      {companies.length > 0 && (
        <div className="dash-rise [--dash-delay:200ms]">
          <h3 className="text-[0.9375rem] font-semibold">Reported at companies</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {companies.map((sheet) => {
              const { solved, total } = tally(sheet, data.practice.status);
              return (
                <li key={sheet.id}>
                  <button
                    type="button"
                    onClick={() => open(onNavigate, sheet.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-[0.875rem] font-medium transition-colors hover:border-ink hover:bg-surface"
                  >
                    {sheet.sections[0]?.title}
                    <span className="font-mono text-[0.75rem] text-muted tabular-nums">
                      {solved}/{total}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function SheetCard({
  sheet,
  data,
  index,
  onOpen,
}: {
  sheet: Sheet;
  data: DashboardData;
  index: number;
  onOpen: () => void;
}) {
  const { solved, total, share } = tally(sheet, data.practice.status);
  const kind = KINDS[sheet.kind];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="fx-card dash-rise group flex h-full w-full flex-col rounded-xl border border-line bg-canvas p-5 text-left"
      style={{ "--dash-delay": `${100 + index * 60}ms` } as CSSProperties}
    >
      <span className="flex flex-wrap items-center gap-2">
        <Pill tone={kind.tone}>{kind.label}</Pill>
        <span className="text-[0.75rem] text-muted">{sheet.length}</span>
      </span>
      <span className="mt-3 block text-[1.0625rem] font-semibold break-words">{sheet.title}</span>
      <span className="mt-1 block flex-1 text-[0.875rem] text-muted">{sheet.tagline}</span>
      <span className="mt-4 block">
        <Bar share={share} label={`${sheet.title}: solved`} />
      </span>
      <span className="mt-2 block font-mono text-[0.75rem] text-muted tabular-nums">
        {solved} of {total} solved
      </span>
    </button>
  );
}

/** One sheet: its progress, then its problems section by section. */
export function SheetPage({
  data,
  sheetId,
  onNavigate,
}: {
  data: DashboardData;
  sheetId: string;
  onNavigate: (route: Route) => void;
}) {
  useHeadingFocus();
  const sheets = useSheets(data);
  const sheet = sheets.find((entry) => entry.id === sheetId);
  const back = (
    <button
      type="button"
      onClick={() => open(onNavigate, null)}
      className="group inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-muted hover:text-ink"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-4 transition-transform group-hover:-translate-x-0.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 10H5M9 5.5 4.5 10 9 14.5" />
      </svg>
      All practice
    </button>
  );
  if (!sheet) {
    return (
      <div className="space-y-6">
        {back}
        <TabHeading title="Sheet not found" lead="That sheet doesn't exist any more." />
      </div>
    );
  }
  const { solved, total, share } = tally(sheet, data.practice.status);
  const next = sheet.sections
    .flatMap((section) => section.problems)
    .find((problem) => !data.practice.status[problem.id]?.solved);
  return (
    <div className="space-y-8">
      {back}
      <TabHeading title={sheet.title} lead={sheet.about}>
        {next && (
          <a
            href={taskHref(next.id)}
            className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-[0.9375rem] font-semibold text-canvas"
          >
            {solved > 0 ? "Continue the sheet" : "Start the sheet"}
          </a>
        )}
      </TabHeading>

      <Panel className="p-5 sm:p-6" label="Progress on this sheet">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-mono text-[1.75rem] leading-none tabular-nums">
            {solved}
            <span className="text-[1rem] text-muted"> / {total}</span>
          </p>
          <p className="text-[0.8125rem] text-muted">{sheet.length}</p>
        </div>
        <div className="mt-3">
          <Bar share={share} label={`${sheet.title}: solved`} />
        </div>
      </Panel>

      <ol className="space-y-5">
        {sheet.sections.map((section, sectionIndex) => {
          const done = section.problems.filter((p) => data.practice.status[p.id]?.solved).length;
          return (
            <li key={section.title}>
              <Panel delay={Math.min(sectionIndex, 6)} as="article" className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
                  <h2 className="font-semibold break-words">{section.title}</h2>
                  <Pill tone={done === section.problems.length ? "success" : "muted"}>
                    {done}/{section.problems.length}
                  </Pill>
                </div>
                <ul className="divide-y divide-line">
                  {section.problems.map((problem) => {
                    const status = data.practice.status[problem.id];
                    const sources = sheet.sources?.[problem.id] ?? [];
                    return (
                      <li key={problem.id} className="flex items-start gap-3 px-5 py-3">
                        <DoneMark
                          done={Boolean(status?.solved)}
                          label={status?.solved ? "Solved" : status ? "Tried" : "Not tried"}
                        />
                        <span className="min-w-0 flex-1">
                          <a
                            href={taskHref(problem.id)}
                            className="font-medium break-words hover:underline hover:underline-offset-4"
                          >
                            {problem.title}
                          </a>
                          <span className="mt-0.5 block text-[0.75rem] text-muted">
                            {problem.section}
                          </span>
                          {sources.length > 0 && (
                            <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[0.75rem]">
                              {sources.map((source) => (
                                <a
                                  key={source.url}
                                  href={source.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="break-words text-muted underline underline-offset-2 hover:text-ink"
                                >
                                  Source: {source.label}
                                </a>
                              ))}
                            </span>
                          )}
                        </span>
                        <DifficultyLabel difficulty={problem.difficulty} />
                      </li>
                    );
                  })}
                </ul>
              </Panel>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
