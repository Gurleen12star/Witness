import { pageHref } from "@/config/site";
import {
  AGENT_ROUND_TEST,
  COMPANY_KINDS,
  COMPANY_SHEETS,
  INTERVIEW_TOPICS,
  companyById,
  roundsFor,
  topicById,
  type CompanyKind,
  type CompanySheet,
  type InterviewTopic,
  type InterviewTopicId,
} from "@witness/content";
import { useEffect, useState } from "react";
import { courseById, type AiRoute } from "./model";
import { GlowCard, GlowTitle } from "@/components/effects/GlowCard";
import { HoverHeading } from "@/components/effects/HoverHeading";
import { Tag, ViewHead } from "./parts";
import { card, primaryButton, quietButton } from "./styles";

const HONEST =
  "These sheets are built from public job descriptions and the usual shape of interviews for each kind of employer. The questions are Witness's own, not leaked ones. Hiring changes every season, so check the company's careers page too.";

/** Company sheets and topic sheets for data and AI interviews. */
export function InterviewTab({
  company,
  topic,
  mine,
  onNavigate,
}: {
  company: string | undefined;
  topic: InterviewTopicId | undefined;
  /** Companies the student named in the questionnaire. */
  mine: readonly string[];
  onNavigate: (route: AiRoute) => void;
}) {
  const sheet = company ? companyById(company) : undefined;
  const open = topic ? topicById(topic) : undefined;
  if (sheet) return <CompanyView sheet={sheet} onNavigate={onNavigate} />;
  if (open) return <TopicView topic={open} onNavigate={onNavigate} />;
  return <Overview mine={mine} onNavigate={onNavigate} />;
}

