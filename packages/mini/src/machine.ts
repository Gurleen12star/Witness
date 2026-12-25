import type { ClassDecl, Expr, FnDecl, MiniLanguage, Program, TypeNode } from "./ast.js";
import { brief, show, type Step } from "./record.js";
import {
  arith,
  Cell,
  Ch,
  ch,
  ClassRef,
  Dict,
  ElementRef,
  Fn,
  Iter,
  long,
  Long,
  lowerBound,
  MiniRuntimeError,
  num,
  Obj,
  order,
  Pointer,
  real,
  Real,
  Seq,
  Stream,
  Text,
  textOf,
  Thrown,
  type ClassInfo,
  type Convert,
  type DictKind,
  type Entry,
  type Ref,
  type SeqKind,
  type Value,
  WeakPointer,
} from "./values.js";

/** An argument: its value, and where it's kept when it's a variable and not a passing result. */
export type Arg = { v: Value; r: Ref | null };

export type Frame = {
  cells: Ref[];
  self: Obj | null;
  /** C++: values this function must destroy when their block ends, oldest first. */
  owned: Ref[];
  ret: Value;
  /** For the simulation: `fib(3)`, and the names a line can see. */
  label: string;
  names: (f: Frame) => [string, Ref][];
  pending: { line: number; told: boolean } | null;
};

export type Method = {
  decl: FnDecl;
  name: string;
  cls: Cls | null;
  /** Set when it's compiled: runs the body in a frame whose parameters are bound. */
  run: ((f: Frame) => void) | null;
  slots: number;
  params: { name: string; as: Convert; ref: boolean; init: ((f: Frame) => Value) | null }[];
  returns: Convert;
  returnsRef: boolean;
  names: (f: Frame) => [string, Ref][];
};

export type FieldPlan = {
  name: string;
  as: Convert;
  /** Makes the first value. Runs with the object as `this`. */
  init: (f: Frame) => Value;
  /** True when the class gives no value itself. */
  bare: boolean;
  /** What it holds before that. */
  zero: () => Value;
};

export class Cls implements ClassInfo {
  [more: string]: unknown;
  readonly name: string;
  readonly kind: ClassDecl["kind"];
  bases: Cls[] = [];
  /** Names of bases the program doesn't define: Runnable, Comparable. */
  otherBases: string[] = [];
  readonly methods = new Map<string, Method[]>();
  readonly statics = new Map<string, Ref>();
  readonly staticPlans: FieldPlan[] = [];
  staticsReady = false;
  staticBlocks: ((f: Frame) => void)[] = [];
  blocks: ((f: Frame) => void)[] = [];
  readonly fields: FieldPlan[] = [];
  readonly ctors: Method[] = [];
  dtor: Method | null = null;
  readonly values: Obj[] = [];
  outer: Cls | null = null;
  /** Whether the engine brought it: std::exception, Java's Exception. */
  given = false;
  constructor(readonly decl: ClassDecl) {
    this.name = decl.name;
    this.kind = decl.kind;
  }
  is(name: string): boolean {
    return (
      this.name === name || this.otherBases.includes(name) || this.bases.some((b) => b.is(name))
    );
  }
  find(name: string): Method[] | null {
    const own = this.methods.get(name);
    if (own) return own;
    for (const base of this.bases) {
      const found = base.find(name);
      if (found) return found;
    }
    return null;
  }
  /** A method with a body, or one that at least is named here: interfaces come last. */
  findAll(name: string): Method[] {
    const out = [...(this.methods.get(name) ?? [])];
    for (const base of this.bases) out.push(...base.findAll(name));
    return out;
  }
  static_(name: string): Ref | null {
    const own = this.statics.get(name);
    if (own) return own;
    for (const base of this.bases) {
      const found = base.static_(name);
      if (found) return found;
    }
    return null;
  }
  hasField(name: string): boolean {
    return this.fields.some((f) => f.name === name) || this.bases.some((b) => b.hasField(name));
  }
  hasStatic(name: string): boolean {
    return (
      this.staticPlans.some((f) => f.name === name) ||
      this.statics.has(name) ||
      this.bases.some((b) => b.hasStatic(name))
    );
  }
  hasMethod(name: string): boolean {
    return this.methods.has(name) || this.bases.some((b) => b.hasMethod(name));
  }
}

export type Limits = { ops: number; ms: number; output: number; steps: number };
/** Types that never hold a container. */
const PLAIN =
  /^(int|long|short|byte|double|float|char|bool|boolean|size_t|u?int\d*_t|string|String|Integer|Long|Double|Character|Boolean)$/;

export const LIMITS: Limits = { ops: 60_000_000, ms: 8_000, output: 200_000, steps: 1500 };

/** The library of one language: its functions, constants and the methods of its own types. */
export type Library = {
  constant(name: string): Value | undefined;
  fn(name: string): ((args: Arg[], targs: TypeNode[]) => Value) | undefined;
  /** `Math.max`, `numeric_limits<int>::max`. */
  scoped(path: TypeNode, name: string): Value | ((args: Arg[]) => Value) | undefined;
  method(on: Arg, name: string, args: Arg[]): Value;
  field(on: Value, name: string): Ref | undefined;
  make(type: TypeNode, args: Arg[], braces: boolean): Value;
  prelude: string;
};

/** Memory, classes, calls and the recorder: everything a running program shares. */
export class Machine {
  readonly java: boolean;
  readonly out = new Stream("out");
  readonly err = new Stream("err");
  readonly in = new Stream("in");
  readonly classes = new Map<string, Cls>();
  readonly functions = new Map<string, Method[]>();
  readonly globals = new Map<string, Ref>();
  readonly enums = new Map<string, Value>();
  aliases: Program["aliases"] = new Map();
  lib!: Library;
  /** Set when some class has a destructor or a smart pointer is used: only then is anything destroyed. */
  destroys = false;
  recording = false;
  readonly steps: Step[] = [];
  /** Names of functions and classes the student didn't write: their lines aren't recorded. */
  quiet = 0;
  line = 0;
  private ops = 0;
  private depth = 0;
  private readonly from = Date.now();
  readonly stack: Frame[] = [];
  full = false;

  constructor(
    readonly language: MiniLanguage,
    readonly limits: Limits,
  ) {
    this.java = language === "java";
  }

  /* --------------------------------------------------------------------------- Limits */

  tick(line: number) {
    if (this.quiet === 0) this.line = line;
    this.ops += 1;
    if ((this.ops & 8191) === 0) {
      if (this.ops > this.limits.ops || Date.now() - this.from > this.limits.ms)
        throw new MiniRuntimeError(
          "It ran for too long, so it was stopped. Is there a loop that never ends?",
          this.line,
          "timeout",
        );
    }
  }
  print(text: string, to: Stream = this.out) {
    to.text += text;
    if (to.text.length > this.limits.output)
      throw new MiniRuntimeError(
        "It printed too much, so it was stopped. Is there a loop that never ends?",
        this.line,
        "timeout",
      );
  }

  /* --------------------------------------------------------------------------- Recorder */

  /** Writes down one step. Past the limit the program goes on, but nothing more is recorded. */
  record(f: Frame, line: number, note: string, test?: boolean) {
    if (!this.recording || this.quiet > 0) return;
    if (this.steps.length >= this.limits.steps) {
      this.full = true;
      this.recording = false;
      return;
    }
    const seen = new Set<number>();
    const vars: Step["v"] = [];
    if (f.self && !f.self.cls["given"]) vars.push(["this", show(f.self, seen)]);
    for (const [name, ref] of f.names(f)) vars.push([name, show(ref.v, seen)]);
    this.steps.push({
      l: line,
      v: vars,
      o: this.out.text.length,
      n: note,
      s: this.stack.filter((g) => g.label).map((g) => g.label),
      ...(test === undefined ? {} : { t: test }),
    });
  }
  brief(value: Value): string {
    return brief(show(value, new Set()));
  }

  /* ------------------------------------------------------------------------------ Calls */

