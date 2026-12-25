import { useId, useState, type FormEvent } from "react";
import { LIMITS, linkOf, shortLink, type Entry, type PartId } from "./portfolio";

const WORDS: Record<
  PartId,
  {
    title: string;
    add: string;
    empty: string;
    names: { title: string; place: string };
    hint: string;
  }
> = {
  projects: {
    title: "Projects",
    add: "Add a project",
    empty: "Interviewers ask about projects first. Add one you can explain line by line.",
    names: { title: "What it's called", place: "Built with" },
    hint: "What it does, what was hard, and what you'd do differently.",
  },
  experience: {
    title: "Experience",
    add: "Add experience",
    empty: "An internship, freelance work or a role in a club all count.",
    names: { title: "Your role", place: "Where" },
    hint: "What you did, and what came of it. Numbers help.",
  },
  education: {
    title: "Education",
    add: "Add education",
    empty: "Your degree or school, with the years and your marks if you like.",
    names: { title: "Degree or class", place: "College or school" },
    hint: "Marks, main subjects, or your final project.",
  },
  wins: {
    title: "Certificates and wins",
    add: "Add one",
    empty: "A certificate, a hackathon, a rank or a paper.",
    names: { title: "What", place: "From whom" },
    hint: "What you had to do for it.",
  },
};
const small =
  "inline-flex h-9 items-center rounded-lg border border-line-strong bg-canvas px-3 text-[0.8125rem] font-medium transition-colors hover:border-ink disabled:opacity-50";