function Overview({
  mine,
  onNavigate,
}: {
  mine: readonly string[];
  onNavigate: (route: AiRoute) => void;
}) {
  const [kind, setKind] = useState<CompanyKind | "all">("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = COMPANY_SHEETS.filter(
    (c) =>
      (kind === "all" || c.kind === kind) &&
      (!q || c.name.toLowerCase().includes(q) || c.roles.some((r) => r.toLowerCase().includes(q))),
  ).sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)));
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        title="Interview prep"
        lead={`${COMPANY_SHEETS.length} company sheets and ${INTERVIEW_TOPICS.length} topic sheets with questions written for each skill.`}
      />
      <section
        aria-labelledby="agent-round-h"
        className="ai-rise grid min-w-0 gap-4 rounded-2xl border border-signal/40 bg-canvas p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-6"
      >
        <div className="min-w-0">
          <p className="text-[0.75rem] font-semibold text-signal">New campus round</p>
          <h2 id="agent-round-h" className="mt-1 text-[1.125rem] font-semibold">
            The AI agent round, on a clock
          </h2>
          <p className="mt-1 max-w-[62ch] text-[0.875rem] text-muted">
            A file of stubs such as <code className="font-mono">cosine_similarity(a, b)</code> to
            finish in 45 minutes, with no AI to help. Learn it in Agents module 4, then take the
            timed round: three functions, pasting off, Witty off.
          </p>
        </div>
        <a
          href={pageHref("learn", { from: "ai", query: `?test=${AGENT_ROUND_TEST.id}` })}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-signal px-5 text-[0.9375rem] font-semibold text-on-signal"
        >
          Take the 45-minute round
        </a>
      </section>
      <section aria-labelledby="topics-h" className="grid min-w-0 gap-3">
        <HoverHeading id="topics-h" className="text-[1.125rem] font-semibold">
          By topic
        </HoverHeading>
        <ul className="grid min-w-0 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {INTERVIEW_TOPICS.map((t, i) => (
            <li key={t.id} style={{ "--i": i } as React.CSSProperties} className="ai-rise min-w-0">
              <button
                type="button"
                onClick={() => onNavigate({ tab: "interview", topic: t.id })}
                className="ai-lift grid h-full w-full gap-0.5 rounded-xl border border-line px-3 py-2.5 text-left hover:border-line-strong"
              >
                <span className="text-[0.875rem] font-semibold break-words">{t.title}</span>
                <span className="text-[0.72rem] text-muted">{t.questions.length} questions</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="companies-h" className="grid min-w-0 gap-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <HoverHeading id="companies-h" className="text-[1.125rem] font-semibold">
            By company
          </HoverHeading>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="Search companies or roles"
            aria-label="Search companies"
            className="h-9 w-full min-w-0 rounded-lg border border-line-strong bg-canvas px-3 text-[0.875rem] sm:w-64"
          />
        </div>
        <div
          className="flex min-w-0 flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Kind of company"
        >
          {(["all", ...Object.keys(COMPANY_KINDS)] as (CompanyKind | "all")[]).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors ${kind === k ? "border-ink bg-ink text-canvas" : "border-line-strong hover:border-ink"}`}
            >
              {k === "all" ? "All" : COMPANY_KINDS[k].label}
            </button>
          ))}
        </div>
        <ul
          key={kind}
          className="glow-grid grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {shown.map((c, i) => (
            <GlowCard
              as="li"
              key={c.id}
              style={{ "--i": Math.min(i, 12) } as React.CSSProperties}
              className={`ai-rise min-w-0 rounded-2xl border bg-canvas ${mine.includes(c.id) ? "border-signal/45" : "border-line hover:border-line-strong"}`}
            >
              <button
                type="button"
                onClick={() => onNavigate({ tab: "interview", company: c.id })}
                className="grid h-full w-full gap-2 rounded-2xl p-4 text-left sm:p-5"
              >
                <span className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 font-semibold" data-title-bounds>
                    <GlowTitle text={c.name} />
                  </span>
                  {mine.includes(c.id) && <Tag tone="signal">Yours</Tag>}
                </span>
                <span className="text-[0.75rem] text-muted">{COMPANY_KINDS[c.kind].label}</span>
                <span className="line-clamp-2 text-[0.8125rem] text-muted">
                  {c.roles.join(", ")}
                </span>
              </button>
            </GlowCard>
          ))}
          {!shown.length && (
            <li className="text-[0.875rem] text-muted">No company matches. Try another name.</li>
          )}
        </ul>
      </section>
      <p className="text-[0.78rem] text-muted">{HONEST}</p>
    </div>
  );
}

function CompanyView({
  sheet,
  onNavigate,
}: {
  sheet: CompanySheet;
  onNavigate: (route: AiRoute) => void;
}) {
  const rounds = roundsFor(sheet.kind);
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "interview" })}
          >
            ← Interview prep
          </button>
        }
        title={sheet.name}
        lead={COMPANY_KINDS[sheet.kind].blurb}
      />
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid min-w-0 content-start gap-6">
          <section aria-label="Roles" className="grid gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Roles they hire for</h2>
            <div className="flex flex-wrap gap-1.5">
              {sheet.roles.map((r) => (
                <Tag key={r}>{r}</Tag>
              ))}
            </div>
          </section>
          <section aria-label="Where ML shows up" className="grid gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Where ML shows up in their products</h2>
            <ul className="grid gap-1.5">
              {sheet.where.map((w) => (
                <li key={w} className="rounded-lg bg-surface px-3 py-2 text-[0.875rem]">
                  {w}
                </li>
              ))}
            </ul>
            <p className="text-[0.78rem] text-muted">
              Good case-round practice: pick one and design the model end to end.
            </p>
          </section>
          <section aria-label="Typical rounds" className="grid gap-2">
            <h2 className="text-[1.0625rem] font-semibold">Typical rounds</h2>
            <ol className="grid gap-2">
              {rounds.map((round, i) => (
                <li key={round.name} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3">
                  <span className="grid size-7 place-items-center rounded-full border border-line-strong font-mono text-[0.72rem] font-semibold">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{round.name}</p>
                    <p className="text-[0.8125rem] text-muted">{round.what}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section aria-label="Topics" className="grid min-w-0 content-start gap-3">
          <h2 className="text-[1.0625rem] font-semibold">What to prepare</h2>
          {sheet.topics.map((id) => {
            const t = topicById(id);
            return t ? (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate({ tab: "interview", topic: id })}
                className={`${card} flex items-center justify-between gap-3 text-left`}
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{t.title}</span>
                  <span className="block truncate text-[0.8125rem] text-muted">
                    {t.questions[0]?.q}
                  </span>
                </span>
                <span className="shrink-0 text-[0.75rem] text-muted tabular-nums">
                  {t.questions.length} questions
                </span>
              </button>
            ) : null;
          })}
        </section>
      </div>
      <p className="text-[0.78rem] text-muted">{HONEST}</p>
    </div>
  );
}

function TopicView({
  topic,
  onNavigate,
}: {
  topic: InterviewTopic;
  onNavigate: (route: AiRoute) => void;
}) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [mock, setMock] = useState(false);
  return (
    <div className="grid min-w-0 gap-8">
      <ViewHead
        eyebrow={
          <button
            type="button"
            className="font-medium hover:text-ink"
            onClick={() => onNavigate({ tab: "interview" })}
          >
            ← Interview prep
          </button>
        }
        title={topic.title}
        lead="Answer out loud first, then open the outline and check what you missed."
        action={
          <button type="button" className={primaryButton} onClick={() => setMock((m) => !m)}>
            {mock ? "Close the mock" : "Mock interview"}
          </button>
        }
      />
      {mock && <Mock topic={topic} />}
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-[0.8125rem] text-muted">
        Learn it in
        {topic.courses.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate({ tab: "learn", course: id })}
            className="rounded-full border border-line-strong px-2.5 py-0.5 font-medium text-ink hover:border-ink"
          >
            {courseById(id)?.title ?? id}
          </button>
        ))}
      </div>
      <ol className="grid min-w-0 gap-2">
        {topic.questions.map((question, i) => {
          const shown = open.has(i);
          return (
            <li
              key={question.q}
              style={{ "--i": i } as React.CSSProperties}
              className="ai-rise min-w-0 rounded-2xl border border-line"
            >
              <button
                type="button"
                aria-expanded={shown}
                onClick={() =>
                  setOpen((s) => {
                    const n = new Set(s);
                    if (n.has(i)) n.delete(i);
                    else n.add(i);
                    return n;
                  })
                }
                className="flex w-full min-w-0 items-start gap-3 px-4 py-3 text-left"
              >
                <span className="mt-0.5 shrink-0 font-mono text-[0.75rem] text-muted tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 font-medium break-words">{question.q}</span>
                {question.level === "deeper" && <Tag tone="signal">Deeper</Tag>}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className={`mt-0.5 size-4 shrink-0 text-muted transition-transform duration-200 ${shown ? "rotate-180" : ""}`}
                  fill="currentColor"
                >
                  <path d="M5.5 8 10 12.5 14.5 8Z" />
                </svg>
              </button>
              <div
                className={`grid transition-[grid-template-rows] duration-300 ${shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="border-t border-line px-4 py-3 pl-11">
                    <p className="mb-1 text-[0.75rem] font-semibold text-muted">
                      A good answer covers
                    </p>
                    <ul className="grid list-disc gap-1 pl-4 text-[0.875rem] marker:text-signal">
                      {question.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Fisher–Yates: every order equally likely. */
function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

/** One question at a time with a two-minute clock: say the answer, then compare. */
function Mock({ topic }: { topic: InterviewTopic }) {
  const [order] = useState(() => shuffle(topic.questions.map((_, i) => i)));
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(120);
  const [reveal, setReveal] = useState(false);
  const question = topic.questions[order[at] ?? 0];
  useEffect(() => {
    if (reveal || left <= 0) return;
    const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left, reveal]);
  if (!question) return null;
  const done = at >= order.length - 1;
  return (
    <section
      aria-label="Mock interview"
      className="ai-rise grid min-w-0 gap-4 rounded-2xl border border-signal/40 bg-signal-soft p-5"
    >
      <div className="flex min-w-0 items-center justify-between gap-3 text-[0.8125rem]">
        <span>
          Question {at + 1} of {order.length}
        </span>
        <span
          className={`font-mono tabular-nums ${left <= 20 ? "text-signal" : ""}`}
          aria-live="off"
        >
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </span>
      </div>
      <p className="text-[1.125rem] font-semibold break-words">{question.q}</p>
      {reveal ? (
        <ul className="grid list-disc gap-1 pl-5 text-[0.9rem] marker:text-signal">
          {question.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.875rem] text-muted">
          Answer out loud as if the interviewer is listening. Two minutes is plenty.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {!reveal && (
          <button type="button" className={primaryButton} onClick={() => setReveal(true)}>
            I&apos;ve answered: show the outline
          </button>
        )}
        {reveal && !done && (
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              setAt((n) => n + 1);
              setReveal(false);
              setLeft(120);
            }}
          >
            Next question
          </button>
        )}
        {reveal && done && (
          <p className="text-[0.875rem] font-medium">
            That&apos;s the set. Close the mock and revisit the ones you missed.
          </p>
        )}
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            setAt(0);
            setReveal(false);
            setLeft(120);
          }}
        >
          Start over
        </button>
      </div>
    </section>
  );
}