  /** Chooses among functions of the same name by the number and kinds of what's given. */
  choose(list: readonly Method[], args: readonly Arg[]): Method {
    if (list.length === 1) return list[0] as Method;
    let best: Method | null = null;
    let top = -Infinity;
    for (const m of list) {
      const params = m.decl.params;
      const rest = params.at(-1)?.rest;
      const least = params.filter((p) => !p.init && !p.rest).length;
      if (args.length < least || (!rest && args.length > params.length)) continue;
      let score = m.decl.body ? 0.5 : 0;
      params.forEach((p, i) => {
        const a = args[i];
        if (a) score += this.fit(p.type, a.v, a.r !== null, m.decl.generic);
      });
      if (rest) score -= 1;
      if (score > top) {
        top = score;
        best = m;
      }
    }
    return best ?? (list[0] as Method);
  }
  private fit(type: TypeNode, value: Value, stays: boolean, generic: string[]): number {
    const { name } = type;
    if (generic.includes(name)) return 1;
    if (type.move && stays) return -20;
    const extra = type.move && !stays ? 1 : 0;
    if (type.ptr > 0) {
      const to = value instanceof Pointer ? value.to?.v : undefined;
      if (to instanceof Obj && to.cls instanceof Cls)
        return to.cls.name === name ? 6 : to.cls.is(name) ? 5 : name === "void" ? 1 : -20;
      return value === null
        ? 2
        : value instanceof Pointer || (value instanceof Seq && value.kind === "array")
          ? 4
          : typeof value === "string" && name === "char"
            ? 5
            : -20;
    }
    if (type.dims > 0) {
      if (value === null) return 4;
      if (!(value instanceof Seq)) return -20;
      // `int[]`, `String[]` and `int[][]` are told apart by what's inside.
      const inside = value.a[0] ?? value.empty?.() ?? null;
      const one = this.fit({ ...type, dims: type.dims - 1 }, inside, false, generic);
      return one < 0 ? -20 : 3 + one / 10;
    }
    if (typeof value === "number") {
      if (/^(int|Integer|int32_t)$/.test(name)) return 5;
      if (/^(long|int64_t|Long|size_t|uint32_t|short|byte)$/.test(name)) return 3;
      if (/^(double|float|Double)$/.test(name)) return 2;
      if (/^(char|bool|boolean)$/.test(name)) return 1;
      return name === "Object" || name === "auto" ? 1 : -10;
    }
    if (value instanceof Long)
      return /^(long|int64_t|Long|size_t|uint64_t|uint32_t)$/.test(name)
        ? 5
        : /^(double|float|int)$/.test(name)
          ? 2
          : name === "Object"
            ? 1
            : -10;
    if (value instanceof Real)
      return name === (value.single ? "float" : "double")
        ? 5
        : /^(double|float|Double)$/.test(name)
          ? 4
          : /^(int|long)$/.test(name) && !this.java
            ? 1
            : name === "Object"
              ? 1
              : -10;
    if (typeof value === "boolean")
      return /^bool(ean)?$|^Boolean$/.test(name)
        ? 5
        : name === "int"
          ? 2
          : name === "Object"
            ? 1
            : -10;
    if (value instanceof Ch)
      return /^(char|Character)$/.test(name)
        ? 5
        : /^(int|long)$/.test(name)
          ? 3
          : name === "Object"
            ? 1
            : -10;
    if (textOf(value) !== null)
      return /^(string|String|string_view|CharSequence)$/.test(name)
        ? 5
        : name === "Object"
          ? 1
          : -10;
    if (value === null) return /^(int|long|double|char|bool|boolean|float)$/.test(name) ? -20 : 1;
    if (value instanceof Obj) {
      const cls = value.cls as Cls;
      if (cls.name === name) return 6 + extra + (type.ref && !type.constant && stays ? 0.5 : 0);
      if (cls instanceof Cls && cls.is(name)) return 4 + extra;
      return this.classes.has(name) ? -20 : 0;
    }
    if (value instanceof Fn) return /^(function|auto)$/.test(name) || this.java ? 2 : -5;
    if (value instanceof Seq || value instanceof Dict) {
      if (this.classes.has(name) || PLAIN.test(name)) return -20;
      const inside = value instanceof Seq ? value.a[0] : undefined;
      const item = type.args[0];
      if (inside !== undefined && item && type.args.length === 1)
        return this.fit(item, inside, false, generic) < 0 ? -20 : 3;
      return 2;
    }
    return 0;
  }

  bind(m: Method, frame: Frame, args: readonly Arg[]) {
    const { params } = m;
    for (let i = 0; i < params.length; i++) {
      const p = params[i] as Method["params"][number];
      const a = args[i];
      if (m.decl.params[i]?.rest) {
        const given = args.slice(i);
        const only = given[0]?.v;
        const type = m.decl.params[i]?.type;
        const whole = given.length === 1 && only instanceof Seq && (type?.dims ?? 1) === 1;
        frame.cells[i] = new Cell(
          whole
            ? only
            : new Seq(
                given.map((g) => g.v),
                "array",
              ),
        );
        break;
      }
      if (!a) {
        if (!p.init)
          throw new MiniRuntimeError(`${m.name} needs a value for “${p.name}”.`, this.line);
        frame.cells[i] = new Cell(p.as(p.init(frame)), p.as);
      } else if (p.ref) frame.cells[i] = a.r ?? new Cell(a.v, p.as);
      else {
        const cell = new Cell(this.put(p.as, a.v, a.r !== null), p.as);
        frame.cells[i] = cell;
        if (this.destroys) frame.owned.push(cell);
      }
    }
  }

  invoke(m: Method, self: Obj | null, args: readonly Arg[], captured: Ref[] | null = null): Value {
    if (!m.run)
      throw new MiniRuntimeError(`“${m.name}” is declared, but it has no body.`, this.line);
    const frame: Frame = {
      cells: captured ? captured.slice() : new Array<Ref>(m.slots),
      self,
      owned: [],
      ret: undefined,
      label: "",
      names: m.names,
      pending: null,
    };
    this.bind(m, frame, args);
    if (this.depth > 2400) this.tooDeep(m);
    const given = m.cls?.given === true;
    if (given) this.quiet += 1;
    if (this.recording && this.quiet === 0) this.tellCall(m, frame, args);
    this.depth += 1;
    this.stack.push(frame);
    const { line } = this;
    if (frame.label && m.name !== "main") this.tellStart(m, frame);
    try {
      (m.run as (f: Frame) => void)(frame);
      if (frame.owned.length > 0) this.release(frame, 0);
    } catch (error) {
      // An error on its way out: what this function owned is destroyed before the next one up.
      if (frame.owned.length > 0 && error instanceof Thrown) this.release(frame, 0);
      throw error;
    } finally {
      this.stack.pop();
      this.depth -= 1;
      if (given) this.quiet -= 1;
    }
    this.line = line;
    return m.returnsRef ? frame.ret : m.returns(frame.ret);
  }
  // Kept apart from invoke: a function that calls itself then needs less of the stack for each call.
  private tooDeep(m: Method): never {
    throw new MiniRuntimeError(
      `${m.name} calls itself too many times: the call stack is full. Does it have a case where it stops?`,
      this.line,
      "StackOverflowError",
    );
  }
  private tellCall(m: Method, frame: Frame, args: readonly Arg[]) {
    const caller = this.stack.at(-1);
    frame.label =
      m.name === "main"
        ? "main"
        : `${m.cls && m.name !== m.cls.name && !this.java ? `${m.cls.name}::` : ""}${m.name}(${args.map((a) => this.brief(a.v)).join(", ")})`;
    if (caller?.pending && !caller.pending.told) {
      caller.pending.told = true;
      this.record(caller, caller.pending.line, `This line calls ${frame.label}.`);
    }
  }
  private tellStart(m: Method, frame: Frame) {
    const given = m.params
      .filter((p) => p.name)
      .map((p, i) => `${p.name} = ${this.brief(frame.cells[i]?.v)}`);
    this.record(
      frame,
      m.decl.line,
      given.length ? `${m.name} starts with ${given.join(", ")}.` : `${m.name} starts.`,
    );
  }
  /** Calls anything that can be called: a lambda, a function, an object with operator() or one method. */
  callValue(fn: Value, args: Arg[]): Value {
    if (fn instanceof Fn)
      return fn.call(
        args.map((a) => a.v),
        args.map((a) => a.r),
      );
    if (fn instanceof Pointer) return this.callValue(fn.ref.v, args);
    if (fn instanceof Obj) {
      const cls = fn.cls as Cls;
      if (!this.java) {
        const found = cls.findAll("operator()");
        if (found.length > 0) return this.invoke(this.choose(found, args), fn, args);
      } else {
        const names = [...this.allMethods(cls)].filter(
          (m) => !m.fixed && m.name !== "toString" && m.name !== "equals" && m.name !== "hashCode",
        );
        const only = this.lambdaMethod(cls) ?? names[0]?.name;
        if (only) return this.callMethod(fn, only, args);
      }
    }
    throw new MiniRuntimeError("This isn't a function, so it can't be called.", this.line);
  }
  private *allMethods(cls: Cls): Generator<{ name: string; fixed: boolean }> {
    for (const [name, list] of cls.methods) yield { name, fixed: list[0]?.decl.fixed ?? false };
    for (const base of cls.bases) yield* this.allMethods(base);
  }
  /** The one method a well-known interface asks for. */
  private lambdaMethod(cls: Cls): string | null {
    for (const [type, method] of [
      ["Comparator", "compare"],
      ["Runnable", "run"],
      ["Callable", "call"],
      ["Function", "apply"],
      ["BiFunction", "apply"],
      ["Supplier", "get"],
      ["Consumer", "accept"],
      ["Predicate", "test"],
      ["Comparable", "compareTo"],
    ] as const)
      if (cls.is(type)) return method;
    return null;
  }
  callMethod(self: Obj, name: string, args: Arg[], from: Cls | null = null): Value {
    const cls = from ?? (self.cls as Cls);
    const list = this.candidates(cls, name, args.length);
    if (list.length === 0)
      throw new MiniRuntimeError(`${cls.name} has no method “${name}”.`, this.line);
    return this.invoke(this.choose(list, args), self, args);
  }
  /** Methods an object's class offers under a name: the nearest class first, bodies only. */
  candidates(cls: Cls, name: string, count: number): Method[] {
    const fits = (m: Method) => {
      const p = m.decl.params;
      return p.at(-1)?.rest || (count <= p.length && count >= p.filter((x) => !x.init).length);
    };
    const all = cls.findAll(name);
    const good = all.filter((m) => fits(m) && m.decl.body);
    if (good.length <= 1) return good.length ? good : all.slice(0, 1);
    // One that's overridden further down is hidden by it.
    const seen = new Set<string>();
    return good.filter((m) => {
      const sign = m.decl.params
        .map((p) =>
          m.cls && (m.cls.decl.generic.includes(p.type.name) || p.type.name.length === 1)
            ? "*"
            : p.type.name +
              "*".repeat(p.type.ptr) +
              "[]".repeat(p.type.dims) +
              (this.java ? "" : JSON.stringify(p.type.args)),
        )
        .join();
      if (seen.has(sign)) return false;
      if (
        this.java &&
        [...seen].some(
          (s) =>
            s.split(",").length === sign.split(",").length && s.includes("*") && !s.includes(","),
        )
      )
        return false;
      seen.add(sign);
      return true;
    });
  }

