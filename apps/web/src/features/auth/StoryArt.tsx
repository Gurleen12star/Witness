/**
 * A black-and-white cartoon of one student at their laptop, before and after Witness. Every line
 * is the theme's ink and every fill its canvas, so the drawing inverts with the theme. Shared
 * parts (desk, body, laptop, window) stay put while the parts that change cross-fade, so the
 * student seems to change in place. Small loops (blinks, ticking clock, typing) live in
 * index.css under `.story-art`.
 */

export type Moment = "before" | "after";

const ink = "stroke-current";
const paper = "fill-canvas";

/** One state's layer, faded in when it is the moment being shown. */
function Layer({
  moment,
  shown,
  children,
}: {
  moment: Moment;
  shown: Moment;
  children: React.ReactNode;
}) {
  return (
    <g
      data-moment={moment}
      className="transition-opacity duration-700 ease-out"
      style={{ opacity: moment === shown ? 1 : 0 }}
    >
      {children}
    </g>
  );
}

/** A thick line drawn as an outlined tube, the way the arms and fingers are inked. */
function Tube({ d, width }: { d: string; width: number }) {
  return (
    <>
      <path d={d} className={ink} strokeWidth={width + 5} />
      <path d={d} className="stroke-canvas" strokeWidth={width} />
    </>
  );
}

function Head({ moment }: { moment: Moment }) {
  const before = moment === "before";
  return (
    // The tired student's head droops to one side.
    <g transform={before ? "rotate(-8 210 188)" : undefined}>
      <circle cx="171" cy="150" r="8" className={paper} />
      <circle cx="249" cy="150" r="8" className={paper} />
      <circle cx="210" cy="146" r="40" className={paper} />
      <path
        d="M170 142C168 104 196 92 222 98c24 6 34 26 28 48l-9-18-7 10-10-16-9 12-11-13-10 13-10-10-7 15Z"
        className="fill-current"
      />
      <circle cx="194" cy="152" r="11" />
      <circle cx="226" cy="152" r="11" />
      <path d="M205 151q5-4 10 0" />
      {before ? (
        <>
          <path d="M183 137l18-6M219 131l18 6" />
          <path d="M189 154h10M221 154h10" />
          <path d="M189 160q5 3 10 0M221 160q5 3 10 0" strokeWidth="1.5" />
          <path d="M196 176q4.5-4 9 0t9 0t9 0" />
          <path d="M258 116q7 10 0 15q-7-5 0-15Z" className={`${paper} story-art-drip`} />
        </>
      ) : (
        <>
          <path d="M184 133q10-6 19-1M217 132q9-5 19 1" />
          <g className="story-art-blink">
            <circle cx="194" cy="153" r="3.2" className="fill-current" stroke="none" />
            <circle cx="226" cy="153" r="3.2" className="fill-current" stroke="none" />
          </g>
          <path d="M196 170q14 14 28 0" />
        </>
      )}
    </g>
  );
}

