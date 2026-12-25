import {
  allExperiments,
  completeLab,
  experimentFor,
  labOf,
  readSheet,
  type Lab,
} from "@witness/content/college";
import { useMemo, useState } from "react";
import { quietButton, primaryButton } from "@/features/desk/styles";
import { ViewHead } from "@/features/desk/parts";
import { DocumentError, readDocument } from "@/lib/read-document";
import type { CollegeDesk } from "./CollegeTab";
import { Drop } from "./Drop";
import { LabRoom } from "./LabRoom";
import { dropSheet, keepSheet, loadSheets, loadWork, slugOf, type SavedSheet } from "./store";

export const DOCUMENTS = ".pdf,.docx,.pptx,.odt,.txt,.md,.png,.jpg,.jpeg,.webp";
const SAMPLE = `Experiment No. 1
Aim: To implement a stack using an array.
Experiment No. 2
Aim: To implement binary search and count its comparisons.
Experiment No. 3
Aim: To simulate the round robin scheduling algorithm.`;

/** The labs of the student's own sheets, and Witness's shelf of classic ones. */
export function LabShelf({ desk, item }: { desk: CollegeDesk; item: string | undefined }) {
  const [sheets, setSheets] = useState(loadSheets);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  const add = (name: string, content: string) => {
    const raw = readSheet(content);
    if (raw.length === 0) {
      setProblem(
        "No experiment was found in that text. It helps when each begins with its number, or with Aim.",
      );
      return;
    }
    const sheet: SavedSheet = {
      id: slugOf(name),
      name,
      at: new Date().toISOString(),
      text: content,
      raw,
    };
    keepSheet(sheet);
    setSheets(loadSheets());
    setText("");
    setPasting(false);
    setProblem(null);
    desk.onOpen(`labs_${sheet.id}`);
  };
  const upload = async (file: File) => {
    setProblem(null);
    setBusy("Reading your lab sheet…");
    try {
      add(
        file.name.replace(/\.\w+$/, ""),
        await readDocument(file, (share) =>
          setBusy(`Reading the picture, ${String(Math.round(share * 100))}%`),
        ),
      );
    } catch (error) {
      setProblem(error instanceof DocumentError ? error.message : "That file couldn't be read.");
    } finally {
      setBusy(null);
    }
  };

  // `labs_<sheet>` shows its experiments, `labs_<sheet>-<n>` opens one, `labs_x-<id>` one of ours.
  const ours = item?.startsWith("x-")
    ? allExperiments().find((entry) => entry.id === item.slice(2))
    : undefined;
  const cut = item ? /^(.+)-(\d+)$/.exec(item) : null;
  const open = sheets.find((sheet) => sheet.id === item);
  const from = cut ? sheets.find((sheet) => sheet.id === cut[1]) : undefined;
  const chosen = from?.raw[Number(cut?.[2]) - 1];
  const lab = useMemo<Lab | null>(
    () => (ours ? labOf(ours) : chosen && from ? completeLab(chosen, from.text) : null),
    [ours, chosen, from],
  );
  if (lab)
    return (
      <LabRoom
        key={item}
        lab={lab}
        workId={item ?? lab.id}
        desk={desk}
        onClose={() => desk.onOpen(from ? `labs_${from.id}` : "labs")}
      />
    );
  if (open)
    return (
      <SheetView
        sheet={open}
        desk={desk}
        onDrop={() => {
          dropSheet(open.id);
          setSheets(loadSheets());
          desk.onOpen("labs");
        }}
      />
    );

  const words = query.trim().toLowerCase();
  const shelf = allExperiments().filter(
    (entry) =>
      !words ||
      `${entry.title} ${entry.subject} ${entry.keys.join(" ")}`.toLowerCase().includes(words),
  );
  const subjects = [...new Set(shelf.map((entry) => entry.subject))];
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="Lab Work"
        lead="Your lab sheet or manual, turned into labs you can do. You write the file and the program; Witness shows you how, checks both, and asks the viva."
      />
      <div className="min-w-0">
        <Drop
          accept={DOCUMENTS}
          title="Drop your lab sheet or manual here"
          note="PDF, Word, PowerPoint, text or a photo of the page. It's read in your browser and isn't uploaded anywhere."
          busy={busy}
          onFile={(file) => void upload(file)}
        >
          <button
            type="button"
            className={`${quietButton} h-11`}
            onClick={() => setPasting(!pasting)}
          >
            Paste the text
          </button>
          <button
            type="button"
            className="h-11 px-2 text-[0.875rem] font-medium underline underline-offset-4"
            onClick={() => add("A sample sheet", SAMPLE)}
          >
            Try a sample
          </button>
        </Drop>
        {pasting && (
          <div className="ai-rise mt-4">
            <label htmlFor="lab-text" className="font-semibold">
              The lab sheet's text
            </label>
            <textarea
              id="lab-text"
              value={text}
              rows={7}
              onChange={(event) => setText(event.currentTarget.value)}
              placeholder={"Experiment 1\nAim: To write a program that…"}
              className="mt-2 block w-full rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-[0.9375rem] leading-relaxed"
            />
            <button
              type="button"
              disabled={text.trim().length < 12}
              className={`${primaryButton} mt-3`}
              onClick={() => add("Pasted lab sheet", text)}
            >
              Make my labs
            </button>
          </div>
        )}
        {problem && (
          <p role="alert" className="mt-4 rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
            {problem}
          </p>
        )}
      </div>
      {sheets.length > 0 && (
        <section aria-labelledby="my-sheets" className="min-w-0">
          <h2 id="my-sheets" className="text-[1.25rem] font-semibold">
            Your lab sheets
          </h2>
          <ul className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sheets.map((sheet) => (
              <li key={sheet.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => desk.onOpen(`labs_${sheet.id}`)}
                  className="h-full w-full min-w-0 rounded-2xl border border-line p-4 text-left transition-colors hover:border-ink"
                >
                  <span className="block font-semibold break-words">{sheet.name}</span>
                  <span className="mt-1 block text-[0.8125rem] text-muted">
                    {sheet.raw.length} {sheet.raw.length === 1 ? "experiment" : "experiments"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="classic-labs" className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 id="classic-labs" className="text-[1.25rem] font-semibold">
              {allExperiments().length} classic labs
            </h2>
            <p className="mt-1 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
              The experiments most universities ask for, ready to do without a sheet.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <label htmlFor="lab-find" className="sr-only">
              Find a lab
            </label>
            <input
              id="lab-find"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Find a lab, for example: stack"
              className="h-11 w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem]"
            />
          </div>
        </div>
        {shelf.length === 0 && (
          <p className="mt-6 text-muted">No lab by that name. Give Witness your sheet instead.</p>
        )}
        <div className="mt-6 grid min-w-0 gap-8">
          {subjects.map((subject) => (
            <div key={subject} className="min-w-0">
              <h3 className="border-b border-line pb-2 font-semibold">{subject}</h3>
              <ul className="grid min-w-0 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                {shelf
                  .filter((entry) => entry.subject === subject)
                  .map((entry) => {
                    const work = loadWork(`x-${entry.id}`);
                    const done = Boolean(work.of) && work.passed === work.of;
                    return (
                      <li key={entry.id} className="min-w-0 border-b border-line">
                        <button
                          type="button"
                          onClick={() => desk.onOpen(`labs_x-${entry.id}`)}
                          className="group flex w-full min-w-0 items-baseline gap-2.5 py-3 text-left text-[0.9375rem]"
                        >
                          <span
                            aria-hidden="true"
                            className={`size-2 shrink-0 rounded-full ${done ? "bg-success" : work.code ? "bg-signal" : "bg-line-strong"}`}
                          />
                          <span className="min-w-0 underline-offset-4 group-hover:underline">
                            {entry.title}
                            {done && <span className="sr-only"> (done)</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SheetView({
  sheet,
  desk,
  onDrop,
}: {
  sheet: SavedSheet;
  desk: CollegeDesk;
  onDrop: () => void;
}) {
  const [sure, setSure] = useState(false);
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title={sheet.name}
        lead={`${String(sheet.raw.length)} ${sheet.raw.length === 1 ? "experiment" : "experiments"} found in your sheet. Open one to do it.`}
        action={
          sure ? (
            <>
              <button type="button" className={quietButton} onClick={() => setSure(false)}>
                Keep it
              </button>
              <button type="button" className={primaryButton} onClick={onDrop}>
                Remove the sheet
              </button>
            </>
          ) : (
            <button type="button" className={quietButton} onClick={() => setSure(true)}>
              Remove
            </button>
          )
        }
      />
      <ol className="grid min-w-0 gap-3">
        {sheet.raw.map((raw, i) => {
          const known = experimentFor(raw.title) ?? experimentFor((raw.parts.aim ?? []).join(" "));
          const id = `${sheet.id}-${String(i + 1)}`;
          const work = loadWork(id);
          const done = Boolean(work.of) && work.passed === work.of;
          return (
            <li key={id} className="min-w-0">
              <button
                type="button"
                onClick={() => desk.onOpen(`labs_${id}`)}
                className="group grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-line p-4 text-left transition-colors hover:border-ink sm:p-5"
              >
                <span
                  className={`grid size-10 place-items-center rounded-full border-2 font-semibold tabular-nums ${done ? "border-success bg-success text-on-success" : "border-line-strong"}`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[1.0625rem] font-semibold text-pretty break-words">
                    {raw.title}
                  </span>
                  <span className="mt-1 block text-[0.875rem] text-pretty text-muted">
                    {known
                      ? "Ready with theory, algorithm, samples to test with and a viva."
                      : "Witness hasn't got this one on its shelf. You get your sheet's parts, a guide for the rest, and the editor."}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