  /* ---------------------------------------------------------------------------- Objects */

  frame(self: Obj | null, label = ""): Frame {
    return { cells: [], self, owned: [], ret: undefined, label, names: () => [], pending: null };
  }
  /** Makes an object: its members, then its constructor. */
  construct(
    cls: Cls,
    args: Arg[],
    more: { outer?: Obj | null; captured?: Ref[] | null } = {},
  ): Obj {
    if (cls.decl.abstract && !cls["anonymous"]) {
      if (this.java || this.isAbstract(cls))
        throw new MiniRuntimeError(
          `${cls.name} is abstract: no object can be made of it.`,
          this.line,
        );
    }
    const made = new Obj(cls);
    made.outer = more.outer ?? null;
    if (more.captured) (made as Obj & { captured?: Ref[] }).captured = more.captured;
    if (this.java) this.blank(cls, made);
    this.build(cls, made, args);
    return made;
  }
  /** Java: every member is there from the start with its zero, before any constructor runs. */
  private blank(cls: Cls, self: Obj) {
    for (const base of cls.bases) this.blank(base, self);
    for (const plan of cls.fields) self.f.set(plan.name, new Cell(plan.zero(), plan.as));
  }
  private isAbstract(cls: Cls): boolean {
    for (const [name, list] of cls.methods)
      if (list.some((m) => m.decl.marks.includes("= 0"))) return Boolean(name);
    return cls.bases.some((b) =>
      [...b.methods].some(
        ([name, list]) => list.some((m) => m.decl.marks.includes("= 0")) && !cls.methods.has(name),
      ),
    );
  }
  build(cls: Cls, self: Obj, args: Arg[]) {
    this.ready(cls);
    if (cls.ctors.length === 0) {
      // No constructor of its own: bases, members, then `Foo{1, 2}` fills them in order.
      for (const base of cls.bases)
        this.build(
          base,
          self,
          base.ctors.length || !cls["anonymous"] ? (cls["anonymous"] ? args : []) : [],
        );
      this.fields(cls, self);
      for (const block of cls.blocks) block(this.frame(self));
      if (cls.kind === "record")
        cls.decl.record.forEach((p, i) => {
          const cell = self.f.get(p.name);
          if (cell) cell.v = cell.as ? cell.as(args[i]?.v) : args[i]?.v;
        });
      else if (!this.java && args.length > 0 && !cls["anonymous"]) {
        const only = args[0];
        if (args.length === 1 && only?.v instanceof Obj && (only.v.cls as Cls).is(cls.name))
          this.copyInto(only.v, self);
        else {
          const names = this.allFields(cls);
          if (args.length > names.length)
            throw new MiniRuntimeError(
              `${cls.name} has no constructor that takes ${String(args.length)} values.`,
              this.line,
            );
          args.forEach((a, i) => {
            const cell = self.f.get(names[i] ?? "");
            if (cell) cell.v = cell.as ? cell.as(a.r ? this.copy(a.v) : a.v) : a.v;
          });
        }
      }
      return;
    }
    const only = args[0];
    const copies =
      !this.java && args.length === 1 && only?.v instanceof Obj && (only.v.cls as Cls).is(cls.name);
    if (
      copies &&
      !cls.ctors.some((m) => m.decl.params.length === 1 && m.decl.params[0]?.type.name === cls.name)
    ) {
      this.allCells(cls, self);
      this.copyInto(only.v as Obj, self);
      return;
    }
    const fits = cls.ctors.filter((m) => {
      const p = m.decl.params;
      return (
        p.at(-1)?.rest ||
        (args.length <= p.length && args.length >= p.filter((x) => !x.init).length)
      );
    });
    if (fits.length === 0)
      throw new MiniRuntimeError(
        `${cls.name} has no constructor that takes ${args.length === 0 ? "no values" : args.length === 1 ? "one value" : `${String(args.length)} values`}.`,
        this.line,
      );
    const m = this.choose(fits, args);
    if (m.decl.marks.includes("delete"))
      throw new MiniRuntimeError(
        `This constructor of ${cls.name} is deleted: it can't be used.`,
        this.line,
      );
    this.invoke(m, self, args);
  }
  allFields(cls: Cls): string[] {
    return [...cls.bases.flatMap((b) => this.allFields(b)), ...cls.fields.map((f) => f.name)];
  }
  private allCells(cls: Cls, self: Obj) {
    for (const base of cls.bases) this.allCells(base, self);
    this.fields(cls, self);
  }
  /** Gives an object the members of one class, with their first values. */
  fields(cls: Cls, self: Obj, given: Map<string, () => Value> | null = null) {
    if (cls.fields.length === 0) return;
    const frame = this.frame(self);
    for (const plan of cls.fields) {
      const old = this.java ? self.f.get(plan.name) : undefined;
      const cell = old ?? new Cell(undefined, plan.as);
      if (!old) self.f.set(plan.name, cell);
      const first = given?.get(plan.name);
      cell.v = first ? first() : plan.init(frame);
    }
  }
  /** Runs a class's static parts, once, when it's first used. */
  ready(cls: Cls) {
    if (cls.staticsReady) return;
    cls.staticsReady = true;
    for (const base of cls.bases) this.ready(base);
    const frame = this.frame(null);
    this.quiet += 1;
    try {
      for (const plan of cls.staticPlans) {
        if (!cls.statics.has(plan.name)) cls.statics.set(plan.name, new Cell(undefined, plan.as));
      }
      for (const plan of cls.staticPlans) (cls.statics.get(plan.name) as Ref).v = plan.init(frame);
      for (const block of cls.staticBlocks) block(frame);
    } finally {
      this.quiet -= 1;
    }
  }

