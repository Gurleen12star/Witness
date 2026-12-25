import {
  COMPANY_KINDS,
  PLAN_DAYS,
  SIM_CARDS,
  checkCompany,
  companyPlan,
  roundsFor,
  topicById,
  type CompanyKind,
  type PlanDays,
  type PlanTask,
} from "@witness/content";
import { labCard } from "@witness/content/labs";
import { SIM_ROLES, type SimRoleId } from "@witness/shared";
import { useId, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { ADVERT_LIMIT, planDay, today, type HiringNotes, type SavedCheck } from "./hiring-store";
import { courseTitle, type DeskRoute } from "./model";
import { DoneMark, Meter, ViewHead } from "./parts";
import { Go } from "./RolePathView";
import { primaryButton, quietButton } from "./styles";

const field =
  "w-full rounded-lg border border-line-strong bg-canvas px-3.5 text-[0.9375rem] placeholder:text-muted focus:border-ink";

/** One advert in, one plan out: what it asks for, the rounds to expect, and 7, 30 or 90 days. */
export function CompanyCheckView({
  notes,
  onNotes,
  fallback,
  onNavigate,
}: {
  notes: HiringNotes;
  onNotes: (notes: HiringNotes) => void;
  fallback: SimRoleId | undefined;
  onNavigate: (route: DeskRoute) => void;
}) {
  const saved = notes.check;
  return (
    <div className="grid min-w-0 gap-10">
      <ViewHead
        title="Company Check"
        lead="Paste a job advert. You'll see what it really asks for, the rounds that kind of employer usually has, and a plan for the days you have left."
        action={
          saved ? (
            <button
              type="button"
              className={quietButton}
              onClick={() => onNotes({ ...notes, check: null })}
            >
              Check another advert
            </button>
          ) : undefined
        }
      />
      {saved ? (
        <Result
          saved={saved}
          onChange={(check) => onNotes({ ...notes, check })}
          onNavigate={onNavigate}
        />
      ) : (
        <Ask fallback={fallback} onCheck={(check) => onNotes({ ...notes, check })} />
      )}
    </div>
  );
}

function Ask({
  fallback,
  onCheck,
}: {
  fallback: SimRoleId | undefined;
  onCheck: (check: SavedCheck) => void;
}) {
  const id = useId();
  const [company, setCompany] = useState("");
  const [advert, setAdvert] = useState("");
  const [days, setDays] = useState<PlanDays>(30);
  const [problem, setProblem] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (advert.trim().length < 80) {
      setProblem(
        "Paste the whole advert, at least a few sentences. The more there is, the better the plan.",
      );
      document.getElementById(`${id}-advert`)?.focus();
      return;
    }
    const found = checkCompany({ company, advert });
    const guess = found.roleBecause.startsWith("The advert doesn't") ? fallback : undefined;
    onCheck({
      company: company.trim(),
      advert: advert.trim(),
      ...(guess ? { role: guess } : {}),
      days,
      made: today(),
      done: [],
    });
  };
  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="grid min-w-0 content-start gap-5">
        <label className="grid gap-1.5" htmlFor={`${id}-company`}>
          <span className="text-[0.875rem] font-medium">Company</span>
          <input
            id={`${id}-company`}
            value={company}
            onChange={(event) => setCompany(event.currentTarget.value)}
            maxLength={80}
            autoComplete="organization"
            placeholder="Its name, if you know it"
            className={`${field} h-11`}
          />
        </label>
        <label className="grid gap-1.5" htmlFor={`${id}-advert`}>
          <span className="text-[0.875rem] font-medium">The advert</span>
          <textarea
            id={`${id}-advert`}
            value={advert}
            onChange={(event) => {
              setAdvert(event.currentTarget.value);
              if (problem) setProblem("");
            }}
            maxLength={ADVERT_LIMIT}
            rows={11}
            aria-invalid={Boolean(problem)}
            aria-describedby={problem ? `${id}-problem` : undefined}
            placeholder="Paste the title, the tasks and what they ask for"
            className={`${field} resize-y py-3 leading-relaxed ${problem ? "border-signal" : ""}`}
          />
        </label>
        {problem && (
          <p id={`${id}-problem`} role="alert" className="text-[0.875rem] text-signal">
            {problem}
          </p>
        )}
        <fieldset className="min-w-0">
          <legend className="text-[0.875rem] font-medium">How long do you have?</legend>
          <DaysChoice days={days} onDays={setDays} />
        </fieldset>
        <button type="submit" className={`${primaryButton} h-11 justify-self-start px-6`}>
          Make my plan
        </button>
      </div>
      <aside className="grid min-w-0 content-start gap-4 rounded-2xl bg-surface p-5 text-[0.9375rem]">
        <h2 className="font-semibold">What happens with it</h2>
        <p className="text-pretty text-muted">
          The advert is read here in your browser and stays in it. Nothing is sent anywhere.
        </p>
        <p className="text-pretty text-muted">
          The check knows only what the advert says. It doesn&apos;t know the company&apos;s secret
          questions, and nobody who tells you otherwise does.
        </p>
      </aside>
    </form>
  );
}