/** One part of the CV: its lines, and a form in place to add or change one. */
export function Entries({
  part,
  entries,
  onChange,
}: {
  part: PartId;
  entries: readonly Entry[];
  onChange: (entries: Entry[]) => void;
}) {
  const words = WORDS[part];
  const [open, setOpen] = useState<string | null>(null);
  const move = (at: number, by: number) => {
    const next = [...entries];
    const [one] = next.splice(at, 1);
    if (one) next.splice(at + by, 0, one);
    onChange(next);
  };
  return (
    <section
      id={`profile-${part}`}
      aria-label={words.title}
      className="profile-part min-w-0 scroll-mt-24 rounded-2xl border border-line bg-canvas p-5 sm:p-6"
      data-empty={entries.length === 0 || undefined}
    >
      <div className="flex min-w-0 items-center justify-between gap-3">
        <h2 className="text-[1.125rem] font-semibold">{words.title}</h2>
        {open === null && entries.length < LIMITS.entries && (
          <button type="button" data-noprint="" className={small} onClick={() => setOpen("new")}>
            {words.add}
          </button>
        )}
      </div>
      {entries.length === 0 && open === null && (
        <p className="mt-2 text-[0.9375rem] text-pretty text-muted">{words.empty}</p>
      )}
      <ul className="mt-1 grid min-w-0">
        {entries.map((entry, i) =>
          open === entry.id ? (
            <li key={entry.id} className="py-4">
              <EntryForm
                part={part}
                entry={entry}
                onCancel={() => setOpen(null)}
                onSave={(next) => {
                  onChange(entries.map((one) => (one.id === entry.id ? next : one)));
                  setOpen(null);
                }}
                onDelete={() => {
                  onChange(entries.filter((one) => one.id !== entry.id));
                  setOpen(null);
                }}
              />
            </li>
          ) : (
            <li
              key={entry.id}
              className="group/entry grid min-w-0 gap-x-4 gap-y-1 border-b border-line py-4 last:border-b-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <div className="min-w-0">
                <h3 className="text-[1rem] font-semibold text-pretty break-words">{entry.title}</h3>
                {entry.place && (
                  <p className="text-[0.9375rem] break-words text-muted">{entry.place}</p>
                )}
                {entry.text && (
                  <p className="mt-1.5 max-w-[68ch] text-[0.9375rem] leading-relaxed text-pretty break-words whitespace-pre-line">
                    {entry.text}
                  </p>
                )}
                {linkOf(entry.link) && (
                  <a
                    href={linkOf(entry.link) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-block text-[0.875rem] font-medium break-all text-signal underline-offset-4 hover:underline"
                  >
                    {shortLink(linkOf(entry.link) ?? "https://x.y")}
                    <span className="sr-only">, opens in a new tab</span>
                  </a>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap items-start gap-x-3 gap-y-1 text-[0.8125rem] sm:flex-col sm:items-end">
                {entry.when && <span className="text-muted tabular-nums">{entry.when}</span>}
                <span data-noprint="" className="flex gap-3 font-medium">
                  {i > 0 && (
                    <button
                      type="button"
                      aria-label={`Move ${entry.title} up`}
                      className="text-muted hover:text-ink"
                      onClick={() => move(i, -1)}
                    >
                      Up
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Change ${entry.title}`}
                    className="underline-offset-4 hover:underline"
                    onClick={() => setOpen(entry.id)}
                  >
                    Change
                  </button>
                </span>
              </div>
            </li>
          ),
        )}
      </ul>
      {open === "new" && (
        <div className="mt-4">
          <EntryForm
            part={part}
            onCancel={() => setOpen(null)}
            onSave={(next) => {
              onChange([next, ...entries]);
              setOpen(null);
            }}
          />
        </div>
      )}
    </section>
  );
}

function EntryForm({
  part,
  entry,
  onSave,
  onCancel,
  onDelete,
}: {
  part: PartId;
  entry?: Entry;
  onSave: (entry: Entry) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const id = useId();
  const words = WORDS[part];
  const [value, setValue] = useState<Entry>(
    entry ?? { id: "", title: "", place: "", when: "", link: "", text: "" },
  );
  const [problem, setProblem] = useState<string | null>(null);
  const field = (key: "title" | "place" | "when" | "link", label: string, hint = "") => (
    <label className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
      {label}
      <input
        value={value[key]}
        maxLength={key === "link" ? 300 : LIMITS[key]}
        placeholder={hint}
        onChange={(event) => setValue({ ...value, [key]: event.currentTarget.value })}
        className="h-10 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.9375rem] font-normal focus:border-ink focus:outline-none"
      />
    </label>
  );
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.title.trim()) return setProblem(`“${words.names.title}” is empty.`);
    if (value.link.trim() && !linkOf(value.link))
      return setProblem("The link isn't a web address. For example: github.com/you/project");
    onSave({
      id: value.id || `e${Date.now().toString(36)}`,
      title: value.title.trim(),
      place: value.place.trim(),
      when: value.when.trim(),
      link: value.link.trim(),
      text: value.text.trim(),
    });
  };
  return (
    <form
      noValidate
      onSubmit={submit}
      className="dash-rise grid min-w-0 gap-3 rounded-xl bg-surface p-4"
    >
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {field("title", words.names.title)}
        {field("place", words.names.place)}
        {field("when", "When", "Aug 2025 to now")}
        {field("link", "Link", part === "projects" ? "github.com/you/project" : "")}
      </div>
      <label htmlFor={`${id}-text`} className="grid min-w-0 gap-1 text-[0.8125rem] font-medium">
        In a few sentences
        <textarea
          id={`${id}-text`}
          rows={3}
          value={value.text}
          maxLength={LIMITS.text}
          placeholder={words.hint}
          onChange={(event) => setValue({ ...value, text: event.currentTarget.value })}
          className="w-full min-w-0 resize-y rounded-lg border border-line-strong bg-canvas px-3 py-2 text-[0.9375rem] font-normal focus:border-ink focus:outline-none"
        />
      </label>
      {problem && (
        <p role="alert" className="text-[0.8125rem] text-[#b91c1c] dark:text-[#f87171]">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-lg bg-ink px-4 text-[0.8125rem] font-semibold text-canvas"
        >
          Save
        </button>
        <button type="button" className={small} onClick={onCancel}>
          Cancel
        </button>
        {onDelete && (
          <button type="button" className={`${small} ml-auto`} onClick={onDelete}>
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