  /** What C++ does at `a = b` and at passing by value; Java shares the object. */
  copy(value: Value): Value {
    if (this.java) return value;
    if (value instanceof Text) return new Text(value.s);
    if (value instanceof Seq) {
      const made = new Seq(
        value.a.map((item) => this.copy(item)),
        value.kind,
      );
      made.as = value.as;
      made.before = value.before;
      made.empty = value.empty;
      made.raw = value.raw;
      return made;
    }
    if (value instanceof Dict) {
      const made = new Dict(value.kind);
      made.compare = value.compare;
      made.as = value.as;
      made.keyAs = value.keyAs;
      made.empty = value.empty;
      made.wide = value.wide;
      if (value.sorted)
        made.list = value.list.map((e) => ({ k: this.copy(e.k), v: this.copy(e.v) }));
      else
        for (const [key, e] of value.keys)
          made.keys.set(key, { k: this.copy(e.k), v: this.copy(e.v) });
      return made;
    }
    if (value instanceof Iter) return new Iter(value.of, value.i, value.back, value.order);
    if (value instanceof WeakPointer) return value;
    if (value instanceof Pointer && value.owners) {
      if (value.owners.unique)
        throw new MiniRuntimeError(
          "A unique_ptr can't be copied: it has one owner. Use std::move to hand it over.",
          this.line,
        );
      value.owners.n += 1;
      return value;
    }
    if (value instanceof Obj) return this.copyObj(value, value.cls as Cls);
    return value;
  }
  copyObj(value: Obj, cls: Cls): Obj {
    if (!(cls instanceof Cls)) {
      const made = new Obj(cls);
      for (const [name, ref] of value.f)
        made.f.set(name, new Cell(this.copy(ref.v), ref.as ?? null));
      return made;
    }
    if (cls.kind === "enum") return value;
    const made = new Obj(cls);
    this.copyPart(value, made, cls);
    return made;
  }
  /** Copies one class's part of an object: by its own copy constructor, or member by member. */
  private copyPart(from: Obj, to: Obj, cls: Cls) {
    const own = cls.ctors.find((m) => {
      const p = m.decl.params[0];
      return (
        m.decl.params.length === 1 && p?.type.name === cls.name && !p.type.move && p.type.ptr === 0
      );
    });
    if (own?.decl.marks.includes("delete"))
      throw new MiniRuntimeError(
        `${cls.name} can't be copied: its copy constructor is deleted.`,
        this.line,
      );
    if (own?.run && !own.decl.marks.includes("default")) {
      this.invoke(own, to, [{ v: from, r: new Cell(from) }]);
      return;
    }
    for (const base of cls.bases) this.copyPart(from, to, base);
    for (const plan of cls.fields)
      to.f.set(plan.name, new Cell(this.copy(from.f.get(plan.name)?.v), plan.as));
  }
  /** Gives a value to a variable of a type: copied when others hold it too, cut to the base when it's more. */
  put(as: Convert, v: Value, stays: boolean): Value {
    if (POINTERS.has(as) || as === WEAK) return as(v);
    if (stays && v instanceof Obj && SLICES.get(as) !== undefined && SLICES.get(as) !== v.cls)
      return as(v);
    return as(stays ? this.copy(v) : v);
  }
  /** A passing object that moves into a container: it's moved, then the old one is destroyed. */
  settle(v: Value): Value {
    if (this.java || !(v instanceof Obj) || !(v.cls instanceof Cls) || v.cls.kind === "enum")
      return v;
    const has = v.cls.ctors.some(
      (m) => m.decl.params.length === 1 && m.decl.params[0]?.type.name === (v.cls as Cls).name,
    );
    if (!has) return v;
    const made = this.steal(new Cell(v));
    this.destroy(v);
    return made;
  }
  /** Copies members over, as the compiler's own copy does. */
  copyInto(from: Obj, to: Obj) {
    for (const [name, ref] of to.f) {
      const source = from.f.get(name);
      if (source) ref.v = this.copy(source.v);
    }
    if (!(from.cls instanceof Cls))
      for (const [name, ref] of from.f)
        if (!to.f.has(name)) to.f.set(name, new Cell(this.copy(ref.v), ref.as ?? null));
  }
  /** std::move: the new one takes what the old one had, and the old one is left empty. */
  steal(ref: Ref): Value {
    const { v } = ref;
    if (v instanceof Pointer && v.owners) {
      ref.v = null;
      return v;
    }
    if (v instanceof Text) {
      const made = new Text(v.s);
      v.s = "";
      return made;
    }
    if (v instanceof Seq) {
      const made = new Seq(v.a, v.kind);
      made.as = v.as;
      made.before = v.before;
      made.empty = v.empty;
      v.a = [];
      return made;
    }
    if (v instanceof Obj && v.cls instanceof Cls) {
      const cls = v.cls;
      const mover = cls.ctors.find(
        (m) =>
          m.decl.params.length === 1 &&
          m.decl.params[0]?.type.move &&
          m.decl.params[0].type.name === cls.name,
      );
      if (mover?.run) {
        const made = new Obj(cls);
        this.invoke(mover, made, [{ v, r: new Cell(v) }]);
        return made;
      }
      return this.copyObj(v, cls);
    }
    return v;
  }

  /** Destroys what a block owned, newest first. */
  release(f: Frame, keep: number) {
    while (f.owned.length > keep) {
      const ref = f.owned.pop() as Ref;
      const { v } = ref;
      if (v !== undefined) this.destroy(v);
    }
  }
  destroy(value: Value, seen: string | null = null) {
    if (value instanceof Seq) for (const item of value.a) this.destroy(item);
    else if (value instanceof Dict)
      for (const e of value.sorted ? value.list : value.keys.values()) this.destroy(e.v);
    else if (value instanceof WeakPointer) return;
    else if (value instanceof Pointer && value.owners) {
      value.owners.n -= 1;
      if (value.owners.n === 0) this.destroy(value.ref.v, value.seen);
    } else if (value instanceof Obj && value.cls instanceof Cls && !value.gone) {
      let cls = value.cls;
      if (seen && seen !== cls.name) {
        const base = this.classes.get(seen);
        // Without a virtual destructor only the base's part is destroyed.
        if (base && !this.virtualDtor(base)) cls = base;
      }
      this.destroyAs(value, cls);
      value.gone = true;
    }
  }
  private virtualDtor(cls: Cls): boolean {
    return Boolean(cls.dtor?.decl.virtual) || cls.bases.some((b) => this.virtualDtor(b));
  }
  private destroyAs(value: Obj, cls: Cls) {
    if (cls.dtor?.run) this.invoke(cls.dtor, value, []);
    for (const plan of [...cls.fields].reverse()) this.destroy(value.f.get(plan.name)?.v);
    for (const base of [...cls.bases].reverse()) this.destroyAs(value, base);
  }

  /** Puts a value where another was: `a = b`. */
  assign(ref: Ref, value: Value, stays: boolean): void {
    const old = ref.v;
    if (!this.java) {
      if (
        old instanceof Obj &&
        old.cls instanceof Cls &&
        old.cls.kind !== "enum" &&
        value instanceof Obj
      ) {
        const own = old.cls.findAll("operator=");
        if (own.length > 0) {
          this.invoke(this.choose(own, [{ v: value, r: stays ? new Cell(value) : null }]), old, [
            { v: value, r: new Cell(value) },
          ]);
          return;
        }
        this.copyInto(value, old);
        return;
      }
      if (old instanceof Pointer && old.owners && this.destroys && old !== value) {
        ref.v = ref.as
          ? ref.as(stays ? this.copy(value) : value)
          : stays
            ? this.copy(value)
            : value;
        this.destroy(old);
        return;
      }
      if (stays) value = this.copy(value);
    }
    ref.v = ref.as ? ref.as(value) : this.like(old, value);
  }
  /** Turns a value into the kind that was there, when the place itself doesn't say. */
  like(old: Value, value: Value): Value {
    if (typeof old === "number")
      return value instanceof Real
        ? Math.trunc(value.v) | 0
        : value instanceof Ch || value instanceof Long || typeof value === "boolean"
          ? num(value) | 0
          : value;
    if (old instanceof Real)
      return value instanceof Real && value.single === old.single
        ? value
        : this.numeric(value)
          ? real(num(value), old.single)
          : value;
    if (old instanceof Long)
      return value instanceof Long && value.unsigned === old.unsigned && value.bits === old.bits
        ? value
        : this.numeric(value)
          ? long(value instanceof Long ? value.v : Math.trunc(num(value)), old.unsigned, old.bits)
          : value;
    if (old instanceof Ch)
      return this.numeric(value) ? ch(num(value) & (this.java ? 0xffff : 0xff)) : value;
    if (typeof old === "boolean") return this.numeric(value) ? num(value) !== 0 : value;
    if (old instanceof Text && typeof value === "string") return new Text(value);
    return value;
  }
  numeric(v: Value): boolean {
    return (
      typeof v === "number" ||
      typeof v === "boolean" ||
      v instanceof Real ||
      v instanceof Long ||
      v instanceof Ch
    );
  }

  /* ------------------------------------------------------------------------------ Types */

  /** What turns a value into a type, as at `double x = 1;`. */
  /** Set by the compiler: `{1, 2}` as the type it goes into. */
  shapeList: ((v: Seq, type: TypeNode, generic: readonly string[]) => Value) | null = null;

