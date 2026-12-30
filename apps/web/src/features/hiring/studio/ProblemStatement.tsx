import type { PublicTask } from "@witness/content";
import type { SolveType } from "@witness/shared";
import { useEffect, useState, type ReactNode } from "react";
import type { Brief } from "@/features/interview/briefs";
import { LessonBlocks } from "@/features/workspace/blocks/LessonBlocks";
import { RichText } from "@/features/workspace/blocks/RichText";
import { Difficulty } from "@/features/workspace/Difficulty";
import { tablesIn } from "./sql-tables";
import { ExampleCards, TestCases } from "@/features/workspace/statement/StatementParts";

/** A type in words, and how a value of it is written. */
const TYPES: Record<SolveType, [words: string, form: string]> = {
  int: ["a whole number", "42"],
  long: ["a large whole number", "42000000000"],
  double: ["a number with decimals", "0.375"],
  bool: ["true or false", "true"],
  string: ["a text", '"abc"'],
  "int[]": ["a list of whole numbers", "[3, 1, 2]"],
  "string[]": ["a list of texts", '["a", "b"]'],
  "int[][]": ["a list of rows, each a list of whole numbers", "[[1, 2], [3, 4]]"],
  list: ["a linked list, written as its values", "[1, 2, 3]"],
  tree: ["a binary tree, written level by level", "[1, 2, null, 3]"],
};
const LIMITS = /^(?:limits|constraints)$/i;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 min-w-0">
      <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
      <div className="mt-2 min-w-0 text-[0.9375rem] leading-relaxed text-pretty">{children}</div>
    </section>
  );
}

const Code = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[0.875em] break-words">
    {children}
  </code>
);

/**
 * A coding round's question in full: the situation, what to write, what goes in and comes out, the
 * limits, and every example with the reason for its answer.
 */