export function StoryArt({ moment, title }: { moment: Moment; title: string }) {
  return (
    <svg
      viewBox="0 0 560 328"
      role="img"
      aria-labelledby="story-art-title"
      className="story-art block h-auto w-full text-ink"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
    >
      <title id="story-art-title">{title}</title>

      {/* Desk and the app window, the same in both moments. */}
      <path d="M36 304h488" />
      <path d="M52 316h456" strokeWidth="1.5" opacity="0.4" />
      <rect x="330" y="70" width="196" height="168" rx="12" className={paper} />
      <path d="M330 94h196" />
      <circle cx="346" cy="82" r="3.5" />
      <circle cx="358" cy="82" r="3.5" />
      <circle cx="370" cy="82" r="3.5" />

      {/* Before: chat with an AI, a pointer heading for Copy, and Ctrl + V. */}
      <Layer moment="before" shown={moment}>
        <rect
          x="400"
          y="106"
          width="114"
          height="24"
          rx="12"
          className="fill-current"
          stroke="none"
        />
        <text
          x="457"
          y="122"
          textAnchor="middle"
          className="fill-canvas font-sans text-[10.5px]"
          stroke="none"
        >
          write my lab code
        </text>
        <rect x="342" y="140" width="156" height="72" rx="12" />
        <path d="M356 156h76M366 168h88M366 180h56" strokeWidth="4" opacity="0.3" />
        <rect x="446" y="190" width="42" height="16" rx="8" />
        <text
          x="467"
          y="201.5"
          textAnchor="middle"
          className="fill-current font-sans text-[9px]"
          stroke="none"
        >
          Copy
        </text>
        <g className="story-art-pointer">
          <path d="M0 0v17l4.5-4 3.2 7 2.6-1.2-3-6.8H14Z" className={paper} strokeWidth="1.8" />
        </g>
        <g className="story-art-keys" strokeWidth="2">
          <g className="story-art-key">
            <rect x="358" y="254" width="48" height="28" rx="6" className={paper} />
            <text
              x="382"
              y="272.5"
              textAnchor="middle"
              className="fill-current font-sans text-[11px]"
              stroke="none"
            >
              Ctrl
            </text>
          </g>
          <text
            x="418"
            y="273"
            textAnchor="middle"
            className="fill-current font-sans text-[13px]"
            stroke="none"
          >
            +
          </text>
          <g className="story-art-key story-art-key-late">
            <rect x="430" y="254" width="30" height="28" rx="6" className={paper} />
            <text
              x="445"
              y="272.5"
              textAnchor="middle"
              className="fill-current font-sans text-[11px]"
              stroke="none"
            >
              V
            </text>
          </g>
        </g>
      </Layer>

      {/* After: code they wrote, typing itself out, with the line they can explain checked. */}
      <Layer moment="after" shown={moment}>
        <g className="fill-current font-mono text-[9px]" stroke="none" opacity="0.5">
          {[1, 2, 3, 4, 5].map((line) => (
            <text key={line} x="344" y={118 + (line - 1) * 22}>
              {line}
            </text>
          ))}
        </g>
        <rect
          x="336"
          y="171"
          width="184"
          height="20"
          rx="5"
          className="fill-current"
          stroke="none"
          opacity="0.08"
        />
        <g strokeWidth="4">
          {["M358 115h60", "M368 137h74", "M378 159h92", "M378 181h70", "M368 203h36"].map(
            (d, index) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                className="story-art-type"
                style={{ animationDelay: `${index * 0.45}s` }}
              />
            ),
          )}
        </g>
        <path d="M412 196v14" strokeWidth="2" className="story-art-caret" />
        <circle cx="500" cy="181" r="8" />
        <path d="m496 181 3 3 5-6" strokeWidth="2" />
        <rect
          x="352"
          y="254"
          width="152"
          height="28"
          rx="14"
          className="fill-current"
          stroke="none"
        />
        <path d="m372 268 3.5 3.5 6.5-7" className="stroke-canvas" strokeWidth="2.2" />
        <text
          x="440"
          y="272.5"
          textAnchor="middle"
          className="fill-canvas font-sans text-[11.5px]"
          stroke="none"
        >
          All tests pass
        </text>
      </Layer>

      {/* The student's body, behind the laptop. */}
      <rect x="199" y="184" width="22" height="28" className={paper} />
      <path d="M136 304c0-54 24-90 74-96 50 6 74 42 74 96" className={paper} />
      <path d="M184 212q26 20 52 0" />
      <path d="M201 222l-3 24M219 222l3 24" strokeWidth="2" />
      <circle cx="198" cy="248" r="2" className="fill-current" stroke="none" />
      <circle cx="222" cy="248" r="2" className="fill-current" stroke="none" />

      {/* After: one hand up, explaining. Drawn before the laptop so the laptop hides the elbow. */}
      <Layer moment="after" shown={moment}>
        <g className="story-art-explain">
          <Tube d="M262 250q26-12 38-46" width={12} />
          <circle cx="301" cy="198" r="9.5" className={paper} />
          <Tube d="M303 190l3-14" width={3.5} />
        </g>
      </Layer>

      {/* Laptop, seen from behind. */}
      <path d="M148 304l12-70h100l12 70Z" className={paper} />
      <path d="M124 304h172" strokeWidth="4" />
      <Layer moment="before" shown={moment}>
        <text
          x="210"
          y="276"
          textAnchor="middle"
          className="fill-current font-sans text-[18px] font-bold"
          stroke="none"
        >
          ?
        </text>
      </Layer>
      <Layer moment="after" shown={moment}>
        <circle cx="210" cy="270" r="10" />
        <path d="m205 270 3.5 3.5 6-7" strokeWidth="2" />
      </Layer>

      <Layer moment="before" shown={moment}>
        <Head moment="before" />
        {/* Question marks over their head, and a scribble of panic. */}
        {[
          { x: 146, y: 92, delay: 0 },
          { x: 268, y: 70, delay: 0.5 },
          { x: 290, y: 122, delay: 1 },
        ].map((mark) => (
          <text
            key={mark.x}
            x={mark.x}
            y={mark.y}
            textAnchor="middle"
            className="story-art-bob fill-current font-sans text-[30px] font-bold"
            stroke="none"
            style={{ animationDelay: `${mark.delay}s` }}
          >
            ?
          </text>
        ))}
        <path
          d="M178 62l10-10 6 12 10-14 6 14 10-12 6 12 10-10"
          strokeWidth="2"
          className="story-art-jitter"
        />
        {/* A clock racing towards the viva, and a crumpled page. */}
        <circle cx="82" cy="274" r="23" className={paper} />
        <path d="M70 295l-5 9M94 295l5 9" />
        <path d="M82 274v-12" />
        <path d="M82 274h14" className="story-art-spin" />
        <circle cx="82" cy="274" r="2.2" className="fill-current" stroke="none" />
        <circle cx="312" cy="294" r="10" className={paper} />
        <path d="M305 290l5 4 3-6 4 7M306 298l8-3" strokeWidth="1.6" />
      </Layer>

      <Layer moment="after" shown={moment}>
        <Head moment="after" />
        {/* A lightbulb, and what they can now say about their own code. */}
        <g className="story-art-glow">
          <path d="M210 15v-9M191 22l-6-6M229 22l6-6M184 40h-9M236 40h9" strokeWidth="2" />
        </g>
        <circle cx="210" cy="40" r="17" className={paper} />
        <path d="M203 46l3.5-7 3.5 7 3.5-7 3.5 7" strokeWidth="1.8" />
        <rect x="202" y="56" width="16" height="10" rx="2" className={paper} />
        <rect x="266" y="12" width="152" height="40" rx="14" className={paper} />
        <path d="M282 51l-18 26 30-25" className={paper} />
        <path d="M283 52h12" className="stroke-canvas" strokeWidth="3" />
        <text
          x="342"
          y="37"
          textAnchor="middle"
          className="fill-current font-sans text-[12px]"
          stroke="none"
        >
          Line 4 ends the loop.
        </text>
        {/* A plant and a mug of tea, in place of the clock and the crumpled page. */}
        <path
          d="M82 276c-12-20-26-24-32-40 18 2 28 16 32 40Z"
          className={`${paper} story-art-sway`}
        />
        <path
          d="M82 276c8-26 22-32 32-44-2 22-18 32-32 44Z"
          className={`${paper} story-art-sway story-art-sway-late`}
        />
        <path d="M66 304l-4-28h40l-4 28Z" className={paper} />
        <rect x="300" y="282" width="22" height="22" rx="3" className={paper} />
        <path d="M322 287q8 0 8 6t-8 6" />
        <path
          d="M306 274q-4-6 0-12t0-12M316 274q-4-6 0-12t0-12"
          strokeWidth="1.8"
          className="story-art-steam"
        />
      </Layer>
    </svg>
  );
}