  convert(type: TypeNode, generic: readonly string[] = []): Convert {
    const as = this.converter(type, generic);
    if (this.java || type.ptr > 0 || type.dims > 0 || !this.shaped(type, generic)) return as;
    const whole: Convert = (v) =>
      v instanceof Seq && v.raw && this.shapeList ? this.shapeList(v, type, generic) : as(v);
    const cls = SLICES.get(as);
    if (cls) SLICES.set(whole, cls);
    return whole;
  }
  /** Types that can be written as a list in braces. */
  private shaped(type: TypeNode, generic: readonly string[]): boolean {
    if (generic.includes(type.name)) return false;
    if (CONTAINERS[type.name] || LISTED[type.name]) return true;
    const cls = this.classes.get(type.name);
    return Boolean(cls && cls.kind !== "enum");
  }
  private converter(type: TypeNode, generic: readonly string[] = []): Convert {
    if (generic.includes(type.name) && type.dims === 0 && type.ptr === 0)
      return (v) => (typeof v === "string" && !this.java ? new Text(v) : v);
    if (type.dims > 0) return (v) => v;
    if (type.ptr > 0) {
      const seen = this.classes.has(type.name) ? type.name : null;
      const element = this.convert({ ...type, ptr: type.ptr - 1, constant: false }, generic);
      const as: Convert = (v) => {
        if (v instanceof Seq) {
          if (v.kind !== "array") return v;
          v.as ??= element;
          return new Pointer(null, v, 0, seen);
        }
        if (v === 0) return null;
        if (v instanceof Pointer && v.seq && RAW.has(v.seq)) return this.shapeRaw(v.seq, type);
        if (v instanceof Pointer && seen && v.seen !== seen)
          return new Pointer(v.to, v.seq, v.i, seen, v.owners);
        return v;
      };
      POINTERS.add(as);
      return as;
    }
    switch (type.name) {
      case "int":
      case "int32_t":
      case "Integer":
        return (v) => (typeof v === "number" ? v : this.toInt(v));
      case "short":
      case "int16_t":
      case "Short":
        return (v) => (v === null || v === undefined ? v : (num(v) << 16) >> 16);
      case "byte":
      case "int8_t":
      case "Byte":
        return (v) => (v === null || v === undefined ? v : (num(v) << 24) >> 24);
      case "long":
      case "Long":
      case "int64_t":
      case "ptrdiff_t":
        return (v) => (v instanceof Long && !v.unsigned ? v : this.toLong(v, false, 64));
      case "size_t":
      case "uint64_t":
      case "uintptr_t":
        return (v) => this.toLong(v, true, 64);
      case "uint32_t":
        return (v) => this.toLong(v, true, 32);
      case "uint16_t":
        return (v) => this.toLong(v, true, 16);
      case "uint8_t":
        return (v) => this.toLong(v, true, 8);
      case "double":
      case "Double":
        return (v) =>
          v instanceof Real && !v.single
            ? v
            : v === null || v === undefined || !this.numeric(v)
              ? v
              : real(num(v));
      case "float":
      case "Float":
        return (v) => (v === null || v === undefined || !this.numeric(v) ? v : real(num(v), true));
      case "char":
      case "Character":
        return (v) =>
          v instanceof Ch || v === null || v === undefined
            ? v
            : this.numeric(v)
              ? ch(num(v) & (this.java ? 0xffff : 0xff))
              : v;
      case "bool":
      case "boolean":
      case "Boolean":
        return (v) =>
          typeof v === "boolean" || v === undefined || (this.java && v === null)
            ? v
            : this.truthy(v);
      case "string":
      case "string_view":
        return (v) =>
          v instanceof Text
            ? v
            : typeof v === "string"
              ? new Text(v)
              : v instanceof Ch
                ? new Text(String.fromCharCode(v.code))
                : v;
      case "weak_ptr":
        return WEAK;
      case "atomic_int":
        return this.convert({ ...type, name: "int" });
      case "atomic":
        return this.convert(type.args[0] ?? type, generic);
      case "void":
      case "auto":
      case "var":
      case "Object":
        return (v) => v;
      default:
    }
    const cls = this.classes.get(type.name);
    if (cls && !this.java && cls.kind !== "enum") {
      const as: Convert = (v) => {
        if (v instanceof Obj && v.cls instanceof Cls) {
          if (v.cls === cls || !v.cls.is(cls.name)) {
            if (v.cls === cls || type.args.length) return v;
          } else return this.copyObj(v, cls); // The base's part only: slicing.
        }
        if (v === undefined || type.ref) return v;
        // A constructor with one parameter turns a value into an object.
        if (
          cls.ctors.some(
            (m) =>
              m.decl.params.filter((p) => !p.init).length <= 1 &&
              m.decl.params.length > 0 &&
              !m.decl.marks.includes("explicit"),
          ) &&
          (v !== null || !cls.is("Obj"))
        )
          return this.construct(cls, [{ v, r: null }]);
        return v;
      };
      SLICES.set(as, cls);
      return as;
    }
    if (!this.java && CONTAINERS[type.name]) {
      const make = this.maker(type, generic);
      const sample = make();
      if (sample instanceof Seq)
        return (v) => {
          if (v instanceof Seq && v.kind === sample.kind) {
            v.as ??= sample.as;
            v.empty ??= sample.empty;
            v.before ??= sample.before;
          }
          return v;
        };
    }
    return (v) => v;
  }
  /** Memory from malloc gets its type here: `(Node*)malloc(sizeof(Node))`. */
  private shapeRaw(seq: Seq, type: TypeNode): Pointer {
    const inner = { ...type, ptr: type.ptr - 1 };
    const bytes = RAW.get(seq) as number;
    const cls = inner.ptr === 0 ? this.classes.get(inner.name) : undefined;
    const count = Math.max(1, Math.floor(bytes / this.sizeofType(inner)));
    RAW.delete(seq);
    const old = seq.a;
    const zero = old[0] === 0 ? this.maker(inner) : () => undefined;
    seq.a = Array.from({ length: count }, (_, i) =>
      cls ? this.construct(cls, []) : old[i] === 0 || old[i] === undefined ? zero() : old[i],
    );
    seq.as = this.convert(inner);
    if (cls && count === 1) return new Pointer(new Cell(seq.a[0]), null, 0, cls.name);
    return new Pointer(null, seq, 0, cls?.name ?? null);
  }
  private toInt(v: Value): Value {
    if (v === null || v === undefined) return v;
    if (v instanceof Real)
      return Number.isNaN(v.v)
        ? 0
        : v.v >= 2147483647
          ? 2147483647
          : v.v <= -2147483648
            ? -2147483648
            : Math.trunc(v.v);
    if (v instanceof Long)
      return typeof v.v === "bigint"
        ? Number(BigInt.asIntN(32, v.v))
        : v.v | 0 || (Math.abs(v.v) > 2147483647 ? Number(BigInt.asIntN(32, BigInt(v.v))) : 0);
    if (v instanceof Ch) return this.java || v.code < 128 ? v.code : v.code - 256;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (v instanceof Obj && v.cls instanceof Cls) {
      const own = v.cls.findAll("operator int");
      if (own[0]) return this.invoke(own[0], v, []);
      const at = v.f.get("$at");
      if (at) return at.v;
    }
    return v;
  }
  private toLong(v: Value, unsigned: boolean, bits: 8 | 16 | 32 | 64): Value {
    if (v === null || v === undefined) return v;
    if (v instanceof Long) return long(v.v, unsigned, bits);
    if (!this.numeric(v)) return v;
    return long(Math.trunc(num(v)), unsigned, bits);
  }

  /** The first value of a variable of a type: `int` in an array is 0, a vector is empty. */
  maker(type: TypeNode, generic: readonly string[] = []): () => Value {
    if (this.java) {
      if (type.dims > 0) return () => null;
      switch (type.name) {
        case "int":
        case "short":
        case "byte":
          return () => 0;
        case "long":
          return () => long(0);
        case "double":
          return () => real(0);
        case "float":
          return () => real(0, true);
        case "char":
          return () => ch(0);
        case "boolean":
          return () => false;
        default:
          return () => null;
      }
    }
    if (type.ptr > 0) return () => null;
    if (generic.includes(type.name)) return () => 0;
    const inner = type.args[0];
    switch (type.name) {
      case "bool":
        return () => false;
      case "string":
      case "string_view":
        return () => new Text("");
      case "char":
        return () => ch(0);
      case "double":
        return () => real(0);
      case "float":
        return () => real(0, true);
      case "vector":
      case "deque":
      case "list":
      case "forward_list":
      case "stack":
      case "queue":
      case "initializer_list": {
        const as = inner ? this.convert(inner, generic) : null;
        const empty = inner ? this.maker(inner, generic) : null;
        const kind = SEQS[type.name] as SeqKind;
        return () => {
          const made = new Seq([], kind);
          made.as = as;
          made.empty = empty;
          return made;
        };
      }
      case "array": {
        const count = type.args[1]?.dims ?? 0;
        const as = inner ? this.convert(inner, generic) : null;
        const empty = inner ? this.maker(inner, generic) : () => 0;
        return () => {
          const made = new Seq(Array.from({ length: count }, empty), "array");
          made.as = as;
          made.empty = empty;
          return made;
        };
      }
      case "bitset": {
        const count = inner?.dims ?? 8;
        return () =>
          new Seq(
            Array.from({ length: count }, () => false),
            "bitset",
          );
      }
      case "priority_queue": {
        const as = inner ? this.convert(inner, generic) : null;
        const compare = type.args[2];
        const cls = compare ? this.classes.get(compare.name) : undefined;
        return () => {
          const made = new Seq([], "heap");
          made.as = as;
          if (compare?.name === "greater") made.before = (a, b) => this.compare(a, b) < 0;
          else if (cls) {
            const judge = this.construct(cls, []);
            made.before = (a, b) =>
              this.truthy(
                this.callValue(judge, [
                  { v: b, r: null },
                  { v: a, r: null },
                ]),
              );
          } else made.before = (a, b) => this.compare(a, b) > 0;
          return made;
        };
      }
      case "map":
      case "multimap":
      case "unordered_map":
      case "set":
      case "multiset":
      case "unordered_set": {
        const isSet = type.name.endsWith("set");
        const second = type.args[1];
        const keyAs = inner ? this.convert(inner, generic) : null;
        const wide = Boolean(inner && inner.ptr === 0 && this.shaped(inner, generic));
        const as = !isSet && second ? this.convert(second, generic) : null;
        const empty = !isSet && second ? this.maker(second, generic) : null;
        const compare = type.args[isSet ? 1 : 2];
        const cls = compare ? this.classes.get(compare.name) : undefined;
        const kind = type.name as DictKind;
        return () => {
          const made = new Dict(kind);
          made.keyAs = keyAs;
          made.wide = wide;
          made.as = as;
          made.empty = empty;
          if (compare?.name === "greater") made.compare = (a, b) => this.compare(b, a);
          else if (cls) made.compare = this.byLess(this.construct(cls, []));
          return made;
        };
      }
      case "pair":
        return () => {
          const [a, b] = type.args;
          return this.pair(
            a ? this.maker(a, generic)() : 0,
            b ? this.maker(b, generic)() : 0,
            a ? this.convert(a, generic) : null,
            b ? this.convert(b, generic) : null,
          );
        };
      case "tuple":
        return () =>
          new Seq(
            type.args.map((t) => this.maker(t, generic)()),
            "tuple",
          );
      case "atomic":
        return inner ? this.maker(inner, generic) : () => 0;
      case "function":
      case "shared_ptr":
      case "unique_ptr":
      case "weak_ptr":
      case "optional":
        return () => null;
      case "size_t":
      case "uint64_t":
        return () => long(0, true);
      case "int64_t":
      case "ptrdiff_t":
        return () => long(0);
      case "uint32_t":
        return () => long(0, true, 32);
      default:
    }
    const cls = this.classes.get(type.name);
    if (cls) {
      if (cls.kind === "enum") return () => cls.values[0] ?? 0;
      return () => this.construct(cls, []);
    }
    if (/^(int|short|int8_t|int16_t|int32_t|uint8_t|uint16_t|atomic_int|auto)$/.test(type.name))
      return () => 0;
    return () => this.lib.make(type, [], false);
  }
  /** A comparison from a function that says whether one comes before the other. */
  byLess(less: Value): (a: Value, b: Value) => number {
    const call = (a: Value, b: Value) =>
      this.truthy(
        this.callValue(less, [
          { v: a, r: null },
          { v: b, r: null },
        ]),
      );
    return (a, b) => (call(a, b) ? -1 : call(b, a) ? 1 : 0);
  }
  readonly pairClass: ClassInfo = { name: "pair" };
  readonly entryClass: ClassInfo = { name: "Entry" };
  pair(a: Value, b: Value, asA: Convert | null = null, asB: Convert | null = null): Obj {
    const made = new Obj(this.pairClass);
    made.f.set("first", new Cell(asA ? asA(a) : a, asA));
    made.f.set("second", new Cell(asB ? asB(b) : b, asB));
    return made;
  }
  /** A map's entry as a pair whose second part writes through to the map. */
  entry(e: Entry, dict: Dict): Obj {
    const made = new Obj(this.java ? this.entryClass : this.pairClass);
    made.f.set(this.java ? "key" : "first", new Cell(e.k));
    made.f.set(this.java ? "value" : "second", {
      get v() {
        return e.v;
      },
      set v(value: Value) {
        e.v = value;
      },
      as: dict.as,
    });
    return made;
  }

