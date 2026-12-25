/**
 * The student's desk, filling in as they answer: the same black-and-white cartoon student as the
 * account page, with a window, calendar, clock, posters and a laptop that each show an answer.
 * Every line is the theme's ink and every fill its canvas, so it inverts with the theme; the
 * orange accents are the theme's signal colour. A new answer pops its item in (CSS, keyed by the
 * answer), the student hops, and their eyes follow the pointer. Clicking an item goes back to its
 * question; the plan beside it does the same for keyboards and screen readers.
 */

import type { DeskDraft, OnboardingDraft } from "@witness/shared";
import { useEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { stackOnDesk } from "./reactions";
import type { StepId } from "./steps";

const paper = "fill-canvas";
const accent = "stroke-signal";

/** A part of the scene that shows one question's answer, or a dashed space waiting for it. */
function Item({
  step,
  filled,
  onJump,
  ghost,
  children,
  answerKey,
  hit,
}: {
  step: StepId;
  filled: boolean;
  onJump: ((step: StepId) => void) | undefined;
  ghost: ReactNode;
  children: ReactNode;
  /** Changes with the answer, so a new answer pops in again. */
  answerKey: string;
  /** The area that takes clicks: SVG only hits what's painted, and items have gaps. */
  hit: readonly [x: number, y: number, width: number, height: number];
}) {
  if (!filled) {
    return (
      <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
        {ghost}
      </g>
    );
  }
  return (
    <g
      data-step={step}
      data-clickable={onJump ? "" : undefined}
      onClick={onJump ? () => onJump(step) : undefined}
      className="scene-item"
    >
      {onJump && (
        <rect
          x={hit[0]}
          y={hit[1]}
          width={hit[2]}
          height={hit[3]}
          fill="transparent"
          stroke="none"
        />
      )}
      <g key={answerKey} className="scene-pop">
        {children}
      </g>
    </g>
  );
}

/** Words in the drawing, in the page's typeface. */
function Label({
  x,
  y,
  size = 9,
  anchor = "middle",
  className = "fill-current",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  anchor?: "start" | "middle" | "end";
  className?: string;
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      stroke="none"
      fontWeight={600}
      className={className}
    >
      {children}
    </text>
  );
}

const STICKERS: Record<string, string> = {
  react: "React",
  nextjs: "Next.js",
  angular: "Angular",
  vue: "Vue",
  node_express: "Node",
  spring_boot: "Spring",
  django: "Django",
  fastapi: "FastAPI",
  aspnet: ".NET",
  go: "Go",
  mongodb: "MongoDB",
  postgresql: "Postgres",
  mysql: "MySQL",
};

const DAILY_SHARE: Record<string, number> = { min_15: 0.25, min_30: 0.5, min_60: 1, min_120: 1 };
const DAILY_LABEL: Record<string, string> = {
  min_15: "15 min a day",
  min_30: "30 min a day",
  min_60: "1 hour a day",
  min_120: "2 hours a day",
};
const DEADLINE_LABEL: Record<string, string> = {
  weeks_6: "6 wk",
  months_3: "3 mo",
  months_6: "6 mo",
  none: "∞",
};

/** The point on a circle `share` of the way round from twelve o'clock. */
function around(cx: number, cy: number, r: number, share: number) {
  const angle = share * Math.PI * 2 - Math.PI / 2;
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
}

function Face({ experience }: { experience: OnboardingDraft["experience"] }) {
  switch (experience) {
    case "none":
      return (
        <>
          <path d="M187 133l18-6M219 127l18 6" />
          <path d="M200 168q4-4 8 0t8 0t8 0" />
          <path d="M252 112q7 10 0 15q-7-5 0-15Z" className={`${paper} scene-drip`} />
        </>
      );
    case "copied":
      return (
        <>
          <path d="M187 129q9-7 18-3M219 130h18" />
          <path d="M202 167h20" />
          <Label x={262} y={118} size={22} className="fill-current scene-bob">
            ?
          </Label>
        </>
      );
    case "built":
      return (
        <>
          <path d="M187 127q9-7 18-2M219 125q9-5 18 2" />
          <path d="M197 161q15 17 30 0Z" className={paper} />
          <path
            d="M258 104l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"
            className="fill-signal scene-twinkle"
            stroke="none"
          />
        </>
      );
    default:
      // Before the question, and for "I know the basics": a calm smile.
      return (
        <>
          <path d="M188 130q9-5 17-1M219 129q9-4 17 1" />
          <path d="M200 163q12 11 24 0" />
        </>
      );
  }
}

/** What the monitor shows: the track's browser, and inside it the student's web level. */
function Screen({ answers }: { answers: OnboardingDraft }) {
  if (!answers.track) {
    return (
      <>
        <rect
          x="326"
          y="136"
          width="160"
          height="90"
          rx="4"
          className="fill-current"
          opacity="0.08"
          stroke="none"
        />
        <circle cx="406" cy="181" r="5" className="fill-current" opacity="0.25" stroke="none" />
      </>
    );
  }
  return (
    <>
      <path d="M326 150h160" strokeWidth="1.8" />
      <circle cx="334" cy="143" r="2" className="fill-current" stroke="none" />
      <circle cx="341" cy="143" r="2" className="fill-current" stroke="none" />
      <circle cx="348" cy="143" r="2" className="fill-current" stroke="none" />
      <rect x="360" y="139" width="100" height="8" rx="4" strokeWidth="1.2" />
      <Label x={410} y={145.5} size={6}>
        localhost:3000
      </Label>
      <g key={answers.webLevel ?? "none"} className="scene-pop">
        {answers.webLevel === undefined && (
          <path d="M336 162h60M336 174h90M336 186h48" strokeWidth="4" opacity="0.2" />
        )}
        {answers.webLevel === "new" && (
          <path d="M338 160v14" strokeWidth="2" className="scene-caret" />
        )}
        {(answers.webLevel === "html_css" || answers.webLevel === "javascript") && (
          <>
            <rect
              x="334"
              y="157"
              width="144"
              height="10"
              rx="3"
              className="fill-current"
              opacity="0.15"
              stroke="none"
            />
            <rect x="334" y="173" width="68" height="46" rx="4" strokeWidth="1.8" />
            <rect x="410" y="173" width="68" height="46" rx="4" strokeWidth="1.8" />
            {answers.webLevel === "javascript" && (
              <Label x={444} y={201} size={16} className="fill-signal">
                {"{ }"}
              </Label>
            )}
          </>
        )}
        {answers.webLevel === "frameworks" && (
          <g strokeWidth="1.8">
            <path d="M406 166 372 192M406 166l34 26M372 192l-20 22M372 192l20 22" />
            <circle cx="406" cy="164" r="7" className="fill-signal" stroke="none" />
            <circle cx="372" cy="192" r="6" className={paper} />
            <circle cx="440" cy="192" r="6" className={paper} />
            <circle cx="352" cy="216" r="5" className={paper} />
            <circle cx="392" cy="216" r="5" className={paper} />
          </g>
        )}
      </g>
    </>
  );
}

function Skyline({ target }: { target: OnboardingDraft["target"] }) {
  switch (target) {
    case "product":
      return (
        <g strokeWidth="1.8">
          {[
            [30, 58, 22, 60],
            [56, 42, 26, 76],
            [86, 62, 20, 56],
            [110, 48, 26, 70],
          ].map(([x = 0, y = 0, w = 0, h = 0]) => (
            <g key={x}>
              <rect x={x} y={y} width={w} height={h} className={paper} />
              <path d={`M${x + w / 2} ${y + 6}V${y + h}`} strokeWidth="1" opacity="0.5" />
            </g>
          ))}
          <circle cx="69" cy="38" r="3" className="fill-signal scene-twinkle" stroke="none" />
        </g>
      );
    case "service":
      return (
        <g strokeWidth="1.8">
          <rect x="28" y="62" width="50" height="56" className={paper} />
          <rect x="84" y="50" width="54" height="68" className={paper} />
          <g className="fill-current" stroke="none" opacity="0.55">
            {[0, 1, 2, 3].flatMap((row) =>
              [0, 1, 2].map((col) => (
                <rect
                  key={`a${row}${col}`}
                  x={34 + col * 14}
                  y={70 + row * 11}
                  width="7"
                  height="5"
                />
              )),
            )}
            {[0, 1, 2, 3, 4].flatMap((row) =>
              [0, 1, 2].map((col) => (
                <rect
                  key={`b${row}${col}`}
                  x={91 + col * 15}
                  y={58 + row * 11}
                  width="8"
                  height="5"
                />
              )),
            )}
          </g>
        </g>
      );
    case "startups":
      return (
        <g strokeWidth="1.8">
          <path d="M34 118V90l22-16 22 16v28Z" className={paper} />
          <rect x="46" y="98" width="20" height="20" strokeWidth="1.4" />
          <g className="scene-rocket">
            <path d="M118 44q14 10 4 34l-10-4q-6-22 6-30Z" className={paper} />
            <circle cx="118" cy="58" r="3.5" />
            <path
              d="M112 76l-4 12M117 79l-2 9"
              className="stroke-signal scene-flame"
              strokeWidth="2.2"
            />
          </g>
        </g>
      );
    case "not_sure":
      return (
        <g strokeWidth="1.8">
          <circle cx="112" cy="48" r="12" className={paper} />
          <path
            d="M40 86q0-12 14-12q4-10 16-8q12 0 14 12q12 0 12 10q0 8-10 8H48q-8 0-8-10Z"
            className={`${paper} scene-drift`}
          />
        </g>
      );
    default:
      return (
        <g strokeWidth="1.8" opacity="0.5">
          <circle cx="112" cy="48" r="10" />
          <path
            d="M44 80q0-10 12-10q4-8 14-6q10 0 12 10q10 0 10 8q0 6-8 6H50q-6 0-6-8Z"
            className="scene-drift"
          />
        </g>
      );
  }
}

function GoalPoster({ goal }: { goal: string }) {
  switch (goal) {
    case "foundations":
      return (
        <>
          <circle cx="34" cy="34" r="11" className={paper} />
          <path d="M28 40l3-6 3 6 3-6 3 6" strokeWidth="1.5" />
          <rect x="28" y="46" width="12" height="6" rx="1.5" className={paper} strokeWidth="1.5" />
          <Label x={34} y={68} size={10}>
            Why?
          </Label>
        </>
      );
    case "internship":
      return (
        <>
          <path d="M24 10l10 14 10-14" strokeWidth="1.5" />
          <rect x="18" y="24" width="32" height="34" rx="4" className={paper} />
          <circle cx="34" cy="37" r="5" />
          <path d="M26 52q8-8 16 0" strokeWidth="1.5" />
          <Label x={34} y={70} size={10}>
            Intern
          </Label>
        </>
      );
    case "placement":
      return (
        <>
          <path d="M16 20h28M16 28h36M16 36h22" strokeWidth="2" opacity="0.5" />
          <circle cx="44" cy="50" r="9" className="fill-signal" stroke="none" />
          <path d="m40 50 3 3 5-6" className="stroke-on-signal" strokeWidth="2" />
          <Label x={22} y={70} size={10} anchor="start">
            Offer!
          </Label>
        </>
      );
    case "own_project":
      return (
        <>
          <path d="M34 12q12 12 0 40-12-28 0-40Z" className={paper} />
          <circle cx="34" cy="28" r="4" />
          <path d="M28 46l-6 8M40 46l6 8" />
          <path d="M34 54v8" className="stroke-signal" strokeWidth="2.5" />
          <Label x={34} y={74} size={10}>
            My app
          </Label>
        </>
      );
    default:
      // Freelance
      return (
        <>
          <circle cx="34" cy="34" r="16" className={paper} />
          <circle cx="34" cy="34" r="12" strokeWidth="1.2" />
          <Label x={34} y={40} size={16} className="fill-signal">
            ₹
          </Label>
          <Label x={34} y={68} size={10}>
            Clients
          </Label>
        </>
      );
  }
}

function StyleBoard({ style }: { style: string }) {
  switch (style) {
    case "lecture":
      return (
        <>
          <rect x="470" y="26" width="72" height="62" rx="3" className={paper} />
          <path d="M478 40h8M478 54h8M478 68h8" strokeWidth="2" />
          <path d="M492 40h40M492 54h32M492 68h36" strokeWidth="2" opacity="0.45" />
          <path d="M466 92h80" strokeWidth="3" />
          <path d="M488 92l-6 18M524 92l6 18" strokeWidth="1.8" />
        </>
      );
    case "code":
      return (
        <>
          <rect
            x="470"
            y="26"
            width="72"
            height="62"
            rx="6"
            className="fill-current"
            stroke="none"
          />
          <Label x={478} y={46} size={9} anchor="start" className="fill-canvas">
            $ node app
          </Label>
          <Label x={478} y={62} size={9} anchor="start" className="fill-canvas">
            ✓ running
          </Label>
          <rect
            x="478"
            y="70"
            width="6"
            height="10"
            className="fill-signal scene-caret"
            stroke="none"
          />
        </>
      );
    default:
      // Project based: a board of tasks.
      return (
        <>
          <rect x="468" y="26" width="76" height="70" rx="4" className={paper} />
          <path d="M493 30v62M519 30v62" strokeWidth="1.2" opacity="0.5" />
          <rect
            x="473"
            y="34"
            width="16"
            height="10"
            rx="2"
            className="fill-current"
            opacity="0.25"
            stroke="none"
          />
          <rect
            x="473"
            y="48"
            width="16"
            height="10"
            rx="2"
            className="fill-current"
            opacity="0.25"
            stroke="none"
          />
          <rect
            x="498"
            y="34"
            width="16"
            height="10"
            rx="2"
            className="fill-signal"
            stroke="none"
          />
          <rect
            x="524"
            y="34"
            width="16"
            height="10"
            rx="2"
            className="fill-current"
            opacity="0.6"
            stroke="none"
          />
          <rect
            x="524"
            y="48"
            width="16"
            height="10"
            rx="2"
            className="fill-current"
            opacity="0.6"
            stroke="none"
          />
          <rect
            x="524"
            y="62"
            width="16"
            height="10"
            rx="2"
            className="fill-current"
            opacity="0.6"
            stroke="none"
          />
        </>
      );
  }
}

/** The pupils look towards the pointer, at most a few units, without re-rendering. */
function useEyesFollowPointer(
  svg: React.RefObject<SVGSVGElement | null>,
  eyes: React.RefObject<SVGGElement | null>,
) {
  useEffect(() => {
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.current?.getBoundingClientRect();
        if (!box || box.width === 0) return;
        const scale = box.width / 560;
        const dx = event.clientX - (box.left + 212 * scale);
        const dy = event.clientY - (box.top + 147 * scale);
        const length = Math.hypot(dx, dy) || 1;
        const reach = Math.min(3, length / 60);
        eyes.current?.setAttribute(
          "transform",
          `translate(${((dx / length) * reach).toFixed(2)} ${((dy / length) * reach).toFixed(2)})`,
        );
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [svg, eyes]);
}

export function DeskScene({
  answers,
  hop,
  onJump,
  title,
}: {
  answers: OnboardingDraft;
  /** Changes with each answer, so the student hops. */
  hop: number;
  onJump?: ((step: StepId) => void) | undefined;
  title: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const student = useRef<SVGGElement>(null);
  useEyesFollowPointer(svg, eyes);

  // A little hop at each new answer (not on the first drawing, and not with reduced motion).
  const firstHop = useRef(hop);
  useEffect(() => {
    if (hop === firstHop.current || prefersReducedMotion()) return;
    student.current?.animate?.(
      [
        { translate: "0 0" },
        { translate: "0 -9px", offset: 0.35 },
        { translate: "0 2px", offset: 0.65 },
        { translate: "0 0" },
      ],
      { duration: 480, easing: "ease-out" },
    );
  }, [hop]);

  const goals = answers.goals ?? [];
  const stack = stackOnDesk(answers);
  const stickers = [stack.frontend, stack.backend, stack.database]
    .filter((id) => id !== undefined)
    .map((id) => STICKERS[id] ?? id);
  const share = answers.daily ? (DAILY_SHARE[answers.daily] ?? 0) : 0;
  const [handX, handY] = around(262, 66, 20, share === 1 ? 0 : share);

  return (
    <svg
      ref={svg}
      viewBox="0 0 560 320"
      role="img"
      aria-label={title}
      className="desk-scene block h-auto w-full text-ink select-none"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
    >
      <defs>
        <clipPath id="desk-window">
          <rect x="20" y="20" width="124" height="98" rx="8" />
        </clipPath>
      </defs>

      {/* The window: where they're aiming to work. */}
      <rect x="20" y="20" width="124" height="98" rx="8" className={paper} />
      <g clipPath="url(#desk-window)">
        <Item
          step="target"
          hit={[20, 20, 124, 98]}
          filled={Boolean(answers.target)}
          onJump={onJump}
          answerKey={answers.target ?? ""}
          ghost={<Skyline target={undefined} />}
        >
          <Skyline target={answers.target} />
        </Item>
      </g>
      <rect x="20" y="20" width="124" height="98" rx="8" />
      <path d="M14 122h136" strokeWidth="4" />

      {/* The calendar: when they want to finish. */}
      <Item
        step="deadline"
        hit={[160, 18, 68, 86]}
        filled={Boolean(answers.deadline)}
        onJump={onJump}
        answerKey={answers.deadline ?? ""}
        ghost={<rect x="164" y="28" width="60" height="72" rx="6" />}
      >
        <rect x="164" y="28" width="60" height="72" rx="6" className={paper} />
        <path d="M164 46h60" />
        <path d="M178 22v12M210 22v12" />
        <Label x={194} y={80} size={answers.deadline === "none" ? 28 : 18}>
          {DEADLINE_LABEL[answers.deadline ?? ""] ?? ""}
        </Label>
        <ellipse
          cx="194"
          cy="73"
          rx="24"
          ry="17"
          className={`${accent} scene-draw`}
          strokeWidth="2.2"
          pathLength={1}
        />
      </Item>

      {/* The clock: how long each day. */}
      <Item
        step="daily"
        hit={[228, 16, 68, 84]}
        filled={Boolean(answers.daily)}
        onJump={onJump}
        answerKey={answers.daily ?? ""}
        ghost={<circle cx="262" cy="66" r="30" />}
      >
        <circle cx="262" cy="66" r="30" className={paper} />
        {Array.from({ length: 12 }, (_, index) => {
          const [x1, y1] = around(262, 66, 26, index / 12);
          const [x2, y2] = around(262, 66, 23, index / 12);
          return <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth="1.5" />;
        })}
        {share >= 1 ? (
          <circle
            cx="262"
            cy="66"
            r="17"
            className={`${accent} scene-draw`}
            strokeWidth="5"
            opacity="0.8"
            pathLength={1}
          />
        ) : (
          <path
            d={`M262 49A17 17 0 ${share > 0.5 ? 1 : 0} 1 ${around(262, 66, 17, share).join(" ")}`}
            className={`${accent} scene-draw`}
            strokeWidth="5"
            opacity="0.8"
            pathLength={1}
          />
        )}
        <path d={`M262 66L${handX} ${handY}`} strokeWidth="2.5" />
        <path d="M262 66l-8 6" strokeWidth="3" />
        <circle cx="262" cy="66" r="2.5" className="fill-current" stroke="none" />
        <Label x={262} y={28} size={10}>
          {DAILY_LABEL[answers.daily ?? ""] ?? ""}
        </Label>
      </Item>

      {/* Posters: up to two goals. */}
      {[0, 1].map((slot) => {
        const goal = goals[slot];
        const x = slot === 0 ? 312 : 392;
        const tilt = slot === 0 ? -4 : 3;
        return (
          <g key={slot} transform={`translate(${x} 24) rotate(${tilt} 34 40)`}>
            <Item
              step="goals"
              hit={[0, 0, 68, 80]}
              filled={Boolean(goal)}
              onJump={onJump}
              answerKey={goal ?? ""}
              ghost={<rect x="0" y="0" width="68" height="80" rx="3" />}
            >
              <rect x="0" y="0" width="68" height="80" rx="3" className={paper} />
              <circle cx="34" cy="4" r="3.5" className="fill-signal" stroke="none" />
              {goal && <GoalPoster goal={goal} />}
            </Item>
          </g>
        );
      })}

      {/* How they like to learn. */}
      <Item
        step="style"
        hit={[464, 20, 82, 94]}
        filled={Boolean(answers.style)}
        onJump={onJump}
        answerKey={answers.style ?? ""}
        ghost={<rect x="470" y="26" width="72" height="62" rx="3" />}
      >
        <StyleBoard style={answers.style ?? ""} />
      </Item>

      {/* Desk and floor. */}
      <path d="M16 248h528" strokeWidth="3" />
      <path d="M40 248v64M520 248v64" />
      <path d="M8 312h544" strokeWidth="1.5" opacity="0.35" />

      {/* Books, for learning. */}
      <Item
        step="intent"
        hit={[38, 202, 96, 48]}
        filled={Boolean(answers.intent)}
        onJump={onJump}
        answerKey={answers.intent ?? ""}
        ghost={<rect x="44" y="210" width="84" height="38" rx="3" />}
      >
        <rect x="44" y="232" width="86" height="16" rx="2" className={paper} />
        <rect x="52" y="218" width="74" height="14" rx="2" className={paper} />
        <rect
          x="46"
          y="206"
          width="78"
          height="12"
          rx="2"
          className="fill-signal"
          stroke="currentColor"
        />
        <path d="M58 240h40M64 225h34" strokeWidth="1.5" opacity="0.5" />
      </Item>

      {/* The monitor: the track and how much web they know. */}
      <Item
        step="track"
        hit={[316, 126, 180, 122]}
        filled={Boolean(answers.track)}
        onJump={onJump}
        answerKey={answers.track ?? ""}
        ghost={<rect x="318" y="128" width="176" height="106" rx="8" />}
      >
        <rect x="318" y="128" width="176" height="106" rx="8" className={paper} />
        <Screen answers={answers} />
        <path d="M406 234v10M384 248h44" strokeWidth="3" />
      </Item>

      {/* The student, who hops at each answer. */}
      <g
        ref={student}
        className="scene-item"
        data-step="experience"
        data-clickable={onJump && answers.experience ? "" : undefined}
        onClick={onJump && answers.experience ? () => onJump("experience") : undefined}
      >
        <circle cx="178" cy="148" r="7" className={paper} />
        <circle cx="246" cy="148" r="7" className={paper} />
        <rect x="201" y="176" width="22" height="14" className={paper} />
        <path d="M150 248c0-46 28-62 62-64 34 2 62 18 62 64" className={paper} />
        <circle cx="212" cy="142" r="34" className={paper} />
        <path
          d="M178 140c-3-34 22-46 46-40 22 6 30 24 24 42l-8-16-7 9-9-14-8 11-10-12-9 12-9-9-6 14Z"
          className="fill-current"
        />
        <circle cx="198" cy="147" r="10" className={paper} />
        <circle cx="226" cy="147" r="10" className={paper} />
        <path d="M208 146q4-3 8 0" />
        <g ref={eyes}>
          <g className="scene-blink">
            <circle cx="198" cy="148" r="3.2" className="fill-current" stroke="none" />
            <circle cx="226" cy="148" r="3.2" className="fill-current" stroke="none" />
          </g>
        </g>
        <g key={answers.experience ?? "none-yet"} className="scene-pop">
          <Face experience={answers.experience} />
        </g>

        {/* The laptop, seen from behind, with the stack as stickers. */}
        <path d="M162 248l10-52h80l10 52Z" className={paper} />
        <path d="M144 248h136" strokeWidth="4" />
        {stickers.map((name, index) => {
          const spots = [
            [178, 204, -7],
            [214, 212, 6],
            [184, 228, -2],
          ] as const;
          const [x, y, rotate] = spots[index] ?? spots[0];
          const width = Math.max(32, name.length * 6.4 + 12);
          return (
            <g
              key={`${index}-${name}`}
              transform={`rotate(${rotate} ${x + width / 2} ${y + 7})`}
              data-step="stack"
              data-clickable={onJump ? "" : undefined}
              className="scene-item"
              onClick={
                onJump
                  ? (event) => {
                      // The stickers are the stack's answer, not the student's.
                      event.stopPropagation();
                      onJump("stack");
                    }
                  : undefined
              }
            >
              <g className="scene-pop">
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={14}
                  rx={7}
                  className={index === 0 ? "fill-signal" : paper}
                  strokeWidth="1.5"
                />
                <Label
                  x={x + width / 2}
                  y={y + 10.5}
                  size={9}
                  className={index === 0 ? "fill-on-signal" : "fill-current"}
                >
                  {name}
                </Label>
              </g>
            </g>
          );
        })}
        {stickers.length === 0 && (
          <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
            <rect x="184" y="212" width="56" height="20" rx="10" />
          </g>
        )}
      </g>
    </svg>
  );
}

/** One line on the AI desk's whiteboard: a question's short name and the answer given. */
export type BoardLine = { key: string; label: string; value: string };

const HOURS_SHARE: Record<string, number> = { h3: 0.15, h6: 0.3, h10: 0.5, h15: 0.75, h25: 1 };
const HOURS_LABEL: Record<string, string> = {
  h3: "3h/wk",
  h6: "6h/wk",
  h10: "10h/wk",
  h15: "15h/wk",
  h25: "25h+",
};
const DESK_DEADLINE_LABEL: Record<string, string> = {
  m1: "1 mo",
  m3: "3 mo",
  m6: "6 mo",
  m12: "1 yr",
  none: "∞",
};
const FRAMEWORK_STICKER: Record<string, string> = {
  pytorch: "PyTorch",
  tensorflow: "TensorFlow",
  either: "PyTorch/TF",
};
const COMPUTE_STICKER: Record<string, string> = { laptop: "Laptop", colab: "Colab", gpu: "GPU" };

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/**
 * The data and AI questionnaire's desk: the same student as the full-stack one, in front of a
 * whiteboard where each answer is written up as it's given. The calendar shows the deadline, the
 * clock the hours a week, sticky notes the target companies, the books how far along they are,
 * the monitor the track (a network for AI/ML, a chart for data science) and the laptop's
 * stickers the framework and what they'll run on.
 */
export function DeskPreviewScene({
  answers,
  board,
  companies,
  hop,
  title,
}: {
  answers: DeskDraft;
  board: BoardLine[];
  /** Company names, already looked up. */
  companies: string[];
  hop: number;
  title: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const student = useRef<SVGGElement>(null);
  useEyesFollowPointer(svg, eyes);
  const firstHop = useRef(hop);
  useEffect(() => {
    if (hop === firstHop.current || prefersReducedMotion()) return;
    student.current?.animate?.(
      [
        { translate: "0 0" },
        { translate: "0 -9px", offset: 0.35 },
        { translate: "0 2px", offset: 0.65 },
        { translate: "0 0" },
      ],
      { duration: 480, easing: "ease-out" },
    );
  }, [hop]);

  const share = answers.hours ? (HOURS_SHARE[answers.hours] ?? 0) : 0;
  const [handX, handY] = around(372, 66, 20, share === 1 ? 0 : share);
  const books =
    answers.level === "strong" ? 3 : answers.level === "some" ? 2 : answers.level ? 1 : 0;
  const stickers = [
    answers.framework ? FRAMEWORK_STICKER[answers.framework] : undefined,
    answers.compute ? COMPUTE_STICKER[answers.compute] : undefined,
    answers.track ? "Python" : undefined,
  ].filter((name): name is string => Boolean(name));
  const face =
    answers.level === "strong" ? "built" : answers.level === "new" ? "copied" : undefined;
  const lines = board.slice(0, 6);

  return (
    <svg
      ref={svg}
      viewBox="0 0 560 320"
      role="img"
      aria-label={title}
      className="desk-scene block h-auto w-full text-ink select-none"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
    >
      {/* The whiteboard: every answer so far, written up. */}
      <rect x="16" y="12" width="300" height="86" rx="8" className={paper} />
      <Label x={28} y={31} size={11} anchor="start">
        My AI plan
      </Label>
      <path d="M28 37h66" className={accent} strokeWidth="2" />
      {lines.length === 0 && (
        <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
          <path d="M30 56h200M30 74h160" />
        </g>
      )}
      {lines.map((line, index) => {
        const column = index % 3;
        const row = Math.floor(index / 3);
        const x = 28 + column * 96;
        const y = 54 + row * 24;
        return (
          <g key={`${line.key}:${line.value}`} className="scene-pop">
            <Label x={x} y={y} size={8} anchor="start" className="fill-current opacity-60">
              {line.label}
            </Label>
            <Label x={x} y={y + 11} size={9.5} anchor="start">
              {clip(line.value, 15)}
            </Label>
          </g>
        );
      })}

      {/* The clock: hours a week. */}
      {answers.hours ? (
        <g key={answers.hours} className="scene-pop">
          <circle cx="372" cy="66" r="30" className={paper} />
          {Array.from({ length: 12 }, (_, index) => {
            const [x1, y1] = around(372, 66, 26, index / 12);
            const [x2, y2] = around(372, 66, 23, index / 12);
            return <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth="1.5" />;
          })}
          {share >= 1 ? (
            <circle
              cx="372"
              cy="66"
              r="17"
              className={`${accent} scene-draw`}
              strokeWidth="5"
              opacity="0.8"
              pathLength={1}
            />
          ) : (
            <path
              d={`M372 49A17 17 0 ${share > 0.5 ? 1 : 0} 1 ${around(372, 66, 17, share).join(" ")}`}
              className={`${accent} scene-draw`}
              strokeWidth="5"
              opacity="0.8"
              pathLength={1}
            />
          )}
          <path d={`M372 66L${handX} ${handY}`} strokeWidth="2.5" />
          <circle cx="372" cy="66" r="2.5" className="fill-current" stroke="none" />
          <Label x={372} y={112} size={10}>
            {HOURS_LABEL[answers.hours] ?? ""}
          </Label>
        </g>
      ) : (
        <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
          <circle cx="372" cy="66" r="30" />
        </g>
      )}

      {/* The calendar. */}
      {answers.deadline ? (
        <g key={answers.deadline} className="scene-pop">
          <rect x="414" y="28" width="60" height="72" rx="6" className={paper} />
          <path d="M414 46h60" />
          <path d="M428 22v12M460 22v12" />
          <Label x={444} y={80} size={answers.deadline === "none" ? 26 : 15}>
            {DESK_DEADLINE_LABEL[answers.deadline] ?? ""}
          </Label>
          <ellipse
            cx="444"
            cy="74"
            rx="24"
            ry="16"
            className={`${accent} scene-draw`}
            strokeWidth="2.2"
            pathLength={1}
          />
        </g>
      ) : (
        <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
          <rect x="414" y="28" width="60" height="72" rx="6" />
        </g>
      )}

      {/* Sticky notes: the companies they're aiming at. */}
      {[0, 1, 2].map((slot) => {
        const name = companies[slot];
        const x = 488;
        const y = 18 + slot * 34;
        const tilt = slot % 2 ? 4 : -3;
        return name ? (
          <g
            key={`${slot}-${name}`}
            transform={`rotate(${tilt} ${x + 30} ${y + 14})`}
            className="scene-pop"
          >
            <rect
              x={x}
              y={y}
              width="60"
              height="28"
              rx="2"
              className={slot === 0 ? "fill-signal" : paper}
              strokeWidth="1.8"
            />
            <Label
              x={x + 30}
              y={y + 18}
              size={9}
              className={slot === 0 ? "fill-on-signal" : "fill-current"}
            >
              {clip(name, 10)}
            </Label>
          </g>
        ) : slot === 0 ? (
          <g key={slot} className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
            <rect x={x} y={y} width="60" height="28" rx="2" />
          </g>
        ) : null;
      })}

      {/* Desk and floor. */}
      <path d="M16 248h528" strokeWidth="3" />
      <path d="M40 248v64M520 248v64" />
      <path d="M8 312h544" strokeWidth="1.5" opacity="0.35" />

      {/* Books: one, two or three, for how far along they are. */}
      {books === 0 ? (
        <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
          <rect x="44" y="210" width="84" height="38" rx="3" />
        </g>
      ) : (
        <g key={books} className="scene-pop">
          <rect x="44" y="232" width="86" height="16" rx="2" className={paper} />
          {books >= 2 && <rect x="52" y="218" width="74" height="14" rx="2" className={paper} />}
          {books >= 3 && (
            <rect
              x="46"
              y="206"
              width="78"
              height="12"
              rx="2"
              className="fill-signal"
              stroke="currentColor"
            />
          )}
          <path d="M58 240h40" strokeWidth="1.5" opacity="0.5" />
        </g>
      )}

      {/* The monitor: a network for AI/ML, a chart for data science. */}
      {answers.track ? (
        <g key={answers.track} className="scene-pop">
          <rect x="318" y="140" width="176" height="96" rx="8" className={paper} />
          <path d="M406 236v8M384 248h44" strokeWidth="3" />
          {answers.track === "ai_ml" ? (
            <g strokeWidth="1.6">
              {[0, 1, 2].map((i) =>
                [0, 1, 2, 3].map((j) => (
                  <path
                    key={`a${i}${j}`}
                    d={`M352 ${162 + i * 24}L406 ${156 + j * 18}`}
                    opacity="0.45"
                  />
                )),
              )}
              {[0, 1, 2, 3].map((j) => (
                <path key={`b${j}`} d={`M406 ${156 + j * 18}L460 188`} opacity="0.45" />
              ))}
              {[0, 1, 2].map((i) => (
                <circle key={`i${i}`} cx="352" cy={162 + i * 24} r="6" className={paper} />
              ))}
              {[0, 1, 2, 3].map((j) => (
                <circle
                  key={`h${j}`}
                  cx="406"
                  cy={156 + j * 18}
                  r="6"
                  className={j === 1 ? "fill-signal ts-pulse" : paper}
                />
              ))}
              <circle cx="460" cy="188" r="7" className="fill-signal" />
            </g>
          ) : (
            <g>
              <path d="M340 220h136M340 220v-64" strokeWidth="1.6" />
              {[22, 36, 28, 48, 56].map((height, index) => (
                <rect
                  key={index}
                  x={350 + index * 24}
                  y={220 - height}
                  width="14"
                  height={height}
                  rx="2"
                  className={index === 4 ? "fill-signal" : paper}
                  strokeWidth="1.6"
                />
              ))}
              <path
                d="M357 196L381 182L405 190L429 170L453 160"
                className={`${accent} scene-draw`}
                strokeWidth="2"
                pathLength={1}
              />
            </g>
          )}
        </g>
      ) : (
        <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
          <rect x="318" y="140" width="176" height="96" rx="8" />
        </g>
      )}

      {/* The student, who hops at each answer. */}
      <g ref={student}>
        <circle cx="178" cy="148" r="7" className={paper} />
        <circle cx="246" cy="148" r="7" className={paper} />
        <rect x="201" y="176" width="22" height="14" className={paper} />
        <path d="M150 248c0-46 28-62 62-64 34 2 62 18 62 64" className={paper} />
        <circle cx="212" cy="142" r="34" className={paper} />
        <path
          d="M178 140c-3-34 22-46 46-40 22 6 30 24 24 42l-8-16-7 9-9-14-8 11-10-12-9 12-9-9-6 14Z"
          className="fill-current"
        />
        <circle cx="198" cy="147" r="10" className={paper} />
        <circle cx="226" cy="147" r="10" className={paper} />
        <path d="M208 146q4-3 8 0" />
        <g ref={eyes}>
          <g className="scene-blink">
            <circle cx="198" cy="148" r="3.2" className="fill-current" stroke="none" />
            <circle cx="226" cy="148" r="3.2" className="fill-current" stroke="none" />
          </g>
        </g>
        <g key={answers.level ?? "none-yet"} className="scene-pop">
          <Face experience={face} />
        </g>
        <path d="M162 248l10-52h80l10 52Z" className={paper} />
        <path d="M144 248h136" strokeWidth="4" />
        {stickers.map((name, index) => {
          const spots = [
            [176, 204, -7],
            [208, 214, 6],
            [182, 229, -2],
          ] as const;
          const [x, y, rotate] = spots[index] ?? spots[0];
          const width = Math.max(32, name.length * 6.2 + 12);
          return (
            <g
              key={`${index}-${name}`}
              transform={`rotate(${rotate} ${x + width / 2} ${y + 7})`}
              className="scene-pop"
            >
              <rect
                x={x}
                y={y}
                width={width}
                height={14}
                rx={7}
                className={index === 0 ? "fill-signal" : paper}
                strokeWidth="1.5"
              />
              <Label
                x={x + width / 2}
                y={y + 10.5}
                size={9}
                className={index === 0 ? "fill-on-signal" : "fill-current"}
              >
                {name}
              </Label>
            </g>
          );
        })}
        {stickers.length === 0 && (
          <g className="scene-ghost" strokeDasharray="4 5" strokeWidth="1.5">
            <rect x="184" y="212" width="56" height="20" rx="10" />
          </g>
        )}
      </g>
    </svg>
  );
}
