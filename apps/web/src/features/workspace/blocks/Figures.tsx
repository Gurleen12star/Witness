import type { FigureId } from "@witness/shared";
import type { ReactNode } from "react";

/**
 * The lesson figures, drawn in the same ink line style as the rest of Witness, so they follow the
 * theme. Each says in words what it shows, for screen readers.
 */
const FIGURES: Record<FigureId, { label: string; viewBox: string; art: ReactNode }> = {
  "page-anatomy": {
    label:
      "A web page as nested boxes: html holds head and body. The head holds the title, shown on the browser tab. The body holds what the visitor sees.",
    viewBox: "0 0 520 260",
    art: (
      <>
        <rect x="12" y="12" width="496" height="236" rx="12" />
        <path d="M12 46h496" />
        <circle cx="34" cy="29" r="5" />
        <circle cx="52" cy="29" r="5" />
        <path d="M80 46V22q0-6 6-6h120q6 0 6 6v24" className="fill-signal-soft" />
        <Label x={146} y={36} tone="signal">
          title
        </Label>
        <rect x="32" y="66" width="456" height="164" rx="8" strokeDasharray="5 5" />
        <Label x={56} y={86} anchor="start">
          {"<html>"}
        </Label>
        <rect x="52" y="98" width="150" height="112" rx="6" />
        <Label x={127} y={120}>
          {"<head>"}
        </Label>
        <Note x={127} y={146}>
          title, charset,
        </Note>
        <Note x={127} y={164}>
          viewport
        </Note>
        <Note x={127} y={194}>
          not shown
        </Note>
        <rect x="220" y="98" width="248" height="112" rx="6" className="fill-signal-soft" />
        <Label x={344} y={120} tone="signal">
          {"<body>"}
        </Label>
        <path d="M244 142h120M244 160h180M244 178h150" />
        <Note x={344} y={202}>
          what visitors see
        </Note>
      </>
    ),
  },
  "tag-anatomy": {
    label:
      'An element: <p class="note">Hello</p>. The opening tag <p class="note"> holds an attribute, class="note"; then the content, Hello; then the closing tag </p>, with a slash.',
    viewBox: "0 0 520 170",
    art: (
      <>
        <text
          x="260"
          y="86"
          textAnchor="middle"
          className="fill-ink font-mono text-[25px]"
          stroke="none"
        >
          <tspan className="fill-code-function">{"<p "}</tspan>
          <tspan className="fill-code-type">class</tspan>
          <tspan>=</tspan>
          <tspan className="fill-code-string">"note"</tspan>
          <tspan className="fill-code-function">{">"}</tspan>
          <tspan>Hello</tspan>
          <tspan className="fill-code-function">{"</p>"}</tspan>
        </text>
        <path d="M58 100v10h214v-10" />
        <Note x={165} y={130}>
          opening tag
        </Note>
        <path d="M100 62V52h164v10" className="stroke-signal" />
        <Label x={182} y={40} tone="signal">
          attribute: name="value"
        </Label>
        <path d="M282 100v10h64v-10" />
        <Note x={314} y={130}>
          content
        </Note>
        <path d="M356 100v10h104v-10" />
        <Note x={408} y={130}>
          closing tag
        </Note>
        <Note x={408} y={150}>
          (note the /)
        </Note>
      </>
    ),
  },
  nesting: {
    label:
      "Nesting: elements sit inside each other like boxes. The body holds a list; the list holds items. Each closes before the one around it.",
    viewBox: "0 0 520 230",
    art: (
      <>
        <rect x="20" y="16" width="480" height="198" rx="10" />
        <Label x={44} y={40} anchor="start">
          {"<body>"}
        </Label>
        <rect x="48" y="56" width="424" height="136" rx="8" className="fill-signal-soft" />
        <Label x={72} y={80} anchor="start" tone="signal">
          {"<ul>"}
        </Label>
        {[0, 1, 2].map((index) => (
          <g key={index}>
            <rect
              x={78 + index * 130}
              y="98"
              width="112"
              height="72"
              rx="6"
              className="fill-canvas"
            />
            <Label x={134 + index * 130} y={128}>
              {"<li>"}
            </Label>
            <Note x={134 + index * 130} y={152}>
              item {index + 1}
            </Note>
          </g>
        ))}
      </>
    ),
  },
  "link-anatomy": {
    label:
      'A link: <a href="courses.html">See courses</a>. href is where it goes; the text between the tags is what people click.',
    viewBox: "0 0 520 160",
    art: (
      <>
        <text
          x="260"
          y="80"
          textAnchor="middle"
          className="fill-ink font-mono text-[22px]"
          stroke="none"
        >
          <tspan className="fill-code-function">{"<a "}</tspan>
          <tspan className="fill-code-type">href</tspan>
          <tspan>=</tspan>
          <tspan className="fill-code-string">"courses.html"</tspan>
          <tspan className="fill-code-function">{">"}</tspan>
          <tspan>See courses</tspan>
          <tspan className="fill-code-function">{"</a>"}</tspan>
        </text>
        <path d="M86 56V44h188v12" className="stroke-signal" />
        <Label x={180} y={34} tone="signal">
          where it goes
        </Label>
        <path d="M290 94v10h122v-10" />
        <Note x={351} y={126}>
          what people click
        </Note>
      </>
    ),
  },
  "form-flow": {
    label:
      "How a form works: a label names a field, the student types in the field, the button sends the form, and each field arrives at the server under its name.",
    viewBox: "0 0 520 190",
    art: (
      <>
        <Label x={70} y={40}>
          label
        </Label>
        <Note x={70} y={60}>
          Email
        </Note>
        <rect x="20" y="76" width="100" height="36" rx="6" />
        <Note x={70} y={99}>
          field
        </Note>
        <rect
          x="160"
          y="76"
          width="96"
          height="36"
          rx="18"
          className="fill-signal-soft stroke-signal"
        />
        <Label x={208} y={99} tone="signal">
          button
        </Label>
        <path d="M120 94h36M256 94h48" />
        <path d="M296 88l8 6-8 6" />
        <rect x="314" y="50" width="190" height="96" rx="10" />
        <Label x={409} y={76}>
          server
        </Label>
        <Note x={409} y={102}>
          email = "asha@…"
        </Note>
        <Note x={409} y={124}>
          (the field's name)
        </Note>
        <Note x={260} y={176}>
          label for="email" ↔ input id="email"
        </Note>
      </>
    ),
  },
  "css-rule": {
    label:
      "A CSS rule: h1 { color: navy; }. The selector, h1, chooses the elements. Inside the braces, a declaration: the property, color, a colon, the value, navy, and a semicolon.",
    viewBox: "0 0 520 170",
    art: (
      <>
        <text
          x="260"
          y="86"
          textAnchor="middle"
          className="fill-ink font-mono text-[25px]"
          stroke="none"
        >
          <tspan className="fill-code-function">h1</tspan>
          <tspan>{" { "}</tspan>
          <tspan className="fill-code-type">color</tspan>
          <tspan>: </tspan>
          <tspan className="fill-code-string">navy</tspan>
          <tspan>{"; }"}</tspan>
        </text>
        <path d="M112 62V52h34v10" className="stroke-signal" />
        <Label x={129} y={40} tone="signal">
          selector
        </Label>
        <path d="M196 100v10h82v-10" />
        <Note x={237} y={130}>
          property
        </Note>
        <path d="M300 100v10h66v-10" />
        <Note x={333} y={130}>
          value
        </Note>
        <path d="M176 62V52h236v10" />
        <Note x={294} y={40}>
          declaration
        </Note>
        <Note x={260} y={156}>
          the selector chooses; the declarations style
        </Note>
      </>
    ),
  },
  "box-model": {
    label:
      "The box model: every element is a box. In the middle, the content. Around it, padding, inside the border. Then the border. Outside the border, margin, the space between this box and the next.",
    viewBox: "0 0 520 260",
    art: (
      <>
        <rect x="20" y="14" width="480" height="232" rx="4" strokeDasharray="6 5" />
        <Note x={70} y={36}>
          margin
        </Note>
        <rect x="70" y="50" width="380" height="160" rx="4" strokeWidth="5" />
        <Note x={124} y={74}>
          border
        </Note>
        <rect
          x="100"
          y="84"
          width="320"
          height="100"
          rx="3"
          className="fill-signal-soft"
          stroke="none"
        />
        <Label x={146} y={104} tone="signal">
          padding
        </Label>
        <rect x="170" y="112" width="180" height="48" rx="3" />
        <Label x={260} y={142}>
          content
        </Label>
        <Note x={260} y={234}>
          width counts the content, unless box-sizing: border-box
        </Note>
      </>
    ),
  },
};

function Label({
  x,
  y,
  children,
  anchor = "middle",
  tone,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle";
  tone?: "signal";
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      className={`font-mono text-[17px] font-medium ${tone === "signal" ? "fill-signal" : "fill-ink"}`}
      stroke="none"
    >
      {children}
    </text>
  );
}

function Note({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor="middle" className="fill-muted text-[15px]" stroke="none">
      {children}
    </text>
  );
}

export function LessonFigure({ figure, caption }: { figure: FigureId; caption: string }) {
  const { label, viewBox, art } = FIGURES[figure];
  return (
    <figure className="min-w-0">
      <div className="overflow-x-auto rounded-xl border border-line bg-canvas p-3">
        <svg
          viewBox={viewBox}
          role="img"
          aria-label={label}
          className="mx-auto block h-auto w-full min-w-[300px] max-w-[520px] text-ink"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {art}
        </svg>
      </div>
      <figcaption className="mt-2 text-center text-[0.8125rem] text-muted">{caption}</figcaption>
    </figure>
  );
}