  /* -------------------------------------------------------------------------- Operators */

  truthy(v: Value): boolean {
    if (typeof v === "boolean") return v;
    if (typeof v === "number") return v !== 0;
    if (v === null || v === undefined) return false;
    if (v instanceof Long) return v.v !== 0;
    if (v instanceof Real) return v.v !== 0;
    if (v instanceof Ch) return v.code !== 0;
    if (v instanceof Stream) return !v.failed;
    if (v instanceof Obj && v.cls instanceof Cls && !this.java) {
      const own = v.cls.findAll("operator bool");
      if (own[0]) return this.truthy(this.invoke(own[0], v, []));
    }
    return true;
  }

  binary(op: string, a: Value, b: Value): Value {
    if (typeof a === "number" && typeof b === "number")
      switch (op) {
        case "+":
          return (a + b) | 0;
        case "-":
          return (a - b) | 0;
        case "<":
          return a < b;
        case ">":
          return a > b;
        case "<=":
          return a <= b;
        case ">=":
          return a >= b;
        case "==":
          return a === b;
        case "!=":
          return a !== b;
        case "*":
          return Math.imul(a, b);
        default:
          return arith(op, a, b, this.java);
      }
    if (this.java) return this.javaBinary(op, a, b);
    return this.cppBinary(op, a, b);
  }
  private javaBinary(op: string, a: Value, b: Value): Value {
    if (op === "+" && (typeof a === "string" || typeof b === "string"))
      return this.str(a) + this.str(b);
    if (op === "==" || op === "!=") {
      const same = this.numeric(a) && this.numeric(b) ? order(a, b) === 0 : a === b;
      return op === "==" ? same : !same;
    }
    if (typeof a === "boolean" && typeof b === "boolean" && /^[&|^]$/.test(op))
      return op === "&" ? a && b : op === "|" ? a || b : a !== b;
    if (a === null || b === null || a === undefined || b === undefined)
      throw new MiniRuntimeError(
        "A null value can't be used in a calculation.",
        this.line,
        "NullPointerException",
      );
    return this.compareOrCount(op, a, b);
  }
  private compareOrCount(op: string, a: Value, b: Value): Value {
    switch (op) {
      case "<":
        return order(a, b) < 0;
      case ">":
        return order(a, b) > 0;
      case "<=":
        return order(a, b) <= 0;
      case ">=":
        return order(a, b) >= 0;
      default:
        return arith(op, a, b, this.java);
    }
  }
  private cppBinary(op: string, a: Value, b: Value): Value {
    if (a instanceof Obj || b instanceof Obj) {
      const own = this.overloaded(op, a, b);
      if (own !== NONE) return own as Value;
    }
    if (a instanceof Stream && (op === "<<" || op === ">>"))
      return this.lib.method({ v: a, r: null }, op, [{ v: b, r: null }]);
    const s = textOf(a);
    const t = textOf(b);
    if (op === "+" && (a instanceof Text || b instanceof Text)) {
      const left = s ?? (a instanceof Ch ? String.fromCharCode(a.code) : null);
      const right = t ?? (b instanceof Ch ? String.fromCharCode(b.code) : null);
      if (left === null || right === null)
        throw new MiniRuntimeError(
          "A string can only be joined with a string or a char. Use to_string for a number.",
          this.line,
        );
      return new Text(left + right);
    }
    if (op === "+" && typeof a === "string" && this.numeric(b)) return a.slice(num(b));
    if (op === "==" || op === "!=") {
      const same = this.equal(a, b);
      return op === "==" ? same : !same;
    }
    if (a instanceof Pointer || (a instanceof Seq && a.kind === "array")) {
      const p = a instanceof Pointer ? a : new Pointer(null, a);
      if (b instanceof Pointer || b instanceof Seq) {
        const q = b instanceof Pointer ? b : new Pointer(null, b);
        if (op === "-") return long(p.i - q.i);
        if (op === "<") return p.i < q.i;
        if (op === ">") return p.i > q.i;
        if (op === "<=") return p.i <= q.i;
        if (op === ">=") return p.i >= q.i;
      } else if (op === "+" || op === "-")
        return new Pointer(p.to, p.seq, p.i + (op === "+" ? num(b) : -num(b)), p.seen);
    }
    if (b instanceof Pointer && op === "+") return new Pointer(b.to, b.seq, b.i + num(a), b.seen);
    if (a instanceof Iter) {
      if (b instanceof Iter) {
        const gap = a.i - b.i;
        if (op === "-") return long(gap);
        return this.compareOrCount(op, gap, 0);
      }
      const by = num(b) * (op === "-" ? -1 : 1);
      return new Iter(a.of, a.i + by, a.back, a.order);
    }
    if (/^[<>]=?$/.test(op) && !(this.numeric(a) && this.numeric(b))) {
      const c = this.compare(a, b);
      return op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0;
    }
    if (a === undefined || b === undefined) {
      if (a === undefined) a = 0;
      if (b === undefined) b = 0;
    }
    if (!this.numeric(a) || !this.numeric(b))
      throw new MiniRuntimeError(`“${op}” doesn't work between these two values.`, this.line);
    return this.compareOrCount(op, a, b);
  }
  /** `operator+` and the others, as a member of the left side or a function beside the class. */
  overloaded(op: string, a: Value, b: Value): Value | typeof NONE {
    const name = `operator${op}`;
    const right: Arg = { v: b, r: new Cell(b) };
    if (a instanceof Obj && a.cls instanceof Cls) {
      const own = a.cls.findAll(name).filter((m) => !m.decl.fixed && m.decl.params.length === 1);
      if (own.length > 0) return this.unref(this.invoke(this.choose(own, [right]), a, [right]));
    }
    const args: Arg[] = [{ v: a, r: new Cell(a) }, right];
    const free = [...(this.functions.get(name) ?? [])];
    for (const side of [a, b])
      if (side instanceof Obj && side.cls instanceof Cls)
        free.push(...side.cls.findAll(name).filter((m) => m.decl.fixed));
    const fits = free.filter((m) => m.decl.params.length === 2);
    if (fits.length > 0) return this.unref(this.invoke(this.choose(fits, args), null, args));
    if (op === "!=") {
      const same = this.overloaded("==", a, b);
      if (same !== NONE) return !this.truthy(same as Value);
    }
    if (op === ">" || op === "<=" || op === ">=") {
      const less = op === ">" ? this.overloaded("<", b, a) : NONE;
      if (less !== NONE) return less;
    }
    return NONE;
  }
  /** A function that returns a reference hands back the place; this reads it. */
  unref(value: Value | Ref): Value {
    return value instanceof Cell || value instanceof ElementRef ? value.v : (value as Value);
  }

