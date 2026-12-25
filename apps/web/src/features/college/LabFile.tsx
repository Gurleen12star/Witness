import type { Lab } from "@witness/content/college";
import { useState } from "react";
import { primaryButton, quietButton } from "@/features/desk/styles";
import { NAME_OF } from "./run";
import type { LabWork } from "./store";

/** The practical file, put together from what the student wrote; what's still open says so. */
export function LabFile({ lab, work }: { lab: Lab; work: LabWork }) {
  const [copied, setCopied] = useState(false);
  const parts: { title: string; text: string; own: boolean; code?: boolean }[] = [
    { title: "Aim", text: work.aim?.trim() || lab.aim, own: Boolean(work.aim?.trim()) },
    { title: "Requirements", text: lab.software.join("\n"), own: true },
    { title: "Objectives", text: lab.objectives.map((one) => `• ${one}`).join("\n"), own: true },
    { title: "Theory", text: work.theory?.trim() || "", own: Boolean(work.theory?.trim()) },
    {
      title: "Algorithm",
      text: work.steps?.trim() || "",
      own: Boolean(work.steps?.trim()),
    },
    {
      title: `Program (${NAME_OF[(work.language as keyof typeof NAME_OF | undefined) ?? lab.language] ?? "code"})`,
      text: work.code?.trim() || "",
      own: Boolean(work.code?.trim()),
      code: true,
    },
    { title: "Result", text: work.result?.trim() || "", own: Boolean(work.result?.trim()) },
    { title: "Learning outcomes", text: lab.learn.map((one) => `• ${one}`).join("\n"), own: true },
  ];
  const text = [
    lab.title,
    ...parts.map((part) => `${part.title}\n${part.text || "(to be written)"}`),
  ].join("\n\n");
  const open = parts.filter((part) => !part.text).map((part) => part.title.replace(/ \(.*/, ""));
  const print = () => {
    const sheet = window.open("", "_blank", "width=820,height=1000");
    if (!sheet) return;
    const page = sheet.document;
    page.title = lab.title;
    const style = page.createElement("style");
    style.textContent =
      "body{font:12pt/1.6 Georgia,serif;margin:22mm;color:#000}h1{font-size:18pt}h2{font-size:13pt;margin:18px 0 4px}p{white-space:pre-line;margin:0}pre{font:10pt/1.45 monospace;white-space:pre-wrap;border:1px solid #999;padding:10px}";
    page.head.append(style);
    const title = page.createElement("h1");
    title.textContent = lab.title;
    page.body.append(title);
    for (const part of parts) {
      const head = page.createElement("h2");
      head.textContent = part.title;
      const body = page.createElement(part.code ? "pre" : "p");
      body.textContent = part.text || "";
      page.body.append(head, body);
    }
    sheet.focus();
    sheet.print();
  };
  return (
    <article className="min-w-0">
      <h2 className="text-[1.5rem] font-semibold tracking-[-0.015em]">My practical file</h2>
      <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] text-pretty text-muted">
        {open.length
          ? `Still to write: ${open.join(", ").toLowerCase()}.`
          : "Everything is there. Copy it, print it, or write it by hand into your file."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          className={primaryButton}
          onClick={() =>
            void navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => undefined,
            )
          }
        >
          {copied ? "Copied" : "Copy it all"}
        </button>
        <button type="button" className={quietButton} onClick={print}>
          Print or save as PDF
        </button>
      </div>
      <div className="mt-6 min-w-0 rounded-2xl border border-line p-5 sm:p-7">
        <h3 className="text-[1.25rem] font-semibold text-balance break-words">{lab.title}</h3>
        {parts.map((part) => (
          <section key={part.title} className="mt-5 min-w-0">
            <h4 className="font-semibold">{part.title}</h4>
            {part.text ? (
              part.code ? (
                <pre className="mt-1.5 overflow-x-auto rounded-lg bg-[var(--code-bg)] p-3 font-mono text-[0.8125rem]">
                  {part.text}
                </pre>
              ) : (
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-pretty break-words whitespace-pre-line">
                  {part.text}
                </p>
              )
            ) : (
              <p className="mt-1 text-[0.9375rem] text-muted">Not written yet.</p>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
