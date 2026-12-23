import { useMemo, useState } from "react";
import { Axes, Canvas, Choice, Readout, Slider } from "./kit";
import { INK, at, clamp, fmt, normalCdf, normalPdf, plot, seeded } from "./math";
import { Machine } from "./player";
import { usePlayer } from "./use-player";

const mono = "var(--font-mono, monospace)";

/** A score that looks wonderful because the answer slipped into the training data. */
export function DataLeakageLab() {
  const [kind, setKind] = useState<"clean" | "future" | "twins">("future");
  const player = usePlayer(4, 1500);
  const s = player.step;
  const facts = {
    clean: { test: 0.81, live: 0.79, what: "Only facts known before the loan was given." },
    future: {
      test: 0.98,
      live: 0.61,
      what: "One column, “calls from recovery team”, is filled in after someone stops paying.",
    },
    twins: {
      test: 0.94,
      live: 0.68,
      what: "The same customer appears in both training and test rows.",
    },
  }[kind];
  const cols = ["age", "salary", kind === "future" ? "recovery calls" : "city", "repaid?"];
  return (
    <Machine
      stage={
        <Canvas w={440} h={232} label={`Test score ${facts.test}, score in real use ${facts.live}`}>
          {cols.map((c, i) => (
            <text
              key={c}
              x={58 + i * 78}
              y={22}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={kind === "future" && i === 2 && s >= 1 ? INK.a : INK.ink}
            >
              {c}
            </text>
          ))}
          {Array.from({ length: 6 }, (_, r) => {
            const test = r >= 4;
            const twin = kind === "twins" && (r === 1 || r === 5);
            return (
              <g key={r}>
                <rect
                  x={16}
                  y={32 + r * 24}
                  width={314}
                  height={20}
                  rx={5}
                  fill={test ? INK.b : INK.c}
                  fillOpacity={0.12}
                  stroke={twin && s >= 1 ? INK.a : "none"}
                  strokeWidth={2}
                />
                {[
                  [24, 31, 45, 52, 38, 31][r],
                  ["22k", "41k", "38k", "90k", "55k", "41k"][r],
                  kind === "future"
                    ? ["0", "0", "9", "0", "7", "0"][r]
                    : ["Pune", "Surat", "Delhi", "Kochi", "Indore", "Surat"][r],
                  ["yes", "yes", "no", "yes", "no", "yes"][r],
                ].map((v, i) => (
                  <text
                    key={i}
                    x={58 + i * 78}
                    y={46 + r * 24}
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily={mono}
                    fill={INK.ink}
                  >
                    {i === 3 && test ? "?" : v}
                  </text>
                ))}
              </g>
            );
          })}
          <text x={16} y={194} fontSize="10" fill={INK.muted}>
            Green rows train the model. Blue rows test it.
          </text>
          {[
            ["Test", facts.test, 2],
            ["Real use", facts.live, 3],
          ].map(([name, v, when], i) => (
            <g key={String(name)} opacity={s >= Number(when) ? 1 : 0.12} className="lab-move">
              <rect
                x={352 + i * 44}
                y={180 - 140 * Number(v)}
                width={32}
                height={140 * Number(v)}
                rx={5}
                fill={i ? INK.a : INK.b}
                fillOpacity={0.8}
              />
              <text
                x={368 + i * 44}
                y={172 - 140 * Number(v)}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fontFamily={mono}
                fill={INK.ink}
              >
                {Math.round(Number(v) * 100)}%
              </text>
              <text x={368 + i * 44} y={194} textAnchor="middle" fontSize="9.5" fill={INK.muted}>
                {name}
              </text>
            </g>
          ))}
        </Canvas>
      }
      player={player}
      say={
        [
          <>
            We want to predict who repays a loan. Can you spot anything the model shouldn't be
            allowed to see?
          </>,
          <>{facts.what}</>,
          <>
            On the test rows it scores {Math.round(facts.test * 100)}%.{" "}
            {kind === "clean" ? "A believable number." : "Everyone celebrates."}
          </>,
          <>
            In real use it scores {Math.round(facts.live * 100)}%.{" "}
            {kind === "clean"
              ? "Close to the test, so the test was honest."
              : "On the day of the loan, that hint doesn't exist. A score that looks too good is a warning."}
          </>,
        ][s]
      }
      controls={
        <Choice
          label="Dataset"
          value={kind}
          options={[
            { id: "future", label: "Column from the future" },
            { id: "twins", label: "Same person twice" },
            { id: "clean", label: "Clean" },
          ]}
          onChange={(v) => {
            setKind(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout
            label="Test minus real use"
            value={`${Math.round((facts.test - facts.live) * 100)} points`}
            tone={facts.test - facts.live > 0.1 ? "a" : "c"}
          />
          <Readout
            label="Trust this test?"
            value={kind === "clean" ? "Yes" : "No"}
            tone={kind === "clean" ? "c" : "a"}
          />
        </>
      }
    />
  );
}

const GATES = [
  { n: "Push", say: "A developer pushes a change. Nobody copies files to a server by hand." },
  {
    n: "Unit tests",
    say: "Small tests run first, because they're fast. A broken function stops here in seconds.",
  },
  {
    n: "Data checks",
    say: "Is today's training data the right shape? Missing columns and impossible values are caught here.",
  },
  {
    n: "Train",
    say: "The model is trained by a script, with a fixed seed and saved settings, so anyone can repeat it.",
  },
  {
    n: "Evaluate",
    say: "The new model must beat the one in use, on the same test set, for every important group of users.",
  },
  {
    n: "Package",
    say: "Code, model and libraries go into one container image, stamped with a version.",
  },
  {
    n: "Release",
    say: "It goes to a few users first. The old version stays ready, so going back takes one click.",
  },
];
/** A change walking through the checks between a laptop and real users. */
export function CiPipelineLab() {
  const [bug, setBug] = useState<"none" | "code" | "data" | "worse">("none");
  const stop = { none: 99, code: 1, data: 2, worse: 4 }[bug];
  const player = usePlayer(Math.min(GATES.length, stop + 1), 1200);
  const s = player.step;
  const failed = s === stop;
  const pos = (i: number): [number, number] =>
    i < 4 ? [22 + i * 106, 40] : [340 - (i - 4) * 106, 142];
  return (
    <Machine
      stage={
        <Canvas w={450} h={226} label={failed ? `Stopped at ${GATES[s]?.n}` : `At ${GATES[s]?.n}`}>
          <path
            d="M66,62H384C430,62 430,164 384,164H172"
            fill="none"
            stroke={INK.strong}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d="M66,62H384C430,62 430,164 384,164H172"
            fill="none"
            stroke={failed ? INK.a : INK.c}
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={6}
            strokeDasharray={`${s} 6`}
            className="lab-bar"
          />
          {GATES.map((g, i) => {
            const [x, y] = pos(i);
            const bad = failed && i === s;
            const ok = i < s || (i === s && !bad);
            return (
              <g key={g.n} className="lab-move">
                <rect
                  x={x}
                  y={y}
                  width={88}
                  height={44}
                  rx={12}
                  fill={INK.canvas}
                  stroke={bad ? INK.a : ok ? INK.c : INK.strong}
                  strokeWidth={i === s ? 3 : 1.5}
                />
                <text
                  x={x + 44}
                  y={y + 20}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="600"
                  fill={INK.ink}
                >
                  {g.n}
                </text>
                <text
                  x={x + 44}
                  y={y + 35}
                  textAnchor="middle"
                  fontSize="10"
                  fill={bad ? INK.a : ok ? INK.c : INK.muted}
                >
                  {bad ? "stopped" : ok ? (i === s ? "running" : "passed") : "waiting"}
                </text>
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        failed ? (
          <>
            {bug === "code" &&
              "A test failed, so the change stops here. It cost 20 seconds, not an outage."}
            {bug === "data" &&
              "A column arrived empty last night. Training on it would have quietly made a bad model."}
            {bug === "worse" &&
              "The new model is 3 points worse for customers in small towns. Better on average isn't enough, so it stays out."}
          </>
        ) : (
          GATES[s]?.say
        )
      }
      controls={
        <Choice
          label="Hide a problem"
          value={bug}
          options={[
            { id: "none", label: "All good" },
            { id: "code", label: "Code bug" },
            { id: "data", label: "Bad data" },
            { id: "worse", label: "Worse model" },
          ]}
          onChange={(v) => {
            setBug(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="Users who met the bug" value={bug === "none" ? "No bug" : "0"} tone="c" />
          <Readout
            label="Reached users"
            value={bug === "none" && s === 6 ? "Yes" : "Not yet"}
            tone={failed ? "a" : "b"}
          />
        </>
      }
    />
  );
}

/** Copies of a model server coming and going as the traffic changes. */
export function AutoscalingLab() {
  const [max, setMax] = useState(8);
  const [target, setTarget] = useState(65);
  const minutes = 60;
  const run = useMemo(() => {
    const out: { load: number; pods: number; use: number; late: number }[] = [];
    let pods = 2;
    let starting: number[] = [];
    for (let t = 0; t <= minutes; t++) {
      const load =
        60 +
        40 * Math.sin(t / 9) +
        (t > 22 && t < 41 ? 330 * Math.sin(((t - 22) / 19) * Math.PI) : 0);
      const arrived = starting.filter((x) => x <= t).length;
      pods = Math.min(max, pods + arrived);
      starting = starting.filter((x) => x > t);
      const use = (load / (pods * 60)) * 100;
      const want = clamp(Math.ceil((pods * use) / target), 1, max);
      if (want > pods + starting.length)
        starting.push(...Array<number>(want - pods - starting.length).fill(t + 3));
      else if (want < pods && t % 4 === 0) pods -= 1;
      out.push({ load, pods, use, late: Math.max(0, load - pods * 60) });
    }
    return out;
  }, [max, target]);
  const player = usePlayer(run.length, 190);
  const now = run[player.step] ?? run[0];
  if (!now) return null;
  const p = plot([0, minutes], [0, 480], { w: 440, h: 150, pad: 22 });
  const dropped = run.slice(0, player.step + 1).reduce((a, b) => a + b.late, 0);
  return (
    <Machine
      stepName="minute"
      stage={
        <Canvas
          w={440}
          h={236}
          label={`Minute ${player.step}: ${Math.round(now.load)} requests a second on ${now.pods} copies`}
        >
          <Axes p={p} grid={false} ticks={6} />
          <path
            d={p.path(run.map((r, i) => [i, r.pods * 60] as const).slice(0, player.step + 1))}
            fill="none"
            stroke={INK.c}
            strokeWidth={2}
          />
          <path
            d={p.path(run.map((r, i) => [i, r.load] as const).slice(0, player.step + 1))}
            fill="none"
            stroke={INK.a}
            strokeWidth={2.5}
          />
          <text x={26} y={16} fontSize="10" fill={INK.muted}>
            orange: requests a second. green: what the copies can handle
          </text>
          {Array.from({ length: max }, (_, i) => {
            const on = i < now.pods;
            const w = Math.min(46, 400 / max);
            const fill = clamp(now.use / 100, 0, 1);
            return (
              <g key={i} className="lab-move" opacity={on ? 1 : 0.28}>
                <rect
                  x={20 + i * w}
                  y={168}
                  width={w - 6}
                  height={52}
                  rx={7}
                  fill={INK.canvas}
                  stroke={on ? INK.c : INK.strong}
                  strokeDasharray={on ? "" : "3 3"}
                  strokeWidth={1.5}
                />
                {on && (
                  <rect
                    x={20 + i * w}
                    y={220 - 52 * fill}
                    width={w - 6}
                    height={52 * fill}
                    rx={7}
                    fill={now.use > 95 ? INK.a : INK.c}
                    fillOpacity={0.45}
                    className="lab-bar"
                  />
                )}
              </g>
            );
          })}
        </Canvas>
      }
      player={player}
      say={
        now.late > 0 ? (
          <>
            Overloaded: about {Math.round(now.late)} requests a second are waiting or failing.{" "}
            {now.pods >= max
              ? "You've hit your own limit of copies."
              : "New copies are starting, but a model takes about 3 minutes to load."}
          </>
        ) : player.step > 22 && player.step < 41 ? (
          <>The cricket final starts and traffic jumps. {now.pods} copies are sharing the load.</>
        ) : (
          <>
            {now.pods} copies, each {Math.round(now.use)}% busy. The rule tries to keep them near{" "}
            {target}%.
          </>
        )
      }
      controls={
        <>
          <Slider
            label="Most copies allowed"
            value={max}
            min={2}
            max={12}
            step={1}
            digits={0}
            onChange={setMax}
          />
          <Slider
            label="Aim to keep each this busy"
            value={target}
            min={30}
            max={95}
            step={5}
            digits={0}
            suffix="%"
            onChange={setTarget}
          />
        </>
      }
      readouts={
        <>
          <Readout
            label="Requests that struggled"
            value={Math.round(dropped * 60).toLocaleString("en-IN")}
            tone={dropped > 0 ? "a" : "c"}
          />
          <Readout label="Copies running" value={String(now.pods)} tone="b" />
        </>
      }
    />
  );
}

/** One definition of a feature, used in training and in the live app alike. */
export function FeatureStoreLab() {
  const [store, setStore] = useState<"no" | "yes">("no");
  const player = usePlayer(4, 1600);
  const s = player.step;
  const live = store === "yes" ? "3" : "7";
  const block = (
    x: number,
    y: number,
    w: number,
    t: string,
    n: string,
    on: boolean,
    color: string,
  ) => (
    <g className="lab-move">
      <rect
        x={x}
        y={y}
        width={w}
        height={46}
        rx={11}
        fill={color}
        fillOpacity={on ? 0.18 : 0.04}
        stroke={on ? color : INK.strong}
        strokeWidth={on ? 2.5 : 1.25}
      />
      <text
        x={x + w / 2}
        y={y + 20}
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="600"
        fill={INK.ink}
      >
        {t}
      </text>
      <text x={x + w / 2} y={y + 36} textAnchor="middle" fontSize="9.5" fill={INK.muted}>
        {n}
      </text>
    </g>
  );
  return (
    <Machine
      stage={
        <Canvas w={450} h={236} label={`Training sees 3 orders, the live app sees ${live}`}>
          {block(14, 92, 104, "Orders table", "every order", true, INK.b)}
          {store === "no" ? (
            <>
              <path
                d="M118,104C150,60 150,50 172,48M118,126C150,176 150,184 172,186"
                fill="none"
                stroke={INK.strong}
                strokeWidth={2}
              />
              {block(172, 24, 124, "Notebook code", "orders in 7 days, IST", s >= 1, INK.c)}
              {block(172, 164, 124, "App code", "orders in 7 days, UTC", s >= 2, INK.a)}
              <path d="M296,47H330M296,187H330" stroke={INK.strong} strokeWidth={2} />
            </>
          ) : (
            <>
              <path
                d="M118,115H172M296,108C312,60 312,50 330,48M296,124C312,176 312,186 330,186"
                fill="none"
                stroke={INK.c}
                strokeWidth={2}
              />
              {block(172, 92, 124, "Feature store", "one definition", s >= 1, INK.c)}
            </>
          )}
          {[
            ["Training", 24, "3"],
            ["Live app", 164, live],
          ].map(([name, y, v], i) => (
            <g key={String(name)} opacity={s >= i + 1 ? 1 : 0.2} className="lab-move">
              <rect
                x={330}
                y={Number(y)}
                width={106}
                height={46}
                rx={11}
                fill={INK.canvas}
                stroke={v === "3" ? INK.c : INK.a}
                strokeWidth={2}
              />
              <text x={342} y={Number(y) + 28} fontSize="11" fill={INK.ink}>
                {name}
              </text>
              <text
                x={426}
                y={Number(y) + 30}
                textAnchor="end"
                fontSize="19"
                fontWeight="700"
                fontFamily={mono}
                fill={v === "3" ? INK.c : INK.a}
              >
                {v}
              </text>
            </g>
          ))}
          <text x={225} y={228} textAnchor="middle" fontSize="10.5" fill={INK.muted}>
            Feature: how many orders did Asha place in the last 7 days?
          </text>
        </Canvas>
      }
      player={player}
      say={
        store === "no"
          ? [
              <>The same question will be asked twice: once in training, once in the live app.</>,
              <>A data scientist writes it in a notebook. Answer: 3 orders.</>,
              <>
                An app developer writes it again, from memory. A different time zone and cancelled
                orders left in. Answer: 7.
              </>,
              <>
                The model learned from one meaning and is used with another. No error appears; it's
                just quietly wrong. This is training-serving skew.
              </>,
            ][s]
          : [
              <>Now the feature is defined once, in one place.</>,
              <>Training asks the store and gets 3, as it was on that date.</>,
              <>The live app asks the same store and also gets 3.</>,
              <>
                Same code, same number. The store also remembers old values, so training can't peek
                at the future.
              </>,
            ][s]
      }
      controls={
        <Choice
          label="Set-up"
          value={store}
          options={[
            { id: "no", label: "Written twice" },
            { id: "yes", label: "Feature store" },
          ]}
          onChange={(v) => {
            setStore(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="Training sees" value="3" tone="c" />
          <Readout
            label="Live app sees"
            value={s >= 2 ? live : "…"}
            tone={live === "3" ? "c" : "a"}
          />
        </>
      }
    />
  );
}

/** The world moves; a model trained last year doesn't. */
export function DriftLab() {
  const [shift, setShift] = useState(1);
  const weeks = 20;
  const player = usePlayer(weeks + 1, 450);
  const t = player.step;
  const mu = 30 + shift * t * 0.55;
  const sd = 6 + shift * t * 0.08;
  const p = plot([10, 60], [0, 0.075], { w: 440, h: 168, pad: 22 });
  const xs = Array.from({ length: 101 }, (_, i) => 10 + i / 2);
  const bins = Array.from({ length: 10 }, (_, i) => 10 + i * 5);
  const psi = bins.reduce((sum, b, i) => {
    const lo = i === 0 ? -1e9 : b;
    const hi = i === 9 ? 1e9 : b + 5;
    const a = Math.max(1e-4, normalCdf(hi, 30, 6) - normalCdf(lo, 30, 6));
    const c = Math.max(1e-4, normalCdf(hi, mu, sd) - normalCdf(lo, mu, sd));
    return sum + (c - a) * Math.log(c / a);
  }, 0);
  const score = 0.86 - 0.32 * (1 - Math.exp(-psi / 1.4));
  const level = psi < 0.1 ? "Steady" : psi < 0.25 ? "Look closer" : "Act";
  return (
    <Machine
      stepName="week"
      stage={
        <Canvas
          w={440}
          h={236}
          label={`Week ${t}: drift score ${fmt(psi)}, accuracy ${fmt(score)}`}
        >
          <Axes p={p} grid={false} ticks={5} />
          <path
            d={p.path(xs.map((x) => [x, normalPdf(x, 30, 6)] as const))}
            fill={INK.b}
            fillOpacity={0.14}
            stroke={INK.b}
            strokeWidth={2}
          />
          <path
            d={p.path(xs.map((x) => [x, normalPdf(x, mu, sd)] as const))}
            fill={INK.a}
            fillOpacity={0.14}
            stroke={INK.a}
            strokeWidth={2}
          />
          <text x={26} y={16} fontSize="10" fill={INK.muted}>
            blue: customers' age in training. orange: customers this week
          </text>
          <g transform="translate(22,186)">
            <text fontSize="10.5" fill={INK.ink} y={9}>
              Drift
            </text>
            <rect x={52} width={344} height={11} rx={5.5} fill={INK.line} />
            <rect
              x={52}
              width={clamp((psi / 0.8) * 344, 2, 344)}
              height={11}
              rx={5.5}
              fill={psi < 0.1 ? INK.c : psi < 0.25 ? INK.d : INK.a}
              className="lab-bar"
            />
            <path d="M95,-4v19M159.5,-4v19" stroke={INK.ink} strokeWidth={1.25} />
            <text fontSize="10.5" fill={INK.ink} y={35}>
              Accuracy
            </text>
            <rect x={52} y={26} width={344} height={11} rx={5.5} fill={INK.line} />
            <rect
              x={52}
              y={26}
              width={344 * score}
              height={11}
              rx={5.5}
              fill={INK.b}
              className="lab-bar"
            />
          </g>
        </Canvas>
      }
      player={player}
      say={
        t === 0 ? (
          <>
            The day the model launched, real customers look just like the training data. The two
            hills sit on top of each other.
          </>
        ) : psi < 0.1 ? (
          <>Week {t}: small wobbles. Drift is below 0.1, so leave it alone.</>
        ) : psi < 0.25 ? (
          <>
            Week {t}: older customers are joining. Drift is past the first mark. Look at which
            feature moved, and why.
          </>
        ) : (
          <>
            Week {t}: the model is guessing about people it never studied. Accuracy is falling.
            Collect fresh labels and retrain.
          </>
        )
      }
      controls={
        <Slider
          label="How fast the world changes"
          value={shift}
          min={0}
          max={2}
          step={0.1}
          digits={1}
          onChange={setShift}
        />
      }
      readouts={
        <>
          <Readout label="Drift score (PSI)" value={fmt(psi, 3)} tone={psi < 0.1 ? "c" : "a"} />
          <Readout
            label="What to do"
            value={level}
            tone={psi < 0.1 ? "c" : psi < 0.25 ? "d" : "a"}
          />
        </>
      }
    />
  );
}

/** Is the new version better, or did it just get lucky this week? */
export function AbTestLab() {
  const [lift, setLift] = useState(1);
  const [daily, setDaily] = useState(400);
  const days = 28;
  const run = useMemo(() => {
    const rng = seeded(52);
    let [na, nb, sa, sb] = [0, 0, 0, 0];
    const out = [{ a: 0, b: 0, lo: -0.1, hi: 0.1, p: 1, n: 0 }];
    const draw = (n: number, p: number) =>
      clamp(Math.round(n * p + rng.normal() * Math.sqrt(n * p * (1 - p))), 0, n);
    for (let d = 0; d < days; d++) {
      na += daily;
      nb += daily;
      sa += draw(daily, 0.1);
      sb += draw(daily, 0.1 + lift / 100);
      const a = sa / na;
      const b = sb / nb;
      const se = Math.sqrt((a * (1 - a)) / na + (b * (1 - b)) / nb) || 1;
      const pool = (sa + sb) / (na + nb);
      const z = (b - a) / (Math.sqrt(pool * (1 - pool) * (1 / na + 1 / nb)) || 1);
      out.push({
        a,
        b,
        lo: b - a - 1.96 * se,
        hi: b - a + 1.96 * se,
        p: 2 * (1 - normalCdf(Math.abs(z))),
        n: na,
      });
    }
    return out;
  }, [lift, daily]);
  const player = usePlayer(days + 1, 380);
  const now = run[player.step] ?? run[0];
  if (!now) return null;
  const p = plot([0, days], [-0.05, 0.07], { w: 440, h: 210, pad: 28 });
  const sure = player.step > 0 && (now.lo > 0 || now.hi < 0);
  return (
    <Machine
      stepName="day"
      stage={
        <Canvas
          w={440}
          h={224}
          label={`Day ${player.step}: difference ${fmt((now.b - now.a) * 100)} points, between ${fmt(now.lo * 100)} and ${fmt(now.hi * 100)}`}
        >
          <Axes p={p} grid={false} ticks={7} />
          <path
            d={`${p.path(run.slice(1, player.step + 1).map((r, i) => [i + 1, r.hi] as const))}${run
              .slice(1, player.step + 1)
              .map((r, i) => [i + 1, r.lo] as const)
              .reverse()
              .map(([x, y]) => `L${p.sx(x)},${p.sy(clamp(y, -0.05, 0.07))}`)
              .join("")}${player.step ? "Z" : ""}`}
            fill={sure ? INK.c : INK.b}
            fillOpacity={0.2}
          />
          <path
            d={p.path(run.slice(1, player.step + 1).map((r, i) => [i + 1, r.b - r.a] as const))}
            fill="none"
            stroke={sure ? INK.c : INK.b}
            strokeWidth={2.5}
          />
          <line x1={28} x2={412} y1={p.sy(0)} y2={p.sy(0)} stroke={INK.ink} strokeWidth={1.5} />
          <text x={34} y={p.sy(0) - 5} fontSize="10" fill={INK.muted}>
            no difference
          </text>
          <text x={220} y={220} textAnchor="middle" fontSize="10" fill={INK.muted}>
            day of the test (band: where the true difference probably is)
          </text>
        </Canvas>
      }
      player={player}
      say={
        player.step === 0 ? (
          <>
            Half the visitors see the old page, half see the new one. The old one sells to 10 in
            100. Is the new one better?
          </>
        ) : sure ? (
          <>
            The whole band is {now.lo > 0 ? "above" : "below"} zero.{" "}
            {player.step < 7
              ? "But it's only been a few days. Stopping the moment it looks good fools you often, so finish the plan."
              : "With this many visitors, luck is an unlikely explanation."}
          </>
        ) : (
          <>
            The band still crosses zero, so “no difference” is still possible.{" "}
            {lift === 0
              ? "Here there really is no difference."
              : "More visitors make the band thinner."}
          </>
        )
      }
      controls={
        <>
          <Slider
            label="True improvement (points)"
            value={lift}
            min={-1}
            max={3}
            step={0.25}
            onChange={setLift}
          />
          <Slider
            label="Visitors a day, each side"
            value={daily}
            min={50}
            max={3000}
            step={50}
            digits={0}
            onChange={setDaily}
          />
        </>
      }
      readouts={
        <>
          <Readout
            label="Difference so far"
            value={`${fmt((now.b - now.a) * 100)} points`}
            tone="b"
          />
          <Readout label="p-value" value={fmt(now.p, 3)} tone={now.p < 0.05 ? "c" : "a"} />
        </>
      }
    />
  );
}

/** A new model meets a few users first, with a hand on the brake. */
export function CanaryLab() {
  const [bad, setBad] = useState<"good" | "bad">("bad");
  const plan = [1, 5, 25, 50, 100];
  const stopAt = bad === "bad" ? 2 : 99;
  const player = usePlayer(bad === "bad" ? 4 : 6, 1500);
  const s = player.step;
  const back = bad === "bad" && s === 3;
  const share = s === 0 ? 0 : back ? 0 : at(plan, s - 1);
  const errors = bad === "bad" && s === stopAt ? 6.1 : bad === "bad" && s === 1 ? 2.4 : 0.8;
  const rng = seeded(19);
  const people = Array.from({ length: 100 }, () => rng.next());
  const order = people
    .map((v, i) => [v, i] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, i]) => i);
  const onNew = new Set(order.slice(0, share));
  return (
    <Machine
      stage={
        <Canvas
          w={440}
          h={214}
          label={`${share}% of users on the new model, ${fmt(errors, 1)}% errors`}
        >
          {people.map((_, i) => {
            const mine = onNew.has(i);
            const x = 24 + (i % 20) * 20;
            const y = 24 + Math.floor(i / 20) * 24;
            const hurt = mine && bad === "bad" && (i * 7) % 16 === 0;
            return (
              <g key={i} className="lab-move">
                <circle
                  cx={x}
                  cy={y - 3.5}
                  r={4.2}
                  fill={hurt ? INK.a : mine ? INK.b : INK.strong}
                />
                <path
                  d={`M${x - 6.5},${y + 9}a6.5,6.5 0 0 1 13,0z`}
                  fill={hurt ? INK.a : mine ? INK.b : INK.strong}
                />
              </g>
            );
          })}
          <text x={18} y={156} fontSize="10.5" fill={INK.muted}>
            grey: old model. blue: new model. orange: new model, and something broke
          </text>
          <text x={18} y={182} fontSize="11" fill={INK.ink}>
            Errors on the new model
          </text>
          <rect x={150} y={173} width={200} height={11} rx={5.5} fill={INK.line} />
          <rect
            x={150}
            y={173}
            width={clamp(errors * 26, 2, 200)}
            height={11}
            rx={5.5}
            fill={errors > 3 ? INK.a : INK.c}
            className="lab-bar"
          />
          <path d="M228,168v21" stroke={INK.ink} strokeWidth={1.5} />
          <text x={228} y={204} textAnchor="middle" fontSize="9.5" fill={INK.muted}>
            stop line, 3%
          </text>
          <text
            x={422}
            y={183}
            textAnchor="end"
            fontSize="12"
            fontWeight="600"
            fontFamily={mono}
            fill={INK.ink}
          >
            {fmt(errors, 1)}%
          </text>
        </Canvas>
      }
      player={player}
      say={
        s === 0 ? (
          <>
            The new model passed every test on our side. Real users always find something we didn't.
            So we don't give it to everyone.
          </>
        ) : back ? (
          <>
            Everyone is back on the old model in under a minute. About 5 users in 100 were exposed,
            and only a few of those had trouble.
          </>
        ) : bad === "bad" && s === 2 ? (
          <>
            At {share}% the error rate crosses the stop line. No meeting needed: the rule was agreed
            in advance, so it rolls back by itself.
          </>
        ) : share === 100 ? (
          <>
            It stayed healthy at every stage, so now everyone has it. The old version is kept for a
            while, just in case.
          </>
        ) : (
          <>
            {share}% of users get the new model. We watch errors, speed and complaints before going
            further.
          </>
        )
      }
      controls={
        <Choice
          label="The new model is"
          value={bad}
          options={[
            { id: "bad", label: "Secretly broken" },
            { id: "good", label: "Fine" },
          ]}
          onChange={(v) => {
            setBad(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="On the new model" value={`${share}%`} tone="b" />
          <Readout
            label="Decision"
            value={
              back || (bad === "bad" && s === 2)
                ? "Roll back"
                : s === 0
                  ? "Start"
                  : share === 100
                    ? "Done"
                    : "Go on"
            }
            tone={bad === "bad" && s >= 2 ? "a" : "c"}
          />
        </>
      }
    />
  );
}

/** Where a GPU's memory goes when you train or run a big model. */
export function GpuMemoryLab() {
  const [size, setSize] = useState(7);
  const [bits, setBits] = useState<"32" | "16" | "4">("16");
  const [job, setJob] = useState<"train" | "lora" | "run">("train");
  const player = usePlayer(5, 1100);
  const s = player.step;
  const bytes = Number(bits) / 8;
  const weights = size * bytes;
  const parts = [
    {
      n: "Weights",
      v: weights,
      c: INK.b,
      say: `${size} billion weights at ${bits} bits each: ${size} × ${fmt(bytes, 1)} = ${fmt(weights, 1)} GB, before doing anything.`,
    },
    {
      n: "Gradients",
      v: job === "train" ? weights : job === "lora" ? 0.1 : 0,
      c: INK.a,
      say:
        job === "train"
          ? "Training needs one blame number for every weight, so that doubles it."
          : job === "lora"
            ? "With LoRA only the small added tables need gradients, so this is tiny."
            : "Just running the model needs no gradients.",
    },
    {
      n: "Optimiser",
      v: job === "train" ? size * 8 : job === "lora" ? 0.2 : 0,
      c: INK.d,
      say:
        job === "train"
          ? `Adam remembers two extra 32-bit numbers per weight: ${fmt(size * 8, 0)} GB. Often the biggest part.`
          : job === "lora"
            ? "Adam only tracks the small tables."
            : "No optimiser when you aren't training.",
    },
    {
      n: job === "run" ? "KV cache" : "Activations",
      v: job === "run" ? 0.4 + size * 0.12 : 1.5 + size * 0.45,
      c: INK.c,
      say:
        job === "run"
          ? "While writing, it keeps the keys and values of every word so far. Long chats and many users make this grow."
          : "The numbers each layer produced are kept until the backward pass. Bigger batches make this grow.",
    },
  ];
  const shown = parts.slice(0, Math.max(0, s));
  const total = shown.reduce((a, b) => a + b.v, 0);
  const all = parts.reduce((a, b) => a + b.v, 0);
  const cards = [
    { n: "Free Colab", g: 16 },
    { n: "Gaming card", g: 24 },
    { n: "Data-centre card", g: 80 },
  ];
  const scale = 396 / Math.max(90, all * 1.05);
  const starts = shown.map((_, i) => shown.slice(0, i).reduce((a, b) => a + b.v, 0));
  return (
    <Machine
      stage={
        <Canvas w={440} h={206} label={`${fmt(total, 1)} GB used so far`}>
          <rect x={22} y={34} width={396} height={46} rx={9} fill={INK.line} fillOpacity={0.6} />
          {shown.map((q, i) => (
            <rect
              key={q.n}
              x={22 + at(starts, i) * scale}
              y={34}
              width={Math.max(0, q.v * scale)}
              height={46}
              rx={6}
              fill={q.c}
              fillOpacity={0.75}
              stroke={INK.canvas}
              strokeWidth={1.5}
              className="lab-bar"
            />
          ))}
          {cards.map((c, i) => (
            <g key={c.n} className="lab-move">
              <line
                x1={22 + c.g * scale}
                x2={22 + c.g * scale}
                y1={26}
                y2={98 + i * 14}
                stroke={INK.ink}
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={clamp(26 + c.g * scale, 26, 330)}
                y={102 + i * 14}
                fontSize="10.5"
                fill={total > c.g ? INK.a : INK.c}
                fontWeight="600"
              >
                {c.n}, {c.g} GB{s === 4 ? (total > c.g ? ": too small" : ": fits") : ""}
              </text>
            </g>
          ))}
          {parts.map((q, i) => (
            <g key={q.n} transform={`translate(${22 + i * 102},178)`} opacity={i < s ? 1 : 0.35}>
              <rect y={-9} width={11} height={11} rx={3} fill={q.c} />
              <text x={16} fontSize="10.5" fill={INK.ink}>
                {q.n}
              </text>
              <text x={16} y={15} fontSize="10.5" fontFamily={mono} fill={INK.muted}>
                {fmt(q.v, 1)} GB
              </text>
            </g>
          ))}
        </Canvas>
      }
      player={player}
      say={
        s === 0 ? (
          <>Will it fit? Before renting a GPU, count. Press Play to add each part.</>
        ) : (
          parts[s - 1]?.say
        )
      }
      controls={
        <>
          <Choice
            label="Job"
            value={job}
            options={[
              { id: "train", label: "Full training" },
              { id: "lora", label: "LoRA tuning" },
              { id: "run", label: "Just running" },
            ]}
            onChange={setJob}
          />
          <Slider
            label="Model size (billion weights)"
            value={size}
            min={1}
            max={70}
            step={1}
            digits={0}
            onChange={setSize}
          />
          <Choice
            label="Bits per weight"
            value={bits}
            options={[
              { id: "32", label: "32" },
              { id: "16", label: "16" },
              { id: "4", label: "4" },
            ]}
            onChange={setBits}
          />
        </>
      }
      readouts={
        <>
          <Readout label="Needed in all" value={`${fmt(all, 1)} GB`} tone="a" />
          <Readout
            label="Smallest card that fits"
            value={cards.find((c) => c.g >= all)?.n ?? "More than one"}
            tone="c"
          />
        </>
      }
    />
  );
}

const JOBS = [
  { id: "A", start: 0, len: 9 },
  { id: "B", start: 0, len: 3 },
  { id: "C", start: 1, len: 5 },
  { id: "D", start: 2, len: 2 },
  { id: "E", start: 3, len: 6 },
  { id: "F", start: 4, len: 3 },
  { id: "G", start: 5, len: 4 },
  { id: "H", start: 6, len: 2 },
];
/** Requests of different lengths sharing a GPU: wait for the bus, or hop on when a seat frees. */
export function BatchingLab() {
  const [mode, setMode] = useState<"static" | "continuous">("static");
  const seats = 3;
  const plan = useMemo(() => {
    const out: { id: string; seat: number; from: number; to: number; wait: number }[] = [];
    if (mode === "static") {
      let t = 0;
      for (let i = 0; i < JOBS.length; i += seats) {
        const group = JOBS.slice(i, i + seats);
        const begin = Math.max(t, ...group.map((j) => j.start));
        group.forEach((j, k) =>
          out.push({ id: j.id, seat: k, from: begin, to: begin + j.len, wait: begin - j.start }),
        );
        t = begin + Math.max(...group.map((j) => j.len));
      }
    } else {
      const free = [0, 0, 0];
      for (const j of JOBS) {
        const seat = free.indexOf(Math.min(...free));
        const begin = Math.max(j.start, at(free, seat));
        out.push({ id: j.id, seat, from: begin, to: begin + j.len, wait: begin - j.start });
        free[seat] = begin + j.len;
      }
    }
    return out;
  }, [mode]);
  const end = Math.max(...plan.map((q) => q.to));
  const player = usePlayer(end + 1, 480);
  const t = player.step;
  const colors = [INK.a, INK.b, INK.c, INK.d];
  const w = 390 / 20;
  const used = plan.reduce((a, q) => a + (q.to - q.from), 0) / (end * seats);
  return (
    <Machine
      stepName="tick"
      stage={
        <Canvas
          w={450}
          h={200}
          label={`Tick ${t}: ${plan.filter((q) => q.to <= t).length} of 8 answers finished`}
        >
          {Array.from({ length: seats }, (_, i) => (
            <g key={i}>
              <text x={14} y={48 + i * 44} fontSize="10.5" fill={INK.muted}>
                slot {i + 1}
              </text>
              <rect
                x={48}
                y={26 + i * 44}
                width={390}
                height={34}
                rx={7}
                fill={INK.line}
                fillOpacity={0.5}
              />
            </g>
          ))}
          {plan.map((q, i) => {
            const width = clamp(t - q.from, 0, q.to - q.from) * w;
            return (
              <g key={q.id}>
                <rect
                  x={48 + q.from * w}
                  y={26 + q.seat * 44}
                  width={width}
                  height={34}
                  rx={7}
                  fill={colors[i % 4]}
                  fillOpacity={0.6}
                  stroke={INK.canvas}
                  strokeWidth={1.5}
                  className="lab-bar"
                />
                {width > 12 && (
                  <text
                    x={54 + q.from * w}
                    y={48 + q.seat * 44}
                    fontSize="12"
                    fontWeight="700"
                    fill={INK.ink}
                  >
                    {q.id}
                  </text>
                )}
              </g>
            );
          })}
          <line
            x1={48 + t * w}
            x2={48 + t * w}
            y1={16}
            y2={158}
            stroke={INK.ink}
            strokeWidth={1.75}
            className="lab-move"
          />
          <text x={48} y={182} fontSize="10.5" fill={INK.ink}>
            Waiting:{" "}
            {JOBS.filter((j) => j.start <= t && (plan.find((q) => q.id === j.id)?.from ?? 0) > t)
              .map((j) => j.id)
              .join(", ") || "nobody"}
          </text>
        </Canvas>
      }
      player={player}
      say={
        mode === "static" ? (
          <>
            Batches are like a bus: B finished long ago, but its seat stays empty until A, the
            slowest, is done. Everyone else waits at the stop.
          </>
        ) : (
          <>
            The moment an answer finishes, the next request takes its place, even in the middle of
            others. No seat stays empty for long.
          </>
        )
      }
      controls={
        <Choice
          label="Batching"
          value={mode}
          options={[
            { id: "static", label: "Wait for the whole batch" },
            { id: "continuous", label: "Continuous" },
          ]}
          onChange={(v) => {
            setMode(v);
            player.go(0);
          }}
        />
      }
      readouts={
        <>
          <Readout label="All done at tick" value={String(end)} tone="a" />
          <Readout label="GPU busy" value={`${Math.round(used * 100)}%`} tone="c" />
          <Readout
            label="Average wait"
            value={`${fmt(plan.reduce((a, q) => a + q.wait, 0) / plan.length, 1)} ticks`}
            tone="b"
          />
        </>
      }
    />
  );
}