  equal(a: Value, b: Value): boolean {
    if (a === b) return true;
    if (this.numeric(a) && this.numeric(b)) return order(a, b) === 0;
    const s = textOf(a);
    if (s !== null) return s === textOf(b);
    if (a instanceof Pointer || b instanceof Pointer) {
      const p = a instanceof Pointer ? a : null;
      const q = b instanceof Pointer ? b : null;
      if (!p || !q) {
        const one = (p ?? q) as Pointer;
        const other = p ? b : a;
        return other instanceof Seq && one.seq === other && one.i === 0;
      }
      if (p.seq || q.seq) return p.seq === q.seq && p.i === q.i;
      return p.to === q.to || (p.to?.v instanceof Obj && p.to.v === q.to?.v);
    }
    if (a instanceof Iter && b instanceof Iter) return a.of === b.of && a.i === b.i;
    if (a instanceof Seq && b instanceof Seq)
      return a.a.length === b.a.length && a.a.every((x, i) => this.equal(x, b.a[i]));
    if (a instanceof Dict && b instanceof Dict) {
      const x = this.entries(a);
      const y = this.entries(b);
      if (x.length !== y.length) return false;
      return x.every((e) => {
        const other = this.find(b, e.k);
        return other !== null && this.equal(e.v, other.v);
      });
    }
    if (a instanceof Obj && b instanceof Obj) {
      if (a.cls instanceof Cls) {
        if (this.java) {
          const own = this.candidates(a.cls, "equals", 1);
          if (own[0]?.decl.body) return this.truthy(this.invoke(own[0], a, [{ v: b, r: null }]));
          if (a.cls.kind === "record" && a.cls === b.cls)
            return [...a.f].every(([name, ref]) => this.equal(ref.v, b.f.get(name)?.v));
          return false;
        }
        const own = this.overloaded("==", a, b);
        if (own !== NONE) return this.truthy(own as Value);
        const at = a.f.get("$at");
        if (at) return at.v === b.f.get("$at")?.v;
        return false;
      }
      return [...a.f].every(([name, ref]) => this.equal(ref.v, b.f.get(name)?.v));
    }
    return false;
  }
  /** Negative, 0 or positive: how `<` orders two values. */
  compare(a: Value, b: Value): number {
    if (typeof a === "number" && typeof b === "number") return a - b;
    if ((this.numeric(a) && this.numeric(b)) || textOf(a) !== null) return order(a, b);
    if (a instanceof Seq && b instanceof Seq) {
      for (let i = 0; i < Math.min(a.a.length, b.a.length); i++) {
        const c = this.compare(a.a[i], b.a[i]);
        if (c !== 0) return c;
      }
      return a.a.length - b.a.length;
    }
    if (a instanceof Obj && b instanceof Obj) {
      if (a.cls instanceof Cls) {
        if (a.f.has("$at")) return num(a.f.get("$at")?.v) - num(b.f.get("$at")?.v);
        if (this.java) {
          if (a.cls.hasMethod("compareTo"))
            return num(this.callMethod(a, "compareTo", [{ v: b, r: null }]));
          throw new MiniRuntimeError(
            `${a.cls.name} can't be put in order: it isn't Comparable.`,
            this.line,
            "ClassCastException",
          );
        }
        const less = this.overloaded("<", a, b);
        if (less === NONE)
          throw new MiniRuntimeError(
            `${a.cls.name} has no operator<, so it can't be put in order.`,
            this.line,
          );
        return this.truthy(less as Value)
          ? -1
          : this.truthy(this.overloaded("<", b, a) as Value)
            ? 1
            : 0;
      }
      for (const [name, ref] of a.f) {
        const c = this.compare(ref.v, b.f.get(name)?.v);
        if (c !== 0) return c;
      }
      return 0;
    }
    if (a instanceof Pointer && b instanceof Pointer)
      return (
        a.i - b.i || (a.to?.v instanceof Obj && b.to?.v instanceof Obj ? a.to.v.id - b.to.v.id : 0)
      );
    if (a === null || b === null)
      throw new MiniRuntimeError(
        "A null value can't be compared.",
        this.line,
        "NullPointerException",
      );
    throw new MiniRuntimeError("These two values can't be compared.", this.line);
  }

  /* ------------------------------------------------------------------------ Maps and sets */

  /** A key's own text or number, the same for equal keys. */
  key(v: Value): string | number {
    if (typeof v === "number") return v;
    const s = textOf(v);
    if (s !== null) return `s${s}`;
    if (v instanceof Ch) return this.java ? `c${String(v.code)}` : v.code;
    if (v instanceof Long) return typeof v.v === "number" ? v.v : `l${String(v.v)}`;
    if (v instanceof Real) return `d${String(v.v)}`;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (v === null || v === undefined) return "null";
    if (v instanceof Obj) {
      if (!(v.cls instanceof Cls))
        return `p${[...v.f.values()].map((r) => this.key(r.v)).join("|")}`;
      const { cls } = v;
      if (cls.kind === "record")
        return `r${cls.name}${[...v.f.values()].map((r) => this.key(r.v)).join("|")}`;
      if (this.java && cls.hasMethod("hashCode") && cls.hasMethod("equals"))
        return this.keyByEquals(v);
      if (!this.java && !v.f.has("$at"))
        return `o${[...v.f.values()].map((r) => this.key(r.v)).join("|")}`;
      return `i${String(v.id)}`;
    }
    if (v instanceof Pointer)
      return v.to?.v instanceof Obj
        ? `i${String(v.to.v.id)}`
        : `@${String(v.seq?.id)}:${String(v.i)}`;
    if (v instanceof Seq)
      return this.java && v.kind === "array"
        ? `i${String(v.id)}`
        : `[${v.a.map((x) => this.key(x)).join("|")}]`;
    if (v instanceof Dict)
      return `{${this.entries(v)
        .map((e) => `${this.key(e.k)}=${this.key(e.v)}`)
        .sort()
        .join("|")}}`;
    return "?";
  }
  private readonly known = new Map<number, Obj[]>();
  /** Java objects with their own equals: the first equal one stands for all. */
  private keyByEquals(v: Obj): string {
    const hash = num(this.callMethod(v, "hashCode", []));
    const bucket = this.known.get(hash) ?? [];
    const same = bucket.find((other) => other === v || this.equal(other, v));
    if (!same) {
      bucket.push(v);
      this.known.set(hash, bucket);
    }
    return `i${String((same ?? v).id)}`;
  }
  private order(d: Dict) {
    return d.compare ?? ((a: Value, b: Value) => this.compare(a, b));
  }
  /** Where a key is, or would go, in a sorted map. */
  place(d: Dict, k: Value, after = false): number {
    if (k instanceof Seq && k.raw && d.keyAs) k = d.keyAs(k);
    const compare = this.order(d);
    return lowerBound(d.list, (e) => (after ? compare(e.k, k) <= 0 : compare(e.k, k) < 0));
  }
  find(d: Dict, k: Value): Entry | null {
    if (k instanceof Seq && k.raw && d.keyAs) k = d.keyAs(k);
    if (!d.sorted) return d.keys.get(this.key(k)) ?? null;
    const e = d.list[this.place(d, k)];
    return e && this.order(d)(e.k, k) === 0 ? e : null;
  }
  /** Adds a key when it's missing (always, in a multimap). Tells whether it did. */
  add(d: Dict, k: Value, v: Value, replace = false): { e: Entry; made: boolean } {
    if (d.keyAs) k = d.keyAs(k);
    if (d.as && v !== undefined) v = d.as(v);
    if (!d.sorted) {
      const key = this.key(k);
      const old = d.keys.get(key);
      if (old) {
        if (replace) old.v = v;
        return { e: old, made: false };
      }
      const e = { k, v };
      d.keys.set(key, e);
      return { e, made: true };
    }
    const multi = d.kind.startsWith("multi");
    const at = this.place(d, k, multi);
    const old = d.list[at];
    if (!multi && old && this.order(d)(old.k, k) === 0) {
      if (replace) old.v = v;
      return { e: old, made: false };
    }
    const e = { k, v };
    d.list.splice(at, 0, e);
    return { e, made: true };
  }
  remove(d: Dict, k: Value): Entry[] {
    if (!d.sorted) {
      const key = this.key(k);
      const e = d.keys.get(key);
      d.keys.delete(key);
      return e ? [e] : [];
    }
    const from = this.place(d, k);
    return d.list.splice(from, this.place(d, k, true) - from);
  }
  /** Every entry in the order the language goes through them. */
  entries(d: Dict): Entry[] {
    if (d.sorted) return d.list;
    const all = [...d.keys.values()];
    if (d.kind === "HashMap" || d.kind === "HashSet") {
      // Java's table: by the hash of the key, in a table twice as large whenever it's 3/4 full.
      let size = 16;
      while (all.length > size * 0.75) size *= 2;
      const place = new Map(
        all.map((e) => {
          const h = this.hash(e.k);
          return [e, (h ^ (h >>> 16)) & (size - 1)] as const;
        }),
      );
      return all.sort(
        (a, b) =>
          (place.get(a) as number) - (place.get(b) as number) || (a.rank ?? 0) - (b.rank ?? 0),
      );
    }
    if (d.kind.startsWith("unordered")) return all.reverse();
    return all;
  }
  sizeOf(d: Dict): number {
    return d.sorted ? d.list.length : d.keys.size;
  }
  clear(d: Dict) {
    d.list = [];
    d.keys.clear();
  }
  /** Java's hashCode. */
  hash(v: Value): number {
    if (typeof v === "number") return v;
    if (typeof v === "string") {
      let h = 0;
      for (let i = 0; i < v.length; i++) h = (Math.imul(h, 31) + v.charCodeAt(i)) | 0;
      return h;
    }
    if (v instanceof Ch) return v.code;
    if (typeof v === "boolean") return v ? 1231 : 1237;
    if (v instanceof Long) {
      const x = BigInt.asUintN(64, BigInt(v.v));
      return Number(BigInt.asIntN(32, x ^ (x >> 32n)));
    }
    if (v instanceof Real) {
      const view = new DataView(new ArrayBuffer(8));
      view.setFloat64(0, v.v);
      return view.getInt32(0) ^ view.getInt32(4);
    }
    if (v === null || v === undefined) return 0;
    if (v instanceof Seq)
      return v.a.reduce<number>((h, x) => (Math.imul(h, 31) + this.hash(x)) | 0, 1);
    if (v instanceof Dict)
      return this.entries(v).reduce(
        (h, e) => (h + (v.isSet ? this.hash(e.k) : this.hash(e.k) ^ this.hash(e.v))) | 0,
        0,
      );
    if (v instanceof Obj) {
      if (v.cls instanceof Cls) {
        if (v.cls.hasMethod("hashCode")) return num(this.callMethod(v, "hashCode", []));
        if (v.cls.kind === "record")
          return [...v.f.values()].reduce((h, r) => (Math.imul(h, 31) + this.hash(r.v)) | 0, 0);
      } else return [...v.f.values()].reduce((h, r) => h ^ this.hash(r.v), 0);
      return (Math.imul(v.id, 0x9e3779b1) >>> 4) | 0;
    }
    return 0;
  }