export function ProblemStatement({ task }: { task: PublicTask }) {
  const [brief, setBrief] = useState<Brief | null>(null);
  useEffect(() => {
    let live = true;
    import("@/features/interview/briefs").then(
      ({ BRIEFS }) => live && setBrief(BRIEFS[task.id] ?? null),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [task.id]);

  const at = task.statement.findIndex((block) => block.type === "h" && LIMITS.test(block.text));
  const list = at < 0 ? undefined : task.statement[at + 1];
  const limits = list?.type === "list" ? list.items : [];
  const sql = task.language === "sql";
  const told =
    at < 0
      ? // The tables are drawn below, so their INSERTs needn't be read.
        task.statement.filter((block) => !(sql && block.type === "code"))
      : task.statement.filter((_, i) => i !== at && !(limits.length > 0 && i === at + 1));
  const speed = limits.find((item) => /^Aim for/i.test(item));
  const rules = limits.filter((item) => item !== speed);
  const fn = task.solve?.fn;
  const cases = task.solve?.cases ?? [];
  const examples = task.examples.map((example, i) => {
    const args = cases[i]?.args;
    const why = brief?.why[i] ?? example.explanation;
    return {
      // Each value under its own name, as it's handed to the function.
      input:
        fn && args
          ? fn.params
              .map(([name], k) => `${name} = ${JSON.stringify(args[k])?.replaceAll(",", ", ")}`)
              .join("\n")
          : example.input,
      output: example.output,
      ...(why ? { explanation: why } : {}),
    };
  });

  return (
    <article aria-labelledby="round-problem" className="@container min-w-0 px-5 py-6 sm:px-7">
      <h1
        id="round-problem"
        className="text-[1.5rem] leading-tight font-semibold tracking-[-0.01em] text-balance"
      >
        {task.title}
      </h1>
      <ul aria-label="About this problem" className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <li className={`task-chip task-chip-${task.difficulty}`}>
          <Difficulty level={task.difficulty} />
        </li>
        {(task.tags ?? []).slice(0, 3).map((tag) => (
          <li key={tag} className="task-chip">
            {tag}
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-3 text-[0.9375rem] leading-relaxed text-pretty">
        {brief?.story.map((text) => (
          <p key={text}>
            <RichText text={text} />
          </p>
        ))}
      </div>
      {brief ? (
        <Part title="Your task">
          <LessonBlocks
            blocks={told}
            answered={new Set()}
            onAnswered={() => undefined}
            onTry={() => undefined}
          />
        </Part>
      ) : (
        <LessonBlocks
          blocks={told}
          answered={new Set()}
          onAnswered={() => undefined}
          onTry={() => undefined}
        />
      )}

      {task.language === "sql" && <SqlTables task={task} />}
      {fn && (
        <>
          <Part title="Function description">
            <p>
              Complete the function <Code>{fn.name}</Code> in the editor. It is called once for each
              test. Return the answer; printing it doesn&apos;t count.
            </p>
          </Part>
          <Part title="Input">
            <ul className="grid gap-2">
              {fn.params.map(([name, type]) => (
                <li key={name}>
                  <Code>{name}</Code> is {TYPES[type][0]}, like <Code>{TYPES[type][1]}</Code>
                </li>
              ))}
            </ul>
          </Part>
          <Part title="Output">
            <p>
              Return {TYPES[fn.returns][0]}, like <Code>{TYPES[fn.returns][1]}</Code>
              {fn.any ? ". The order of the answer doesn't matter." : "."}
            </p>
          </Part>
        </>
      )}

      <Part title="Constraints">
        {rules.length > 0 ? (
          <ul className="grid list-disc gap-1.5 pl-5 marker:text-signal">
            {rules.map((item) => (
              <li key={item}>
                <RichText text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {sql
              ? "One SELECT statement. It is also run on other rows in the same tables, so don't write values you can only see here."
              : "The inputs are small and always of the kind shown in the examples. Think about empty ones too."}
          </p>
        )}
        {speed && (
          <p className="mt-2.5">
            Expected time: <Code>{speed.replace(/^Aim for /i, "").replace(/\.$/, "")}</Code>. Get a
            right answer first, then make it fast.
          </p>
        )}
      </Part>

      <ExampleCards examples={examples} />
      {!fn && !sql && <TestCases checks={task.visibleChecks} />}

      <Part title="How it's checked">
        <p>
          Run checks your code against the examples, and against any case you add yourself. Submit
          also runs hidden tests: small ones, large ones and the edges of the limits.
        </p>
      </Part>
    </article>
  );
}

function Grid({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: string[][];
}) {
  return (
    <ScrollBox label={caption}>
      <table className="w-full border-collapse text-left font-mono text-[0.8125rem]">
        <caption className="px-3 py-2 text-left font-sans text-[0.875rem] font-semibold">
          {caption}
        </caption>
        {columns.length > 0 && (
          <thead>
            <tr className="border-y border-line bg-surface">
              {columns.map((name) => (
                <th key={name} scope="col" className="px-3 py-1.5 font-semibold whitespace-nowrap">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-line">
              {row.map((cell, k) => (
                <td
                  key={k}
                  className={`px-3 py-1 whitespace-nowrap ${cell === "NULL" ? "text-muted" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollBox>
  );
}
const ScrollBox = ({ label, children }: { label: string; children: ReactNode }) => (
  <div
    role="region"
    aria-label={label}
    // It scrolls sideways, so the keyboard needs to reach it.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    tabIndex={0}
    className="max-w-full min-w-0 overflow-x-auto rounded-xl border border-line"
  >
    {children}
  </div>
);

/** The tables a query reads, row by row, and what it should answer for them. */
function SqlTables({ task }: { task: PublicTask }) {
  const check = task.visibleChecks.find((entry) => entry.kind === "sql");
  if (!check) return null;
  const wanted = check.rows ?? [];
  return (
    <>
      <Part title="The tables">
        <div className="grid min-w-0 gap-3">
          {tablesIn(check.setup ?? "").map(({ name, columns, rows }) => (
            <Grid key={name} caption={name} columns={columns} rows={rows} />
          ))}
        </div>
      </Part>
      {wanted.length > 0 && (
        <Part title="Expected answer for these tables">
          <Grid
            caption={`${String(wanted.length)} rows${check.ordered ? ", in this order" : ", in any order"}`}
            columns={[]}
            rows={wanted.map((row) => row.map((cell) => (cell === null ? "NULL" : String(cell))))}
          />
        </Part>
      )}
    </>
  );
}
