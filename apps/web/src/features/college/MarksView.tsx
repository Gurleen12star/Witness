import {
  MARK_BANDS,
  findTopic,
  lengthOf,
  questionsFromNotes,
  questionsOn,
  topicsIn,
  type BandId,
  type MarkedAnswer,
} from "@witness/content/college";
import { markWritten } from "@witness/shared";
import { useId, useState } from "react";
import { quietButton } from "@/features/desk/styles";
import { ViewHead } from "@/features/desk/parts";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { canSpeak, speak, stopSpeaking } from "@/features/workspace/coach/voice";
import { DocumentError, readDocument } from "@/lib/read-document";
import type { CollegeDesk } from "./CollegeTab";
import { Drop } from "./Drop";
import { DOCUMENTS } from "./LabShelf";

type Result = { topic: string; items: MarkedAnswer[] };
const IDEAS = [
  "Deadlock",
  "Normalisation",
  "OSI model",
  "Quick sort",
  "Polymorphism",
  "Decision tree",
];

/** What an answer says, as plain text to copy or to read aloud. */
function wordsIn(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value.replace(/\*\*|`/g, ""));
  else if (Array.isArray(value)) value.forEach((entry) => wordsIn(entry, out));
  else if (value && typeof value === "object")
    for (const [key, inner] of Object.entries(value))
      if (!["type", "id", "shape", "language", "from", "to"].includes(key)) wordsIn(inner, out);
  return out;
}

/** Exam questions of 2 to 15 marks on any topic of a syllabus, with answers of the right length. */
export function MarksView({ desk }: { desk: CollegeDesk }) {
  const ids = useId();
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<{ name: string; text: string } | null>(null);
  const [topics, setTopics] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [bands, setBands] = useState<BandId[]>(["short", "medium", "long"]);
  const [each, setEach] = useState(3);
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const take = (content: string) => {
    const found = topicsIn(content);
    setTopics(found);
    // A long syllabus starts with its first topics chosen, a short one with all.
    const known = found.filter((topic) => findTopic(topic, 1).length > 0);
    setPicked((known.length ? known : found).slice(0, found.length > 8 ? 4 : 8));
    setResults(null);
    if (found.length === 0) setProblem("No topic was found in that. Type one, such as: deadlock.");
    else setProblem(null);
    return found;
  };
  const make = async (chosen: string[], own: string) => {
    setBusy("Writing the questions…");
    setProblem(null);
    try {
      const out: Result[] = [];
      for (const topic of chosen) {
        const book = await questionsOn(topic, bands, each);
        const mine = own ? questionsFromNotes(own, bands, each, topic) : [];
        // The student's own notes stand in where the textbook has nothing for these marks.
        const items = bands.flatMap((band) =>
          [
            ...book.filter((item) => item.band === band),
            ...mine.filter((item) => item.band === band),
          ].slice(0, each),
        );
        out.push({ topic, items });
      }
      setResults(out);
    } catch {
      setProblem("The questions couldn't be made. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };
  const upload = async (file: File) => {
    setProblem(null);
    setBusy("Reading your file…");
    try {
      const content = await readDocument(file, (share) =>
        setBusy(`Reading the picture, ${String(Math.round(share * 100))}%`),
      );
      setNotes({ name: file.name, text: content });
      setText("");
      take(content);
    } catch (error) {
      setProblem(error instanceof DocumentError ? error.message : "That file couldn't be read.");
    } finally {
      setBusy(null);
    }
  };
  const toggle = <T,>(list: T[], one: T) =>
    list.includes(one) ? list.filter((entry) => entry !== one) : [...list, one];

  return (
    <div className="grid min-w-0 gap-9">
      <ViewHead
        title="Questions by Marks"
        lead="A 2-mark answer and a 10-mark answer to the same topic are two different things. Give a topic or your whole syllabus, choose the marks, and see both."
      />
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <form
          className="min-w-0"
          onSubmit={(event) => {
            event.preventDefault();
            const found = take(text);
            setNotes(null);
            if (found.length > 0 && found.length <= 3) void make(found, "");
          }}
        >
          <label htmlFor={`${ids}-topic`} className="text-[1.125rem] font-semibold">
            A topic, or your syllabus
          </label>
          <textarea
            id={`${ids}-topic`}
            value={text}
            rows={6}
            onChange={(event) => setText(event.currentTarget.value)}
            placeholder={"Deadlock\nor a whole unit: Processes, PCB, CPU scheduling, semaphores…"}
            className="mt-2.5 block w-full resize-y rounded-2xl border border-line-strong bg-canvas px-4 py-3.5 text-[1rem] leading-relaxed"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={!text.trim() || busy !== null}
              className="inline-flex h-11 items-center rounded-lg bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal disabled:opacity-50"
            >
              Get the questions
            </button>
            {IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => {
                  setText(idea);
                  setNotes(null);
                  void make(take(idea), "");
                }}
                className="h-9 rounded-full border border-line-strong px-3.5 text-[0.8125rem] font-medium hover:border-ink"
              >
                {idea}
              </button>
            ))}
          </div>
        </form>
        <Drop
          accept={DOCUMENTS}
          title={notes ? notes.name : "Or drop your syllabus or notes"}
          note="PDF, Word, PowerPoint, text or a photo. Where the textbook doesn't have a topic, the answer is made from your notes, in their words."
          busy={busy}
          onFile={(file) => void upload(file)}
        />
      </div>

      <fieldset className="min-w-0">
        <legend className="text-[1.125rem] font-semibold">How many marks?</legend>
        <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MARK_BANDS.map((band) => (
            <label
              key={band.id}
              className="min-w-0 cursor-pointer rounded-2xl border border-line p-4 transition-colors hover:border-ink has-checked:border-signal has-checked:bg-signal-soft has-focus-visible:outline-2 has-focus-visible:outline-signal"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-[1.0625rem] font-semibold">{band.label}</span>
                <input
                  type="checkbox"
                  checked={bands.includes(band.id)}
                  onChange={() =>
                    setBands((now) =>
                      MARK_BANDS.map((entry) => entry.id).filter((id) =>
                        toggle(now, band.id).includes(id),
                      ),
                    )
                  }
                  className="size-6 shrink-0 accent-[var(--signal)]"
                />
              </span>
              <span className="mt-1.5 block text-[0.8125rem] text-pretty text-muted">
                {band.how} About {band.minutes} minutes.
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {topics.length > 0 && (
        <section aria-labelledby={`${ids}-topics`} className="min-w-0">
          <h2 id={`${ids}-topics`} className="text-[1.125rem] font-semibold">
            {topics.length === 1 ? "Your topic" : `${String(topics.length)} topics found`}
          </h2>
          {topics.length > 1 && (
            <ul className="mt-3 flex min-w-0 flex-wrap gap-2">
              {topics.map((topic) => {
                const known = findTopic(topic, 1).length > 0;
                return (
                  <li key={topic} className="min-w-0">
                    <button
                      type="button"
                      aria-pressed={picked.includes(topic)}
                      onClick={() => setPicked(toggle(picked, topic))}
                      title={known ? undefined : "Not in the textbook"}
                      className={`max-w-full rounded-full border px-3.5 py-1.5 text-left text-[0.875rem] font-medium break-words transition-colors aria-pressed:border-signal aria-pressed:bg-signal-soft ${known ? "border-line-strong hover:border-ink" : "border-dashed border-line-strong text-muted"}`}
                    >
                      {topic}
                      {!known && <span className="sr-only"> (not in the textbook)</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label htmlFor={`${ids}-each`} className="text-[0.875rem]">
              Questions for each
            </label>
            <select
              id={`${ids}-each`}
              value={each}
              onChange={(event) => setEach(Number(event.currentTarget.value))}
              className="h-10 rounded-lg border border-line-strong bg-canvas px-2.5 text-[0.875rem]"
            >
              {[1, 2, 3, 5, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy !== null || picked.length === 0 || bands.length === 0}
              onClick={() => void make(picked, notes?.text ?? "")}
              className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-[0.875rem] font-semibold text-canvas disabled:opacity-50"
            >
              {busy ?? (results ? "Make them again" : "Get the questions")}
            </button>
          </div>
        </section>
      )}
      {problem && (
        <p role="alert" className="rounded-xl bg-signal-soft px-4 py-3 text-[0.9375rem]">
          {problem}
        </p>
      )}
      <div aria-live="polite" className="grid min-w-0 gap-12">
        {results?.map((result) => (
          <Topic key={result.topic} result={result} bands={bands} desk={desk} />
        ))}
      </div>
    </div>
  );
}

function Topic({ result, bands, desk }: { result: Result; bands: BandId[]; desk: CollegeDesk }) {
  return (
    <section className="min-w-0">
      <h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance break-words">
        {result.topic}
      </h2>
      {result.items.length === 0 && (
        <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
          The textbook doesn't have this topic yet, and Witness doesn't make answers up. Drop your
          notes above and it takes them from there.
        </p>
      )}
      <div className="mt-5 grid min-w-0 gap-8">
        {MARK_BANDS.filter((band) => bands.includes(band.id)).map((band) => {
          const items = result.items.filter((item) => item.band === band.id);
          if (items.length === 0) return null;
          return (
            <div
              key={band.id}
              className="grid min-w-0 gap-4 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-8"
            >
              <div className="min-w-0">
                <p className="text-[1.125rem] font-semibold">{band.label}</p>
                <p className="mt-1 text-[0.8125rem] text-muted">Where the marks go</p>
                <ul className="mt-1 grid gap-0.5 text-[0.8125rem]">
                  {band.scheme.map((line) => (
                    <li key={line} className="text-pretty">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="min-w-0 divide-y divide-line border-y border-line">
                {items.map((item) => (
                  <Question key={item.id} item={item} desk={desk} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Question({ item, desk }: { item: MarkedAnswer; desk: CollegeDesk }) {
  const [open, setOpen] = useState(false);
  const [mine, setMine] = useState("");
  const [writing, setWriting] = useState(false);
  const [checked, setChecked] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [copied, setCopied] = useState(false);
  const plain = wordsIn(item.answer).join("\n");
  const count = mine.trim() ? mine.trim().split(/\s+/).length : 0;
  const band = MARK_BANDS.find((entry) => entry.id === item.band) ?? MARK_BANDS[0];
  // The answer's own long words, in the groups it's written in: what a marker looks for.
  const points = item.answer
    .map((block) =>
      wordsIn(block)
        .join(" ")
        .replace(/^In simple words: /, ""),
    )
    .filter((text) => text.split(/\s+/).length > 5)
    .slice(0, 6)
    .map((text) => ({
      label: short(text.split(/(?<=[.!?:])\s|\n/)[0] ?? ""),
      any: [...new Set(text.toLowerCase().match(/[a-z]{6,}/g) ?? [])]
        .slice(0, 6)
        .map((word) => `${word.slice(0, 7)}*`),
    }))
    .filter((point) => point.any.length > 1);
  const mark = checked === null ? null : markWritten(checked, points);
  const share = mark && mark.max ? mark.score / mark.max : 0;
  const long = Math.min(1, count / Math.max(1, band.from * 0.8));
  const got = mark ? Math.round(share * long * item.marks * 2) / 2 : 0;
  return (
    <li className="min-w-0 py-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="group flex w-full min-w-0 items-start justify-between gap-4 text-left"
      >
        <span className="min-w-0 text-[1.0625rem] font-medium text-pretty break-words">
          {item.question}
        </span>
        <span className="mt-0.5 shrink-0 text-[0.875rem] font-semibold text-signal">
          [{item.marks}]
        </span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.8125rem]">
        <button
          type="button"
          className="font-medium underline underline-offset-4"
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide the answer" : "Show the answer"}
        </button>
        <button
          type="button"
          className="font-medium underline underline-offset-4"
          onClick={() => setWriting(!writing)}
        >
          {writing ? "Close my answer" : "Write it myself first"}
        </button>
        <span className="text-muted">about {lengthOf(item.answer)} words</span>
      </div>
      {writing && (
        <div className="ai-rise mt-3 rounded-2xl bg-surface p-4">
          <label className="block text-[0.875rem] font-semibold">
            Your answer
            <textarea
              value={mine}
              rows={item.marks > 5 ? 10 : 4}
              onChange={(event) => setMine(event.currentTarget.value)}
              className="mt-2 block w-full resize-y rounded-xl border border-line-strong bg-canvas px-3.5 py-3 text-[0.9375rem] leading-relaxed font-normal"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={quietButton}
              disabled={count < 5}
              onClick={() => setChecked(mine)}
            >
              Mark it
            </button>
            <span
              className={`text-[0.8125rem] ${count >= band.from * 0.8 ? "text-success" : "text-muted"}`}
            >
              {count} words. For these marks: {band.from} to {band.to}.
            </span>
          </div>
          {mark && (
            <div aria-live="polite" className="mt-3 text-[0.9375rem]">
              <p className="font-semibold">
                About {got} of {item.marks} marks
              </p>
              <ul className="mt-1.5 grid gap-1">
                {mark.points.map((point) => (
                  <li key={point.label} className="flex min-w-0 gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`font-semibold ${point.found ? "text-success" : "text-signal"}`}
                    >
                      {point.found ? "✓" : "+"}
                    </span>
                    <span className="min-w-0 text-pretty break-words">
                      <span className="sr-only">{point.found ? "There: " : "Missing: "}</span>
                      {point.label}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[0.8125rem] text-pretty text-muted">
                Judged by the ideas and the length. A teacher also looks at order, handwriting and
                diagrams.
              </p>
            </div>
          )}
        </div>
      )}
      {open && (
        <div className="ai-rise mt-4 min-w-0 rounded-2xl border border-line p-4 sm:p-6">
          <LessonBlocks
            blocks={item.answer}
            answered={new Set()}
            onAnswered={() => undefined}
            onTry={() => undefined}
          />
          <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
            {canSpeak() && (
              <button
                type="button"
                aria-pressed={reading}
                className={quietButton}
                onClick={() => {
                  if (reading) {
                    stopSpeaking();
                    setReading(false);
                  } else {
                    setReading(true);
                    speak(plain, "en-IN", () => setReading(false));
                  }
                }}
              >
                {reading ? "Stop reading" : "Read it to me"}
              </button>
            )}
            <button
              type="button"
              className={quietButton}
              onClick={() =>
                void navigator.clipboard
                  ?.writeText(`${item.question} [${String(item.marks)}]\n\n${plain}`)
                  .then(
                    () => setCopied(true),
                    () => undefined,
                  )
              }
            >
              {copied ? "Copied" : "Copy"}
            </button>
            {item.from === "notes" ? (
              <span className="text-[0.8125rem] text-muted">From your notes</span>
            ) : (
              <a
                href={desk.lessonHref(item.from.course, item.from.lesson)}
                target="_blank"
                rel="noreferrer"
                className="text-[0.8125rem] text-pretty underline underline-offset-4"
              >
                {item.from.courseTitle}: {item.from.title}
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** A line that ends at a word, with a sign that there was more. */
const short = (text: string) =>
  text.length <= 110 ? text : `${text.slice(0, 110).replace(/\s+\S*$/, "")}…`;