  /** The list of values a loop goes through. */
  each(of: Value): Ref[] {
    if (of instanceof Seq) {
      const refs: Ref[] = of.a.map((_, i) => new ElementRef(of, i));
      return of.kind === "stack" ? refs.reverse() : refs;
    }
    if (of instanceof Dict)
      return this.entries(of).map((e): Ref =>
        of.isSet ? new Cell(e.k) : new Cell(this.entry(e, of)),
      );
    if (of instanceof Text) return [...of.s].map((_, i) => new CharPlace(of, i));
    if (typeof of === "string") return [...of].map((c) => new Cell(ch(c.charCodeAt(0))));
    if (of instanceof Obj && of.cls instanceof Cls) {
      if (this.java) return this.eachJava(of);
      return this.eachCpp(of);
    }
    if (of === null)
      throw new MiniRuntimeError(
        "There is nothing to go through: the value is null.",
        this.line,
        "NullPointerException",
      );
    throw new MiniRuntimeError("A loop can't go through this value.", this.line);
  }
  private eachJava(of: Obj): Ref[] {
    const it = this.callMethod(of, "iterator", []);
    const out: Ref[] = [];
    if (it instanceof Iter) return this.each(it.of);
    while (this.truthy(this.callMethod(it as Obj, "hasNext", []))) {
      out.push(new Cell(this.callMethod(it as Obj, "next", [])));
      if (out.length > 1e6) break;
    }
    return out;
  }
  private eachCpp(of: Obj): Ref[] {
    const begin = this.callMethod(of, "begin", []);
    const end = this.callMethod(of, "end", []);
    const out: Ref[] = [];
    if (begin instanceof Pointer && end instanceof Pointer && begin.seq)
      for (let i = begin.i; i < end.i; i++) out.push(new ElementRef(begin.seq, i));
    else if (begin instanceof Iter && end instanceof Iter && begin.of instanceof Seq)
      for (let i = begin.i; i < end.i; i++) out.push(new ElementRef(begin.of, i));
    else if (begin instanceof Obj) {
      let at: Value = begin;
      while (this.truthy(this.cppBinary("!=", at, end))) {
        out.push(new Cell(this.unref(this.callMethod(at as Obj, "operator*", []))));
        const next = this.callMethod(at as Obj, "operator++", []);
        at = next instanceof Obj ? next : at;
        if (out.length > 1e6) break;
      }
    }
    return out;
  }

  /** A value as Java writes it after a +. Set by the Java library. */
  str: (v: Value) => string = (v) => String(v);

  sizeofType(type: TypeNode): number {
    if (type.ptr > 0) return 8;
    const fixed: Record<string, number> = {
      char: 1,
      bool: 1,
      int8_t: 1,
      uint8_t: 1,
      short: 2,
      int16_t: 2,
      uint16_t: 2,
      int: 4,
      float: 4,
      int32_t: 4,
      uint32_t: 4,
      double: 8,
      int64_t: 8,
      uint64_t: 8,
      size_t: 8,
      string: 32,
      vector: 24,
      unique_ptr: 8,
      shared_ptr: 16,
      map: 48,
      set: 48,
      unordered_map: 56,
    };
    const known = fixed[type.name];
    if (known) return known;
    const cls = this.classes.get(type.name);
    if (!cls) return 8;
    if (cls.kind === "enum") return 4;
    return this.layout(cls).size;
  }
  /** Members in memory with the gaps the compiler leaves, as sizeof shows them. */
  layout(cls: Cls): { size: number; align: number } {
    let at = 0;
    let align = 1;
    const put = (size: number, a: number) => {
      align = Math.max(align, a);
      at = Math.ceil(at / a) * a + size;
    };
    const hasVirtual = (c: Cls): boolean =>
      Boolean(c.dtor?.decl.virtual) ||
      [...c.methods.values()].some((l) => l.some((m) => m.decl.virtual)) ||
      c.bases.some(hasVirtual);
    if (hasVirtual(cls) && !cls.bases.some(hasVirtual)) put(8, 8);
    for (const base of cls.bases) {
      const inner = this.layout(base);
      if (inner.size > 1 || base.fields.length) put(inner.size, inner.align);
    }
    for (const d of cls.decl.fields) {
      if (d.fixed) continue;
      const size = this.sizeofType(d.type);
      const own = this.classes.get(d.type.name);
      const a =
        d.type.ptr > 0 || !own || own.kind === "enum" ? Math.min(size, 8) : this.layout(own).align;
      const count = d.sizes.reduce(
        (n, e) => n * (e && e.k === "lit" ? num(e.value as Value) : 1),
        1,
      );
      put(size * count, Math.max(1, a));
    }
    return { size: Math.max(1, Math.ceil(at / align) * align), align };
  }
  readonly nothing = new ClassRef("");
  readonly source: { expr?: Expr } = {};
}

/** Memory that was asked for in bytes and has no type yet. */
export const RAW = new WeakMap<Seq, number>();
/** Which class a conversion makes, for the ones that do. */
const SLICES = new WeakMap<Convert, Cls>();
/** Conversions to a pointer: an array given to one isn't copied. */
const POINTERS = new WeakSet<Convert>();
const WEAK: Convert = (v) =>
  v instanceof Pointer ? new WeakPointer(v.to, v.seq, v.i, v.seen, v.owners) : v;
export const NONE = Symbol("no operator");
const SEQS: Record<string, SeqKind> = {
  vector: "vector",
  deque: "deque",
  list: "list",
  forward_list: "list",
  stack: "stack",
  queue: "queue",
  initializer_list: "vector",
};
const CONTAINERS: Record<string, true> = {
  vector: true,
  deque: true,
  list: true,
  stack: true,
  queue: true,
  priority_queue: true,
  array: true,
};
const LISTED: Record<string, true> = {
  pair: true,
  tuple: true,
  map: true,
  multimap: true,
  unordered_map: true,
  set: true,
  multiset: true,
  unordered_set: true,
};
/** A character of a string, when a loop takes it by reference. */
class CharPlace implements Ref {
  constructor(
    private readonly text: Text,
    private readonly i: number,
  ) {}
  get v(): Value {
    return ch(this.text.s.charCodeAt(this.i));
  }
  set v(value: Value) {
    const { s } = this.text;
    this.text.s = s.slice(0, this.i) + String.fromCharCode(num(value)) + s.slice(this.i + 1);
  }
}