function DaysChoice({ days, onDays }: { days: PlanDays; onDays: (days: PlanDays) => void }) {
  return (
    <div role="group" aria-label="Days" className="mt-2 inline-flex rounded-lg bg-surface p-1">
      {PLAN_DAYS.map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={days === n}
          onClick={() => onDays(n)}
          className="h-10 rounded-md px-5 text-[0.9375rem] font-medium text-muted tabular-nums transition-colors hover:text-ink aria-pressed:bg-canvas aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {n} days
        </button>
      ))}
    </div>
  );
}

function Result({
  saved,
  onChange,
  onNavigate,
}: {
  saved: SavedCheck;
  onChange: (check: SavedCheck) => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const id = useId();
  const check = useMemo(
    () =>
      checkCompany({
        company: saved.company,
        advert: saved.advert,
        role: saved.role,
        kind: saved.kind,
      }),
    [saved.company, saved.advert, saved.role, saved.kind],
  );
  const plan = useMemo(
    () =>
      companyPlan(
        check,
        saved.days,
        SIM_CARDS.filter((card) => card.role === check.role),
        courseTitle,
        (topic) => topicById(topic)?.title ?? topic,
      ),
    [check, saved.days],
  );
  const day = planDay(saved.made, saved.days);
  const keyOf = (block: number, task: number) => `${saved.days}-${block}-${task}`;
  const all = plan.flatMap((block, b) => block.tasks.map((_, t) => keyOf(b, t)));
  const finished = all.filter((key) => saved.done.includes(key)).length;
  const must = check.skills.filter((skill) => skill.must);
  const nice = check.skills.filter((skill) => !skill.must);
  const most = Math.max(1, ...check.skills.map((skill) => skill.times));

  return (
    <div className="grid min-w-0 gap-10">
      <section
        aria-label="What we read"
        className="dash-rise grid min-w-0 gap-5 rounded-2xl border border-line bg-canvas p-5 sm:p-6 md:grid-cols-2"
      >
        <Choice
          id={`${id}-role`}
          label="Role"
          value={check.role}
          because={check.roleBecause}
          options={SIM_ROLES.map((role) => [role.id, role.title])}
          onChange={(role) => onChange({ ...saved, role: role as SimRoleId, done: [] })}
        />
        <Choice
          id={`${id}-kind`}
          label="Kind of employer"
          value={check.kind}
          because={check.kindBecause}
          options={(Object.keys(COMPANY_KINDS) as CompanyKind[]).map((kind) => [
            kind,
            COMPANY_KINDS[kind].label,
          ])}
          onChange={(kind) => onChange({ ...saved, kind: kind as CompanyKind })}
        />
        {check.years !== null && check.years > 0 && (
          <p className="text-[0.9375rem] text-pretty md:col-span-2">
            It asks for {check.years} {check.years === 1 ? "year" : "years"} of experience. If you
            have less but can show two projects close to the work, apply anyway: such numbers are
            often a wish.
          </p>
        )}
      </section>

      {check.flags.length > 0 && (
        <ul aria-label="Worth asking about" className="grid gap-3">
          {check.flags.map((flag) => (
            <li
              key={flag}
              className="rounded-xl border border-signal/50 bg-signal-soft px-4 py-3 text-[0.9375rem] text-pretty"
            >
              {flag}
            </li>
          ))}
        </ul>
      )}

      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <section aria-labelledby={`${id}-skills`} className="grid min-w-0 content-start gap-4">
          <HoverHeading id={`${id}-skills`} className="text-[1.375rem] font-semibold">
            What it asks for
          </HoverHeading>
          {check.skills.length === 0 ? (
            <p className="text-[0.9375rem] text-muted">
              No skill we know by name. The plan follows the role&apos;s own path instead.
            </p>
          ) : (
            <ul className="grid gap-3">
              {must.map((skill, i) => (
                <li
                  key={skill.id}
                  className="grid min-w-0 grid-cols-[minmax(0,11rem)_minmax(0,1fr)] items-center gap-4"
                >
                  <span className="min-w-0 text-[0.9375rem] font-medium break-words">
                    {skill.label}
                  </span>
                  <span
                    className="ask-bar block h-2.5 rounded-full bg-signal"
                    style={
                      {
                        width: `${Math.max(14, (100 * skill.times) / most)}%`,
                        "--i": i,
                      } as CSSProperties
                    }
                    role="img"
                    aria-label={`named ${skill.times} ${skill.times === 1 ? "time" : "times"}`}
                  />
                </li>
              ))}
            </ul>
          )}
          {nice.length > 0 && (
            <p className="text-[0.875rem] text-pretty text-muted">
              Nice to have: {nice.map((skill) => skill.label).join(", ")}.
            </p>
          )}
        </section>
        <section aria-labelledby={`${id}-rounds`} className="grid min-w-0 content-start gap-4">
          <HoverHeading id={`${id}-rounds`} className="text-[1.375rem] font-semibold">
            Rounds you can expect
          </HoverHeading>
          <ol className="grid gap-3">
            {roundsFor(check.kind).map((round, i) => (
              <li key={round.name} className="flex min-w-0 gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-[0.8125rem] font-semibold tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{round.name}</span>
                  <span className="block text-[0.875rem] text-pretty text-muted">{round.what}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="text-[0.8125rem] text-muted">
            Typical for {COMPANY_KINDS[check.kind].label.toLowerCase()} employers. Ask the recruiter
            for the real ones: it&apos;s a normal question.
          </p>
        </section>
      </div>

      <section aria-labelledby={`${id}-plan`} className="grid min-w-0 gap-6">
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <HoverHeading
              id={`${id}-plan`}
              className="text-[1.5rem] font-semibold tracking-[-0.01em]"
            >
              {`Your ${saved.days} days`}
            </HoverHeading>
            <p role="status" className="mt-1 text-[0.9375rem] text-muted tabular-nums">
              Today is day {day}. {finished} of {all.length} things done.
            </p>
          </div>
          <DaysChoice
            days={saved.days}
            onDays={(days) => onChange({ ...saved, days, made: today() })}
          />
        </div>
        <Meter share={all.length ? finished / all.length : 0} label="Plan done" />
        <ol className="grid min-w-0 gap-5">
          {plan.map((block, b) => {
            const now = day >= block.from && day <= block.to;
            return (
              <li
                key={block.title}
                className={`dash-rise grid min-w-0 gap-x-6 gap-y-4 rounded-2xl border bg-canvas p-5 sm:p-6 md:grid-cols-[13rem_minmax(0,1fr)] ${now ? "border-signal/60" : "border-line"}`}
                style={{ "--dash-delay": `${b * 70}ms` } as CSSProperties}
              >
                <div className="min-w-0">
                  <p className="text-[0.875rem] text-muted tabular-nums">
                    {block.from === block.to
                      ? `Day ${block.from}`
                      : `Days ${block.from} to ${block.to}`}
                    {now && <span className="ml-2 font-medium text-signal">Now</span>}
                  </p>
                  <h3 className="mt-0.5 text-[1.125rem] leading-snug font-semibold">
                    {block.title}
                  </h3>
                  <p className="mt-1 text-[0.875rem] text-pretty text-muted">{block.why}</p>
                </div>
                <ul className="grid min-w-0 content-start gap-2">
                  {block.tasks.map((task, t) => {
                    const key = keyOf(b, t);
                    const done = saved.done.includes(key);
                    return (
                      <TaskRow
                        key={key}
                        task={task}
                        done={done}
                        onDone={() =>
                          onChange({
                            ...saved,
                            done: done
                              ? saved.done.filter((entry) => entry !== key)
                              : [...saved.done, key],
                          })
                        }
                        onNavigate={onNavigate}
                      />
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Choice({
  id,
  label,
  value,
  because,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  because: string;
  options: (readonly [string, string])[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[0.875rem] font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        className={`${field} h-11`}
      >
        {options.map(([option, title]) => (
          <option key={option} value={option}>
            {title}
          </option>
        ))}
      </select>
      <p className="text-[0.8125rem] text-pretty text-muted">{because}</p>
    </div>
  );
}

function routeOf(task: PlanTask): DeskRoute | null {
  switch (task.to.kind) {
    case "course":
      return { tab: "learn", course: task.to.id };
    case "topic":
      return { tab: "hiring", topic: task.to.id };
    case "sim":
      return { tab: "simulation", round: task.to.id };
    case "lab":
      return { tab: "lab", lab: task.to.id };
    case "say":
      return null;
  }
}

function TaskRow({
  task,
  done,
  onDone,
  onNavigate,
}: {
  task: PlanTask;
  done: boolean;
  onDone: () => void;
  onNavigate: (route: DeskRoute) => void;
}) {
  const to = routeOf(task);
  const text =
    task.to.kind === "lab" ? `Lab: ${labCard(task.to.id)?.title ?? "see it move"}` : task.text;
  return (
    <li className="flex min-w-0 items-start gap-1 rounded-xl border border-line pr-4">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Done: ${text}`}
        onClick={onDone}
        className="grid size-11 shrink-0 place-items-center rounded-xl"
      >
        <span aria-hidden="true">
          <DoneMark done={done} label="" />
        </span>
      </button>
      <span className={`min-w-0 py-2.5 text-[0.9375rem] text-pretty ${done ? "text-muted" : ""}`}>
        {to ? (
          <Go
            to={to}
            onNavigate={onNavigate}
            className="underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-signal"
          >
            {text}
          </Go>
        ) : (
          text
        )}
      </span>
    </li>
  );
}
