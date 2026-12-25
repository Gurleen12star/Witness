import {
  MiniSyntaxError,
  plainType,
  type ClassDecl,
  type Declarator,
  type Expr,
  type FnDecl,
  type Lambda,
  type Program,
  type Stmt,
  type TypeNode,
} from "./ast.js";
import { Cls, type Arg, type Frame, type Machine, type Method } from "./machine.js";
import type { Written } from "./parse.js";
import {
  Cell,
  ch,
  CharRef,
  ClassRef,
  Dict,
  ElementRef,
  Fn,
  Iter,
  Long,
  long,
  MiniRuntimeError,
  num,
  Obj,
  Pointer,
  Real,
  real,
  Seq,
  Stream,
  Text,
  textOf,
  Thrown,
  type Convert,
  type Ref,
  type Value,
} from "./values.js";

type Run = (f: Frame) => Value;
type Place = (f: Frame) => Ref;
/** How a statement ended: it ran through, or it leaves what's around it. */
export const enum End {
  through = 0,
  break = 1,
  continue = 2,
  return = 3,
  yield = 4,
}
type Do = (f: Frame) => End;
/** A compiled expression. `ref` is there when it names a place; `stays` when others may hold its value. */
type Code = { run: Run; ref: Place | null };

type Known = { slot: number; type: TypeNode | null; as: Convert | null };
class Scope {
  readonly names = new Map<string, Known>();
  constructor(readonly parent: Scope | null) {}
  find(name: string): Known | null {
    return this.names.get(name) ?? this.parent?.find(name) ?? null;
  }
}
/** What a function's code can see besides its own variables. */
type Around = {
  slots: { next: number };
  cls: Cls | null;
  /** In a static function there's no `this`. */
  fixed: boolean;
  generic: string[];
  /** For a class inside a function: what it can see of that function. */
  outside: { scope: Scope; around: Around } | null;
};
const VOID = plainType("void");

/** Turns a program's tree into JavaScript functions that run it on a machine. */
export class Compiler {
  private readonly m: Machine;
  private readonly java: boolean;
  private jump: string | null = null;

  constructor(machine: Machine) {
    this.m = machine;
    this.java = machine.java;
    machine.shapeList = (v, type, generic) => this.shapeAs(v, type, generic);
  }

  /* ------------------------------------------------------------------ Classes, functions */

  /** Makes the classes and functions of a program known, then compiles them. */
  load(program: Program, given: boolean) {
    for (const [name, type] of program.aliases) this.m.aliases.set(name, type);
    const made: Cls[] = [];
    for (const decl of program.classes) this.declare(decl, null, given, made);
    for (const cls of made) this.shape(cls);
    for (const fn of program.functions) {
      const method = this.method(fn, null);
      const list = this.m.functions.get(fn.name) ?? [];
      list.push(method);
      this.m.functions.set(fn.name, list);
    }
    const around: Around = {
      slots: { next: 0 },
      cls: null,
      fixed: true,
      generic: [],
      outside: null,
    };
    const globals = new Scope(null);
    const starts: { run: Do; line: number }[] = [];
    for (const s of program.globals) {
      if (s.k === "decl")
        for (const d of s.list) {
          const as = this.m.convert(d.type);
          const cell = new Cell(undefined, d.type.ref ? null : as);
          this.m.globals.set(d.name, cell);
          this.globalTypes.set(d.name, d.type);
        }
    }
    for (const cls of made) this.fill(cls, null);
    for (const list of this.m.functions.values())
      for (const method of list) if (!method.run) this.body(method, null);
    for (const s of program.globals) {
      if (s.k === "decl") {
        for (const d of s.list) {
          const init = this.first(d, globals, around);
          starts.push({
            line: s.line,
            run: (f) => {
              const v = init(f);
              if (d.type.ref) this.m.globals.set(d.name, v as unknown as Ref);
              else (this.m.globals.get(d.name) as Ref).v = v;
              return End.through;
            },
          });
        }
      } else starts.push({ line: s.line, run: this.stmt(s, globals, around) });
    }
    return starts;
  }
  /** While a lambda is read: the variables it uses, which `[=]` copies. */
  private used: Set<number> | null = null;
  private readonly globalTypes = new Map<string, TypeNode>();

  private declare(decl: ClassDecl, outer: Cls | null, given: boolean, made: Cls[]) {
    const cls = new Cls(decl);
    cls.outer = outer;
    cls.given = given;
    this.m.classes.set(decl.name, cls);
    made.push(cls);
    for (const inner of decl.inner) this.declare(inner, cls, given, made);
  }
  /** Links a class to its bases and gives an enum its values. */
  private shape(cls: Cls) {
    const { decl } = cls;
    for (const base of decl.bases) {
      const found = this.m.classes.get(base.name);
      if (found && found !== cls) cls.bases.push(found);
      else cls.otherBases.push(base.name);
    }
    if (decl.dtor && !cls.given) this.m.destroys = true;
    if (decl.kind === "enum" && !this.java)
      for (const value of decl.values) {
        const made = new Obj(cls);
        made.f.set("$name", new Cell(value.name));
        made.f.set("$at", new Cell(value.at));
        cls.values.push(made);
        cls.statics.set(value.name, new Cell(made));
        this.m.enums.set(value.name, made);
      }
  }

  /** Compiles a class's members. `outside` is set for a class written inside a function. */
  private fill(cls: Cls, outside: Around["outside"]) {
    const { decl } = cls;
    const generic = [...decl.generic, ...(cls.outer?.decl.generic ?? [])];
    const own = (fixed: boolean): Around => ({ slots: { next: 0 }, cls, fixed, generic, outside });
    for (const p of decl.record)
      cls.fields.push({
        name: p.name,
        as: this.m.convert(p.type, generic),
        init: this.m.maker(p.type, generic),
        zero: this.m.maker(p.type, generic),
        bare: true,
      });
    // Methods first: a member's first value may call one.
    for (const fn of decl.methods) {
      const method = this.method(fn, cls);
      if (fn.marks.includes("friend")) {
        const list = this.m.functions.get(fn.name) ?? [];
        list.push(method);
        this.m.functions.set(fn.name, list);
      } else {
        const list = cls.methods.get(fn.name) ?? [];
        list.push(method);
        cls.methods.set(fn.name, list);
      }
    }
    for (const fn of decl.ctors) cls.ctors.push(this.method(fn, cls));
    if (decl.dtor) cls.dtor = this.method(decl.dtor, cls);
    // A virtual function stays virtual in every class below.
    for (const [name, list] of cls.methods)
      for (const method of list)
        if (!method.decl.fixed && this.virtualAbove(cls, name)) method.decl.virtual = true;
    for (const d of decl.fields) {
      const around = own(d.fixed);
      const scope = new Scope(null);
      const bare = d.init === null && d.args === null;
      const as = d.type.ref ? null : this.m.convert(d.type, generic);
      const init =
        bare && !d.sizes.length ? this.unset(d.type, generic) : this.first(d, scope, around);
      const zero = this.java ? this.m.maker(d.type, generic) : () => undefined;
      const plan = { name: d.name, as: as ?? ((v: Value) => v), init, bare, zero };
      if (d.fixed) cls.staticPlans.push(plan);
      else cls.fields.push(plan);
    }
    for (const block of decl.blocks) {
      const run = this.stmt(block.body, new Scope(null), own(block.fixed));
      (block.fixed ? cls.staticBlocks : cls.blocks).push((f) => void run(f));
    }
    if (decl.kind === "enum" && this.java) this.enumValues(cls, own(true));
    for (const list of cls.methods.values()) for (const method of list) this.body(method, outside);
    for (const list of this.m.functions.values())
      for (const method of list) if (method.cls === cls && !method.run) this.body(method, outside);
    for (const method of cls.ctors) this.body(method, outside);
    if (cls.dtor) this.body(cls.dtor, outside);
  }
  private virtualAbove(cls: Cls, name: string): boolean {
    return cls.bases.some(
      (b) =>
        b.methods.get(name)?.some((m) => m.decl.virtual) ||
        b.decl.methods.some((m) => m.name === name && m.virtual) ||
        this.virtualAbove(b, name),
    );
  }
  /** What a member holds before anything is put in it. */
  private unset(type: TypeNode, generic: string[]): Run {
    if (this.java) return this.m.maker(type, generic);
    const plain =
      type.ptr > 0 ||
      /^(int|int64_t|double|float|char|bool|int16_t|uint\d+_t|size_t|uint32_t)$/.test(type.name);
    return plain ? () => undefined : this.m.maker(type, generic);
  }
  private enumValues(cls: Cls, around: Around) {
    const scope = new Scope(null);
    const plans = cls.decl.values.map((value) => {
      let made = cls;
      if (value.body) {
        made = new Cls({ ...value.body, name: cls.name, kind: "enum" });
        made.bases.push(cls);
        made["anonymous"] = true;
        this.fill(made, null);
      }
      return { value, made, args: value.args.map((a) => this.expr(a, scope, around)) };
    });
    cls.staticBlocks.push((f) => {
      plans.forEach(({ value, made, args }, i) => {
        const obj = new Obj(made);
        obj.f.set("$name", new Cell(value.name));
        obj.f.set("$at", new Cell(i));
        this.m.build(
          cls,
          obj,
          args.map((a) => ({ v: a.run(f), r: null })),
        );
        if (made !== cls) this.m.fields(made, obj);
        cls.values.push(obj);
        cls.statics.set(value.name, new Cell(obj));
      });
    });
    for (const value of cls.decl.values) cls.statics.set(value.name, new Cell(null));
  }

  private method(decl: FnDecl, cls: Cls | null): Method {
    const generic = [...decl.generic, ...(cls?.decl.generic ?? [])];
    const returns = this.m.convert(decl.returns, generic);
    const asIs =
      decl.returns.name === "void" ||
      decl.returns.name === "auto" ||
      (cls !== null && decl.name === cls.name);
    return {
      decl,
      name: decl.name,
      cls,
      run: null,
      slots: decl.params.length,
      params: decl.params.map((p) => ({
        name: p.name,
        as: this.m.convert(p.type, generic),
        ref: p.type.ref || p.type.move,
        init: null,
      })),
      returns: asIs ? (v) => v : returns,
      returnsRef: decl.returns.ref,
      names: () => [],
    };
  }
  private body(method: Method, outside: Around["outside"]) {
    const { decl, cls } = method;
    const generic = [
      ...decl.generic,
      ...(cls?.decl.generic ?? []),
      ...(cls?.outer?.decl.generic ?? []),
    ];
    const around: Around = {
      slots: { next: 0 },
      cls,
      fixed: decl.fixed || cls === null,
      generic,
      outside,
    };
    const scope = new Scope(null);
    decl.params.forEach((p, i) => {
      const param = method.params[i];
      if (p.init && param) {
        const init = this.expr(p.init, new Scope(null), around);
        param.init = init.run;
      }
      this.name(scope, around, p.name || `#${String(i)}`, p.type, param?.as ?? null);
    });
    if (!decl.body) {
      if (decl.marks.includes("default")) method.run = () => undefined;
      if (method.run === null) return;
    }
    const names = this.visible(scope, around);
    method.names = names;
    const start =
      cls && decl.name === cls.name && cls.ctors.includes(method)
        ? this.ctorStart(method, cls, scope, around)
        : null;
    const { body } = decl;
    const run = body ? this.within(decl, () => this.stmts(body, scope, around)) : () => End.through;
    method.slots = around.slots.next;
    method.run = start
      ? (f) => {
          start(f);
          run(f);
        }
      : run;
    if (cls?.kind === "record" && decl.marks.includes("compact")) {
      const before = method.run;
      method.run = (f) => {
        before(f);
        decl.params.forEach((p, i) => {
          const cell = f.self?.f.get(p.name);
          if (cell) cell.v = f.cells[i]?.v;
        });
      };
    }
  }
  /** What a constructor does before its body: bases, members, `: a(1)`, `super(…)`, `this(…)`. */
  private ctorStart(method: Method, cls: Cls, scope: Scope, around: Around): (f: Frame) => void {
    const { m } = this;
    const { decl } = method;
    if (this.java) {
      const first = decl.body?.k === "block" ? decl.body.body[0] : null;
      const call = first?.k === "expr" && first.e.k === "call" ? first.e : null;
      const which = call?.fn.k;
      if (call && (which === "this" || which === "super") && decl.body?.k === "block") {
        const args = this.args(call.args, scope, around);
        decl.body = { ...decl.body, body: decl.body.body.slice(1) };
        if (which === "this")
          return (f) => {
            m.build(cls, f.self as Obj, args(f));
          };
        return (f) => {
          const given = args(f);
          for (const base of cls.bases)
            if (base.kind !== "interface") m.build(base, f.self as Obj, given);
          m.fields(cls, f.self as Obj);
          for (const block of cls.blocks) block(m.frame(f.self));
        };
      }
      return (f) => {
        for (const base of cls.bases)
          if (base.kind !== "interface") m.build(base, f.self as Obj, []);
        m.fields(cls, f.self as Obj);
        for (const block of cls.blocks) block(m.frame(f.self));
      };
    }
    const own = decl.inits.find((i) => i.name === cls.name);
    if (own) {
      const args = this.args(own.args, scope, around);
      return (f) => m.build(cls, f.self as Obj, args(f));
    }
    const bases = cls.bases.map((base) => {
      const init = decl.inits.find((i) => i.name === base.name);
      return { base, args: init ? this.args(init.args, scope, around) : null };
    });
    const members = decl.inits
      .filter((i) => cls.decl.fields.some((d) => d.name === i.name))
      .map((i) => {
        const d = cls.decl.fields.find((x) => x.name === i.name) as Declarator;
        const init = this.first(
          { ...d, init: null, args: i.args, braces: i.braces },
          scope,
          around,
        );
        return { name: i.name, init };
      });
    for (const i of decl.inits)
      if (
        !cls.bases.some((b) => b.name === i.name) &&
        !cls.decl.fields.some((d) => d.name === i.name) &&
        !cls.otherBases.includes(i.name) &&
        !cls.decl.generic.length
      )
        throw new MiniSyntaxError(`${cls.name} has no member “${i.name}”.`, decl.line);
    return (f) => {
      for (const { base, args } of bases) m.build(base, f.self as Obj, args ? args(f) : []);
      const given = new Map(members.map((x) => [x.name, () => x.init(f)]));
      m.fields(cls, f.self as Obj, given);
    };
  }

  /* ---------------------------------------------------------------------------- Scopes */

  private name(
    scope: Scope,
    around: Around,
    name: string,
    type: TypeNode | null,
    as: Convert | null,
  ): number {
    const slot = around.slots.next++;
    scope.names.set(name, { slot, type, as });
    return slot;
  }
  /** The variables a line can see, for the simulation. */
  private visible(scope: Scope, around: Around): (f: Frame) => [string, Ref][] {
    const limit = around.slots.next;
    let list: [string, number][] | null = null;
    return (f) => {
      if (!list) {
        const all = new Map<string, number>();
        const chain: Scope[] = [];
        for (let s: Scope | null = scope; s; s = s.parent) chain.unshift(s);
        for (const s of chain)
          for (const [name, known] of s.names)
            if (known.slot < limit && !name.startsWith("#")) all.set(name, known.slot);
        list = [...all];
      }
      const out: [string, Ref][] = [];
      for (const [name, slot] of list) {
        const ref = f.cells[slot];
        if (ref) out.push([name, ref]);
      }
      return out;
    };
  }

  /* ------------------------------------------------------------------------ Statements */

  /** A function's own block: its variables are its parameters' neighbours. */
  private stmts(s: Stmt, scope: Scope, around: Around): Do {
    return s.k === "block" ? this.list(s.body, scope, around) : this.stmt(s, scope, around);
  }
  private list(body: Stmt[], scope: Scope, around: Around): Do {
    const all = body.map((s) => this.stmt(s, scope, around));
    if (all.length === 1) return all[0] as Do;
    return (f) => {
      for (let i = 0; i < all.length; i++) {
        const end = (all[i] as Do)(f);
        if (end !== End.through) return end;
      }
      return End.through;
    };
  }

  /** Runs a line and, when the simulation is on, writes down what it did. */
  private step(line: number, names: (f: Frame) => [string, Ref][], run: Do): Do {
    const { m } = this;
    const told: Do = (f) => {
      const pending = { line, told: false };
      const before = f.pending;
      f.pending = pending;
      const old = f.names;
      f.names = names;
      try {
        const end = run(f);
        m.line = line;
        m.record(f, line, end === End.return ? this.returned(f) : "");
        return end;
      } finally {
        f.pending = before;
        f.names = old;
      }
    };
    return (f) => {
      m.tick(line);
      return m.recording && m.quiet === 0 ? told(f) : run(f);
    };
  }
  private returned(f: Frame): string {
    const name = f.label.split("(")[0] ?? "";
    if (f.ret === undefined) return name ? `${name} ends here.` : "";
    const value = f.ret instanceof Cell || f.ret instanceof ElementRef ? f.ret.v : f.ret;
    return name === "main"
      ? "main returns 0: the program ends."
      : `${name || "It"} returns ${this.m.brief(value)}.`;
  }
  /** A test with its result written down: the head of an if or a loop. */
  private test(e: Expr, scope: Scope, around: Around): (f: Frame) => boolean {
    const { m } = this;
    const code = this.expr(e, scope, around);
    const names = this.visible(scope, around);
    return (f) => {
      m.tick(e.line);
      if (!m.recording || m.quiet > 0) return m.truthy(code.run(f));
      const before = f.pending;
      const old = f.names;
      f.pending = { line: e.line, told: false };
      f.names = names;
      try {
        const yes = m.truthy(code.run(f));
        m.line = e.line;
        m.record(f, e.line, "", yes);
        return yes;
      } finally {
        f.pending = before;
        f.names = old;
      }
    };
  }

  private stmt(s: Stmt, scope: Scope, around: Around, label: string | null = null): Do {
    const { m } = this;
    const { line } = s;
    switch (s.k) {
      case "empty":
        return () => End.through;
      case "block": {
        const inner = s.plain ? scope : new Scope(scope);
        const run = this.list(s.body, inner, around);
        if (!m.destroys || s.plain) {
          if (this.java || s.plain) return run;
        }
        return (f) => {
          if (!m.destroys) return run(f);
          const keep = f.owned.length;
          const end = run(f);
          m.release(f, keep);
          return end;
        };
      }
      case "class": {
        const made: Cls[] = [];
        this.declare(s.c, around.cls, false, made);
        for (const cls of made) this.shape(cls);
        for (const cls of made) {
          cls["local"] = true;
          this.fill(cls, { scope, around });
        }
        return () => End.through;
      }
      case "decl":
        return this.declaration(s, scope, around);
      case "unpack": {
        const init = this.expr(s.init, scope, around);
        const slots = s.names.map((name) => this.name(scope, around, name, null, null));
        return this.step(line, this.visible(scope, around), (f) => {
          this.unpack(
            s.ref && init.ref ? init.ref(f).v : init.ref ? m.copy(init.run(f)) : init.run(f),
            slots,
            f,
            s.ref,
          );
          return End.through;
        });
      }
      case "expr": {
        const code = this.expr(s.e, scope, around);
        const temporary = s.e.k === "make" || s.e.k === "call";
        return this.step(line, this.visible(scope, around), (f) => {
          const v = code.run(f);
          if (m.destroys && temporary && !code.ref && v instanceof Obj) m.destroy(v);
          return End.through;
        });
      }
      case "return": {
        if (!s.e) return this.step(line, this.visible(scope, around), () => End.return);
        const fnRef = this.refReturns;
        const code =
          s.e.k === "list"
            ? { run: this.listFor(s.e, this.returnType, scope, around), ref: null }
            : this.expr(s.e, scope, around);
        const local = s.e.k === "name" ? (scope.find(s.e.name)?.slot ?? null) : null;
        return this.step(line, this.visible(scope, around), (f) => {
          if (fnRef && code.ref) {
            f.ret = code.ref(f) as unknown as Value;
            return End.return;
          }
          const v = code.run(f);
          if (local !== null) {
            // The variable itself goes out: nothing is copied and nothing destroyed.
            f.ret = v;
            const cell = f.cells[local];
            const at = cell ? f.owned.indexOf(cell) : -1;
            if (at >= 0) f.owned.splice(at, 1);
          } else f.ret = code.ref ? m.copy(v) : v;
          return End.return;
        });
      }
      case "yield": {
        const code = this.expr(s.e, scope, around);
        return this.step(line, this.visible(scope, around), (f) => {
          f.ret = code.run(f);
          return End.yield;
        });
      }
      case "if": {
        const inner = s.init ? new Scope(scope) : scope;
        const init = s.init ? this.stmt(s.init, inner, around) : null;
        const test = this.test(s.test, inner, around);
        const a = this.stmt(s.a, new Scope(inner), around);
        const b = s.b ? this.stmt(s.b, new Scope(inner), around) : null;
        return (f) => {
          if (init) init(f);
          return test(f) ? a(f) : b ? b(f) : End.through;
        };
      }
      case "while": {
        const test = this.test(s.test, scope, around);
        const body = this.stmt(s.body, new Scope(scope), around);
        return (f) => {
          while (test(f)) {
            const end = this.loopEnd(body(f), label);
            if (end === End.break) break;
            if (end !== End.through) return this.leave(end);
          }
          return End.through;
        };
      }
      case "do": {
        const body = this.stmt(s.body, new Scope(scope), around);
        const test = this.test({ ...s.test, line: s.end }, scope, around);
        return (f) => {
          do {
            const end = this.loopEnd(body(f), label);
            if (end === End.break) break;
            if (end !== End.through) return this.leave(end);
          } while (test(f));
          return End.through;
        };
      }
      case "for":
        return this.forLoop(s, scope, around, label);
      case "each":
        return this.eachLoop(s, scope, around, label);
      case "switch":
        return this.switchStmt(s, scope, around);
      case "break":
      case "continue": {
        const end = s.k === "break" ? End.break : End.continue;
        return this.step(line, this.visible(scope, around), () => {
          this.jump = s.label;
          return end;
        });
      }
      case "label":
        return this.stmt(s.s, scope, around, s.name);
      case "try":
        return this.tryStmt(s, scope, around);
      default:
        throw new MiniSyntaxError("This statement isn't known.", line);
    }
  }
  /** What a loop does with how its body ended: go on, stop, or pass it out. */
  private loopEnd(end: End, label: string | null): End {
    if (end === End.through) return end;
    if (end === End.break || end === End.continue) {
      if (this.jump === null || this.jump === label) {
        this.jump = null;
        return end === End.break ? End.break : End.through;
      }
      this.passed = end;
      return End.yield;
    }
    this.passed = end;
    return End.yield;
  }
  private passed: End = End.through;
  private leave(end: End): End {
    return end === End.yield ? this.passed : end;
  }

  private unpack(v: Value, slots: number[], f: Frame, share: boolean) {
    let refs: Ref[];
    if (v instanceof Obj) refs = [...v.f.values()];
    else if (v instanceof Seq) refs = v.a.map((_, i) => new ElementRef(v, i));
    else throw new MiniRuntimeError("This value can't be taken apart into names.", this.m.line);
    slots.forEach((slot, i) => {
      const ref = refs[i] ?? new Cell(undefined);
      f.cells[slot] = share ? ref : new Cell(ref.v);
    });
  }

  private declaration(s: Extract<Stmt, { k: "decl" }>, scope: Scope, around: Around): Do {
    const { m } = this;
    const parts = s.list.map((d) => {
      // Java and C++ know the name only after its first value, but a lambda may call itself.
      const init =
        d.type.name === "function" || d.type.name === "auto" ? null : this.first(d, scope, around);
      const as = d.type.ref || d.sizes.length > 0 ? null : this.typeOf(d, scope, around);
      const slot = this.name(scope, around, d.name, d.type, as);
      return {
        slot,
        as,
        ref: d.type.ref || d.type.move,
        init: init ?? this.first(d, scope, around),
        name: d.name,
      };
    });
    if (s.fixed) {
      // A static variable of a function: made once.
      const kept = parts.map((): Ref | null => null);
      return this.step(s.line, this.visible(scope, around), (f) => {
        parts.forEach((p, i) => {
          kept[i] ??= new Cell(p.init(f), p.as);
          f.cells[p.slot] = kept[i] as Ref;
        });
        return End.through;
      });
    }
    return this.step(s.line, this.visible(scope, around), (f) => {
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i] as (typeof parts)[number];
        const v = p.init(f);
        if (p.ref) f.cells[p.slot] = v as unknown as Ref;
        else {
          const cell = new Cell(v, p.as);
          f.cells[p.slot] = cell;
          if (m.destroys) f.owned.push(cell);
        }
      }
      return End.through;
    });
  }
  private typeOf(d: Declarator, scope: Scope, around: Around): Convert | null {
    void scope;
    if (d.type.name === "auto" || d.type.name === "var") return null;
    return this.m.convert(d.type, around.generic);
  }

  /** The first value of a declared variable. For a reference it's the place itself. */
  private first(d: Declarator, scope: Scope, around: Around): Run {
    const { m } = this;
    const { type } = d;
    const generic = around.generic;
    if (type.ref || type.move) {
      const given = d.init ?? d.args?.[0];
      if (!given) return () => undefined;
      const code = this.expr(given, scope, around);
      if (code.ref) return code.ref as unknown as Run;
      const as = type.name === "auto" ? null : m.convert(type, generic);
      return (f) => {
        const v = code.run(f);
        return new Cell(as ? as(v) : v, as) as unknown as Value;
      };
    }
    if (d.sizes.length > 0) return this.cArray(d, scope, around);
    if (type.name === "auto" || type.name === "var") {
      const given = d.init ?? d.args?.[0];
      if (!given)
        throw new MiniSyntaxError(
          `“${d.name}” needs a first value: ${type.name} takes its type from it.`,
          0,
        );
      const code = this.expr(given, scope, around);
      return (f) => (code.ref ? m.copy(code.run(f)) : code.run(f));
    }
    const as = m.convert(type, generic);
    if (d.args) {
      const cls = type.ptr === 0 ? m.classes.get(type.name) : undefined;
      if (cls && cls.kind !== "enum") {
        const args = this.args(d.args, scope, around);
        return (f) => this.construct(cls, args(f), f);
      }
      if (this.plain(type, generic)) {
        const only = d.args[0];
        if (!only) return m.maker(type, generic);
        const code = this.expr(only, scope, around);
        return (f) => as(code.ref ? m.copy(code.run(f)) : code.run(f));
      }
      return this.make(type, d.args, d.braces, scope, around);
    }
    if (d.init) {
      if (d.init.k === "list") return this.listFor(d.init, type, scope, around);
      const code = this.expr(d.init, scope, around);
      return (f) => m.put(as, code.run(f), code.ref !== null);
    }
    if (this.java) return () => undefined;
    if (/_ptr$/.test(type.name)) m.destroys = true;
    const maker = m.maker(type, generic);
    const plain = this.plain(type, generic);
    return plain ? () => undefined : maker;
  }
  private plain(type: TypeNode, generic: readonly string[]): boolean {
    return (
      type.ptr > 0 ||
      generic.includes(type.name) ||
      /^(int|int8_t|int64_t|double|float|char|bool|int16_t|int32_t|uint\d+_t|size_t|ptrdiff_t|atomic_int|atomic)$/.test(
        type.name,
      ) ||
      this.m.classes.get(type.name)?.kind === "enum" ||
      type.name === "function"
    );
  }

  private cArray(d: Declarator, scope: Scope, around: Around): Run {
    const { m } = this;
    const sizes = d.sizes.map((e) => (e ? this.expr(e, scope, around).run : null));
    const element: TypeNode = { ...d.type };
    const as = m.convert(element, around.generic);
    const cls = element.ptr === 0 ? m.classes.get(element.name) : undefined;
    const zero = m.maker(element, around.generic);
    const made = d.init ?? (d.args?.length ? d.args[0] : null);
    const build = (
      level: number,
      counts: (number | null)[],
      items: Value | undefined,
      given: boolean,
    ): Seq => {
      const last = level === counts.length - 1;
      const text = last && textOf(items) !== null ? (textOf(items) as string) : null;
      const list =
        text !== null
          ? [...text, "\0"].map((c) => ch(c.charCodeAt(0)))
          : items instanceof Seq
            ? items.a
            : [];
      const count = counts[level] ?? list.length;
      const out = new Seq([], "array");
      for (let i = 0; i < count; i++) {
        const item = list[i];
        if (!last) out.a.push(build(level + 1, counts, item, given));
        else if (item !== undefined)
          out.a.push(
            cls && item instanceof Seq
              ? m.construct(
                  cls,
                  item.a.map((v) => ({ v, r: null })),
                )
              : as(item),
          );
        else out.a.push(given || cls || !this.plain(element, []) ? zero() : undefined);
      }
      if (last) {
        out.as = as;
        out.empty = zero;
      }
      return out;
    };
    const init = made
      ? made.k === "list"
        ? this.rawList(made, scope, around)
        : this.expr(made, scope, around).run
      : null;
    return (f) => {
      const counts = sizes.map((s) => (s ? num(s(f)) : null));
      return build(0, counts, init ? init(f) : undefined, init !== null);
    };
  }
  /** `{1, {2, 3}}` as lists in lists, before anything is known of its type. */
  private rawList(e: Expr, scope: Scope, around: Around): Run {
    if (e.k !== "list") {
      const code = this.expr(e, scope, around);
      return (f) => (code.ref ? this.m.copy(code.run(f)) : code.run(f));
    }
    const items = e.items.map((item) => this.rawList(item, scope, around));
    return (f) => {
      const made = new Seq(
        items.map((item) => item(f)),
        "vector",
      );
      made.raw = true;
      return made;
    };
  }
  /** `{…}` where a type is known: a vector, a map, a pair, an object, a Java array. */
  private listFor(
    e: Extract<Expr, { k: "list" }>,
    type: TypeNode,
    scope: Scope,
    around: Around,
  ): Run {
    const raw = this.rawList(e, scope, around);
    const generic = around.generic;
    return (f) => this.shapeAs(raw(f), type, generic);
  }
  shapeAs(v: Value, type: TypeNode, generic: readonly string[]): Value {
    const { m } = this;
    if (!(v instanceof Seq) || v.kind !== "vector") return m.convert(type, generic)(v);
    const [a, b] = type.args;
    if (type.dims > 0) {
      const inner = { ...type, dims: type.dims - 1 };
      const out = new Seq(
        v.a.map((x) =>
          inner.dims > 0 ? this.shapeAs(x, inner, generic) : m.convert(inner, generic)(x),
        ),
        "array",
      );
      if (inner.dims === 0) out.as = m.convert(inner, generic);
      return out;
    }
    const cls = m.classes.get(type.name);
    if (cls && type.ptr === 0 && cls.kind !== "enum")
      return m.construct(
        cls,
        v.a.map((x, i) => ({ v: this.fieldShape(cls, i, x, generic), r: null })),
      );
    if (type.name === "pair") {
      const made = m.maker(type, generic)() as Obj;
      const [first, second] = [...made.f.values()] as [Ref, Ref];
      if (v.a.length > 0) {
        first.v = a ? this.shapeAs(v.a[0], a, generic) : v.a[0];
        second.v = b ? this.shapeAs(v.a[1], b, generic) : v.a[1];
      }
      return made;
    }
    if (type.name === "tuple")
      return new Seq(
        v.a.map((x, i) => (type.args[i] ? this.shapeAs(x, type.args[i], generic) : x)),
        "tuple",
      );
    const made = m.maker(type, generic)();
    if (made instanceof Seq) {
      const items = v.a.map((x) => (a ? this.shapeAs(x, a, generic) : x));
      if (type.name === "array") items.forEach((x, i) => (made.a[i] = x));
      else if (made.kind === "heap")
        for (const x of items) m.lib.method({ v: made, r: null }, "push", [{ v: x, r: null }]);
      else made.a = items;
      return made;
    }
    if (made instanceof Dict) {
      for (const x of v.a) {
        if (made.isSet) m.add(made, a ? this.shapeAs(x, a, generic) : x, true);
        else {
          const [k, value] =
            x instanceof Seq ? x.a : x instanceof Obj ? [...x.f.values()].map((r) => r.v) : [];
          m.add(
            made,
            a ? this.shapeAs(k, a, generic) : k,
            b ? this.shapeAs(value, b, generic) : value,
          );
        }
      }
      return made;
    }
    if (v.a.length === 0) return m.maker(type, generic)();
    if (v.a.length === 1) return m.convert(type, generic)(v.a[0]);
    return v;
  }
  private fieldShape(cls: Cls, i: number, x: Value, generic: readonly string[]): Value {
    if (!(x instanceof Seq) || x.kind !== "vector") return x;
    const type =
      cls.ctors.length > 0
        ? cls.ctors.find((c) => c.decl.params.length > i)?.decl.params[i]?.type
        : cls.decl.fields[i]?.type;
    return type ? this.shapeAs(x, type, generic) : x;
  }

  private forLoop(
    s: Extract<Stmt, { k: "for" }>,
    scope: Scope,
    around: Around,
    label: string | null,
  ): Do {
    const { m } = this;
    const inner = new Scope(scope);
    // The first part belongs to the loop's own line: it's told together with the first test.
    const init = s.init ? this.quietly(s.init, inner, around) : null;
    const test = s.test ? this.test({ ...s.test, line: s.line }, inner, around) : null;
    const steps = s.step.map((e) => this.expr(e, inner, around).run);
    const body = this.stmt(s.body, new Scope(inner), around);
    const fresh =
      this.java && s.init?.k === "decl"
        ? s.init.list.map((d) => inner.names.get(d.name)?.slot ?? -1)
        : [];
    return (f) => {
      const keep = f.owned.length;
      m.line = s.line;
      if (init) init(f);
      while (!test || test(f)) {
        const end = this.loopEnd(body(f), label);
        if (end === End.break) break;
        if (end !== End.through) return this.leave(end);
        if (!test) m.tick(s.line);
        for (const slot of fresh) {
          const cell = f.cells[slot];
          if (cell) f.cells[slot] = new Cell(cell.v, cell.as ?? null);
        }
        for (let i = 0; i < steps.length; i++) (steps[i] as Run)(f);
      }
      if (m.destroys) m.release(f, keep);
      return End.through;
    };
  }
  /** A statement that isn't told as a step of its own. */
  private quietly(s: Stmt, scope: Scope, around: Around): Do {
    const run = this.stmt(s, scope, around);
    const { m } = this;
    return (f) => {
      const was = m.recording;
      m.recording = false;
      try {
        return run(f);
      } finally {
        m.recording = was;
      }
    };
  }

  private eachLoop(
    s: Extract<Stmt, { k: "each" }>,
    scope: Scope,
    around: Around,
    label: string | null,
  ): Do {
    const { m } = this;
    const of =
      s.of.k === "list"
        ? { run: this.rawList(s.of, scope, around), ref: null }
        : this.expr(s.of, scope, around);
    const inner = new Scope(scope);
    const as =
      s.names.length === 1 && s.type.name !== "auto" && s.type.name !== "var" && !s.type.ref
        ? m.convert(s.type, around.generic)
        : null;
    const slots = s.names.map((name) =>
      this.name(inner, around, name, s.names.length === 1 ? s.type : null, as),
    );
    const names = this.visible(inner, around);
    const body = this.stmt(s.body, new Scope(inner), around);
    const share = s.type.ref || s.type.move;
    const only = slots[0] as number;
    return (f) => {
      const list = m.each(of.run(f));
      const show = (note: string, more: boolean) => {
        m.tick(s.line);
        if (!m.recording || m.quiet > 0) return;
        const old = f.names;
        f.names = names;
        m.record(f, s.line, note, more);
        f.names = old;
      };
      for (const ref of list) {
        if (slots.length > 1) this.unpack(ref.v, slots, f, share);
        else if (share) f.cells[only] = ref;
        else {
          const v = this.java ? ref.v : m.copy(ref.v);
          f.cells[only] = new Cell(as ? as(v) : v, as);
        }
        show("", true);
        const end = this.loopEnd(body(f), label);
        if (end === End.break) return End.through;
        if (end !== End.through) return this.leave(end);
      }
      show("Nothing is left, so the loop ends.", false);
      return End.through;
    };
  }

  private switchStmt(s: Extract<Stmt, { k: "switch" }>, scope: Scope, around: Around): Do {
    const { m } = this;
    const value = this.expr(s.e, scope, around);
    const inner = new Scope(scope);
    const names = this.visible(scope, around);
    const cases = s.cases.map((c) => ({
      tests: c.tests.map((t) => (t ? this.caseValue(t, inner, around) : null)),
      body: this.list(c.body, inner, around),
      arrow: c.arrow,
      line: c.tests.find((t) => t)?.line ?? s.line,
    }));
    const head = this.step(s.line, names, (f) => {
      f.cells[slot] = new Cell(value.run(f));
      return End.through;
    });
    const slot = around.slots.next++;
    return (f) => {
      head(f);
      const v = f.cells[slot]?.v;
      if (this.java && v === null)
        throw new MiniRuntimeError("switch got null.", s.line, "NullPointerException");
      let at = cases.findIndex((c) => c.tests.some((t) => t && this.matches(t(f, v), v)));
      if (at < 0) at = cases.findIndex((c) => c.tests.includes(null));
      if (at < 0) return End.through;
      const keep = f.owned.length;
      for (let i = at; i < cases.length; i++) {
        const c = cases[i] as (typeof cases)[number];
        const end = c.body(f);
        if (end === End.break && this.jump === null) break;
        if (c.arrow && end === End.yield) return end;
        if (end !== End.through) return end;
        if (c.arrow) break;
      }
      if (m.destroys) m.release(f, keep);
      return End.through;
    };
  }
  /** In Java a case may be an enum's bare name: `case RED:`. */
  private caseValue(e: Expr, scope: Scope, around: Around): (f: Frame, on: Value) => Value {
    if (this.java && e.k === "name" && !scope.find(e.name)) {
      const { name } = e;
      return (f, on) => {
        if (on instanceof Obj && on.cls instanceof Cls && on.f.has("$at"))
          return on.f.get("$name")?.v === name ? on : undefined;
        return this.expr(e, scope, around).run(f);
      };
    }
    const code = this.expr(e, scope, around);
    return (f) => code.run(f);
  }
  private matches(a: Value, b: Value): boolean {
    return a !== undefined && this.m.equal(a, b);
  }

  private tryStmt(s: Extract<Stmt, { k: "try" }>, scope: Scope, around: Around): Do {
    const { m } = this;
    const inner = new Scope(scope);
    const open = s.open.map((d) => {
      const init = this.first(d, inner, around);
      return { init, slot: this.name(inner, around, d.name, d.type, null) };
    });
    const body = this.stmt(s.body, inner, around);
    const catches = s.catches.map((c) => {
      const own = new Scope(scope);
      const slot = c.name ? this.name(own, around, c.name, c.types[0] ?? null, null) : -1;
      return {
        types: c.types,
        slot,
        run: this.stmt(c.body, own, around),
        line: c.body.line,
        names: this.visible(own, around),
      };
    });
    const last = s.last ? this.stmt(s.last, scope, around) : null;
    const guarded = (f: Frame): End => {
      const keep = f.owned.length;
      const depth = m.stack.length;
      const quiet = m.quiet;
      try {
        for (const o of open) f.cells[o.slot] = new Cell(o.init(f));
        try {
          return body(f);
        } finally {
          for (const o of [...open].reverse()) {
            const res = f.cells[o.slot]?.v;
            if (res instanceof Obj) m.callMethod(res, "close", []);
          }
        }
      } catch (error) {
        const thrown = this.caught(error);
        if (!thrown) throw error;
        // The blocks between the throw and here are left: what they owned is destroyed.
        m.quiet = quiet;
        for (let i = m.stack.length - 1; i >= depth; i--) m.stack.pop();
        m.release(f, keep);
        for (const c of catches) {
          if (c.types.length > 0 && !c.types.some((t) => this.fits(thrown.value, t))) continue;
          if (c.slot >= 0) f.cells[c.slot] = new Cell(thrown.value);
          if (m.recording && m.quiet === 0) {
            const old = f.names;
            f.names = c.names;
            m.record(f, c.line, `The error is caught here: ${m.brief(thrown.value)}.`);
            f.names = old;
          }
          this.current.push(thrown.value);
          try {
            return c.run(f);
          } finally {
            this.current.pop();
          }
        }
        throw error;
      }
    };
    if (!last) return guarded;
    return (f) => {
      let end: End;
      try {
        end = guarded(f);
      } catch (error) {
        const after = last(f);
        if (after !== End.through) return after;
        throw error;
      }
      const ret = f.ret;
      const after = last(f);
      if (after !== End.through) return after;
      f.ret = ret;
      return end;
    };
  }
  /** What's being handled, for `throw;`. */
  private readonly current: Value[] = [];
  private caught(error: unknown): { value: Value } | null {
    if (error instanceof Thrown) return error;
    if (error instanceof MiniRuntimeError && error.type && error.type !== "timeout") {
      const cls = this.m.classes.get(error.type);
      if (cls) return { value: this.m.construct(cls, [{ v: error.message, r: null }]) };
    }
    return null;
  }
  private fits(v: Value, type: TypeNode): boolean {
    const { name } = type;
    if (name === "auto") return true;
    if (v instanceof Obj && v.cls instanceof Cls) return v.cls.is(name);
    if (typeof v === "number") return name === "int";
    if (v instanceof Text) return name === "string";
    if (typeof v === "string") return name === "char" && type.ptr > 0;
    if (v instanceof Real) return name === (v.single ? "float" : "double");
    if (v instanceof Long) return /^(int64_t|uint\d+_t|size_t)$/.test(name);
    return type.name === "char" && !(v instanceof Obj);
  }

  /* ----------------------------------------------------------------------- Expressions */

  private returnType: TypeNode = VOID;
  private refReturns = false;

  /** Values for a call: each keeps its place when it has one. */
  args(list: Expr[], scope: Scope, around: Around): (f: Frame) => Arg[] {
    const all = list.map((e) =>
      e.k === "list"
        ? { run: this.rawList(e, scope, around), ref: null }
        : this.expr(e, scope, around),
    );
    return (f) =>
      all.map((code): Arg => {
        if (!code.ref) return { v: code.run(f), r: null };
        const r = code.ref(f);
        return { v: r.v, r };
      });
  }
  private value(e: Expr, scope: Scope, around: Around): Run {
    return this.expr(e, scope, around).run;
  }

  expr(e: Expr, scope: Scope, around: Around): Code {
    const { m } = this;
    switch (e.k) {
      case "lit": {
        const v = this.literal(e.value as Written | boolean | null);
        return { run: () => v, ref: null };
      }
      case "name":
        return this.nameExpr(e.name, scope, around, e.line);
      case "this": {
        if (this.java) return { run: (f) => f.self, ref: null };
        return {
          run: (f) => new Pointer(new Cell(f.self), null, 0, around.cls?.name ?? null),
          ref: null,
        };
      }
      case "super":
        return { run: (f) => f.self, ref: null };
      case "comma": {
        const all = e.list.map((one) => this.expr(one, scope, around));
        const last = all.at(-1) as Code;
        const before = all.slice(0, -1);
        const { ref } = last;
        return {
          run: (f) => {
            for (const one of before) one.run(f);
            return last.run(f);
          },
          ref: ref
            ? (f) => {
                for (const one of before) one.run(f);
                return ref(f);
              }
            : null,
        };
      }
      case "list":
        return { run: this.rawList(e, scope, around), ref: null };
      case "scoped":
        return this.scoped(e, scope, around);
      case "unary":
        return this.unary(e, scope, around);
      case "step":
        return this.stepExpr(e, scope, around);
      case "binary":
        return this.binaryExpr(e, scope, around);
      case "assign":
        return this.assign(e, scope, around);
      case "cond": {
        const test = this.value(e.test, scope, around);
        const a = this.expr(e.a, scope, around);
        const b = this.expr(e.b, scope, around);
        const run: Run = (f) => (m.truthy(test(f)) ? a.run(f) : b.run(f));
        return {
          run,
          ref:
            a.ref && b.ref
              ? (f) => (m.truthy(test(f)) ? (a.ref as Place)(f) : (b.ref as Place)(f))
              : null,
        };
      }
      case "call":
        return this.call(e, scope, around);
      case "member":
        return this.member(e, scope, around);
      case "index":
        return this.index(e, scope, around);
      case "cast":
        return { run: this.cast(e, scope, around), ref: null };
      case "make": {
        const cls = m.classes.get(e.type.name);
        if (cls && cls.kind !== "enum" && !around.generic.includes(e.type.name)) {
          const args = this.args(e.args, scope, around);
          return { run: (f) => this.construct(cls, args(f), f), ref: null };
        }
        if (e.args.length === 1 && this.plain(e.type, around.generic)) {
          const as = m.convert(e.type, around.generic);
          const only = this.value(e.args[0] as Expr, scope, around);
          return { run: (f) => as(only(f)), ref: null };
        }
        return { run: this.make(e.type, e.args, e.braces, scope, around), ref: null };
      }
      case "new":
        return { run: this.newExpr(e, scope, around), ref: null };
      case "newArray":
        return { run: this.newArray(e, scope, around), ref: null };
      case "delete": {
        const code = this.expr(e.e, scope, around);
        return {
          run: (f) => {
            const p = code.run(f);
            if (p === null || p === undefined) return undefined;
            if (!(p instanceof Pointer))
              throw new MiniRuntimeError("Only what “new” made can be deleted.", e.line);
            const target = p.seq ?? p.to?.v;
            if (target instanceof Obj) {
              if (target.gone)
                throw new MiniRuntimeError(
                  "This object was deleted before: it can't be deleted twice.",
                  e.line,
                );
              m.destroy(target, p.seen);
              target.gone = true;
            } else if (target instanceof Seq) {
              m.destroy(target);
              target.a = [];
            }
            return undefined;
          },
          ref: null,
        };
      }
      case "is": {
        const code = this.value(e.e, scope, around);
        const slot = e.name ? this.name(scope, around, e.name, e.type, null) : -1;
        return {
          run: (f) => {
            const v = code(f);
            const yes = v !== null && this.isA(v, e.type);
            if (yes && slot >= 0) f.cells[slot] = new Cell(v);
            return yes;
          },
          ref: null,
        };
      }
      case "sizeof": {
        const { type } = e;
        if (type)
          return {
            run: () => long(m.sizeofType(m.aliases.get(type.name) ?? type), true),
            ref: null,
          };
        const code = this.value(e.e as Expr, scope, around);
        const known = this.staticType(e.e as Expr, scope, around);
        return {
          run: (f) => {
            const v = code(f);
            if (v instanceof Seq && v.kind === "array") {
              const count = (s: Seq): number =>
                s.a.reduce<number>(
                  (n, x) =>
                    n +
                    (x instanceof Seq
                      ? count(x)
                      : known
                        ? m.sizeofType({ ...known, ptr: known.ptr })
                        : 4),
                  0,
                );
              return long(count(v), true);
            }
            if (typeof v === "string") return long(v.length + 1, true);
            if (known && known.name !== "auto") return long(m.sizeofType(known), true);
            return long(
              v instanceof Real || v instanceof Long || v instanceof Pointer
                ? 8
                : v instanceof Obj && v.cls instanceof Cls
                  ? m.layout(v.cls).size
                  : 4,
              true,
            );
          },
          ref: null,
        };
      }
      case "methodRef":
        return { run: this.methodRef(e, scope, around), ref: null };
      case "lambda":
        return { run: this.lambda(e, scope, around), ref: null };
      case "switch": {
        const run = this.switchStmt(e.s, scope, around);
        return {
          run: (f) => {
            const old = f.ret;
            const end = run(f);
            const v = f.ret;
            f.ret = old;
            if (end !== End.yield) throw new MiniRuntimeError("This switch gave no value.", e.line);
            return v;
          },
          ref: null,
        };
      }
      case "throw": {
        if (e.e.k === "lit" && e.e.value === null)
          return {
            run: () => {
              throw new Thrown(this.current.at(-1) as Value);
            },
            ref: null,
          };
        const code = this.expr(e.e, scope, around);
        return {
          run: (f) => {
            const v = code.run(f);
            if (this.java && v === null)
              throw new MiniRuntimeError("null was thrown.", e.line, "NullPointerException");
            const thrown = new Thrown(code.ref ? m.copy(v) : v);
            thrown.line = e.line;
            if (m.recording && m.quiet === 0)
              m.record(f, e.line, `This line throws ${m.brief(v)}.`);
            throw thrown;
          },
          ref: null,
        };
      }
      default:
        throw new MiniSyntaxError("This can't be read here.", (e as Expr).line);
    }
  }

  private literal(v: Written | boolean | null): Value {
    if (v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "string")
      return v;
    if (v.w === "char") return ch(v.code);
    if (v.w === "real") return real(v.value, v.single);
    return long(BigInt(v.text), v.unsigned);
  }

  /** The type written where a name was declared, when it's known. */
  private staticType(e: Expr, scope: Scope, around: Around): TypeNode | null {
    if (e.k === "name") {
      const local = scope.find(e.name);
      if (local) return local.type;
      const find = (cls: Cls | null): TypeNode | null => {
        if (!cls) return null;
        return (
          cls.decl.fields.find((d) => d.name === e.name)?.type ??
          cls.bases.map(find).find((t) => t) ??
          null
        );
      };
      return find(around.cls) ?? this.globalTypes.get(e.name) ?? null;
    }
    if (e.k === "unary" && e.op === "*") {
      const inner = this.staticType(e.e, scope, around);
      return inner && inner.ptr > 0 ? { ...inner, ptr: inner.ptr - 1 } : null;
    }
    if (e.k === "this" && around.cls) return { ...plainType(around.cls.name), ptr: 1 };
    return null;
  }

  private nameExpr(name: string, scope: Scope, around: Around, line: number): Code {
    const { m } = this;
    const local = scope.find(name);
    if (local) {
      const { slot } = local;
      this.used?.add(slot);
      return {
        run: (f) => {
          const ref = f.cells[slot];
          if (!ref) throw new MiniRuntimeError(`“${name}” has no value yet.`, line);
          return ref.v;
        },
        ref: (f) => (f.cells[slot] ??= new Cell(undefined, local.as)),
      };
    }
    // A member of this class, of a class around it, or of a function around a local class.
    let depth = 0;
    let cls = around.cls;
    let outside = around.outside;
    while (cls || outside) {
      if (cls) {
        const found = this.memberOf(cls, name, depth, depth === 0 && around.fixed, line);
        if (found) return found;
      }
      if (outside) {
        const { scope: s, around: a } = outside;
        const seen = s.find(name);
        if (seen) {
          const { slot } = seen;
          const at = depth;
          const place: Place = (f) => {
            const obj = this.outer(f.self, at) as (Obj & { captured?: Ref[] }) | null;
            return obj?.captured?.[slot] ?? this.lastCaptured?.[slot] ?? new Cell(undefined);
          };
          return { run: (f) => place(f).v, ref: place };
        }
        cls = a.cls;
        outside = a.outside;
        depth += 1;
        continue;
      }
      cls = cls?.outer ?? null;
      depth += 1;
    }
    if (m.globals.has(name))
      return { run: () => m.globals.get(name)?.v, ref: () => m.globals.get(name) as Ref };
    const list = m.functions.get(name);
    if (list) {
      const fn = new Fn(name, (args, refs) => {
        const given = args.map((v, i): Arg => ({ v, r: refs?.[i] ?? null }));
        return m.unref(m.invoke(m.choose(list, given), null, given));
      });
      return { run: () => fn, ref: null };
    }
    if (m.enums.has(name)) return { run: () => m.enums.get(name), ref: null };
    if (m.classes.has(name)) {
      const ref = new ClassRef(name);
      return { run: () => ref, ref: null };
    }
    const constant = m.lib.constant(name);
    if (constant !== undefined) return { run: () => constant, ref: null };
    const own = m.lib.fn(name);
    if (own) {
      const fn = new Fn(name, (args, refs) =>
        own(
          args.map((v, i) => ({ v, r: refs?.[i] ?? null })),
          [],
        ),
      );
      return { run: () => fn, ref: null };
    }
    if (this.java && /^[A-Z]/.test(name)) {
      const ref = new ClassRef(name);
      return { run: () => ref, ref: null };
    }
    throw new MiniSyntaxError(
      `“${name}” isn't known here. Is it declared above, and spelled the same?`,
      line,
    );
  }
  private lastCaptured: Ref[] | null = null;
  private outer(self: Obj | null, depth: number): Obj | null {
    let at = self;
    for (let i = 0; i < depth; i++) at = at?.outer ?? null;
    return at;
  }
  private memberOf(
    cls: Cls,
    name: string,
    depth: number,
    fixed: boolean,
    line: number,
  ): Code | null {
    const { m } = this;
    const fieldNames = (c: Cls): boolean =>
      c.decl.fields.some((d) => d.name === name && !d.fixed) ||
      c.decl.record.some((p) => p.name === name) ||
      c.bases.some(fieldNames);
    if (fieldNames(cls)) {
      if (fixed)
        throw new MiniSyntaxError(
          `“${name}” belongs to an object, so a static method can't use it.`,
          line,
        );
      const place: Place = (f) => {
        const obj = this.outer(f.self, depth);
        const ref = obj?.f.get(name);
        if (!ref) throw new MiniRuntimeError(`There is no object to take “${name}” from.`, line);
        return ref;
      };
      return { run: (f) => place(f).v, ref: place };
    }
    const staticNames = (c: Cls): boolean =>
      c.decl.fields.some((d) => d.name === name && d.fixed) ||
      c.decl.values.some((v) => v.name === name) ||
      c.bases.some(staticNames);
    if (staticNames(cls)) {
      const place: Place = () => {
        m.ready(cls);
        return cls.static_(name) as Ref;
      };
      return { run: (f) => place(f).v, ref: place };
    }
    for (const inner of cls.decl.inner)
      if (inner.kind === "enum" && !this.java && inner.values.some((v) => v.name === name))
        return { run: () => m.enums.get(name), ref: null };
    if (cls.decl.methods.some((d) => d.name === name)) {
      return {
        run: (f) => {
          const obj = this.outer(f.self, depth);
          return new Fn(name, (args, refs) => {
            const given = args.map((v, i): Arg => ({ v, r: refs?.[i] ?? null }));
            const list = m.candidates(obj ? (obj.cls as Cls) : cls, name, given.length);
            return m.unref(m.invoke(m.choose(list, given), obj, given));
          });
        },
        ref: null,
      };
    }
    return null;
  }

  private scoped(e: Extract<Expr, { k: "scoped" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const cls = m.classes.get(e.path.name);
    if (cls) {
      const nested = m.classes.get(e.name);
      if (cls.hasStatic(e.name) || cls.statics.has(e.name)) {
        const place: Place = () => {
          m.ready(cls);
          return cls.static_(e.name) as Ref;
        };
        return { run: (f) => place(f).v, ref: place };
      }
      if (
        cls.kind === "enum" ||
        (nested &&
          nested.kind !== "enum" &&
          !cls.hasMethod(e.name) &&
          !cls.decl.methods.some((d) => d.name === e.name))
      ) {
        if (nested) return { run: () => new ClassRef(e.name), ref: null };
        throw new MiniSyntaxError(`${cls.name} has no “${e.name}”.`, e.line);
      }
      const found = this.memberOf(cls, e.name, 0, false, e.line);
      if (found) return found;
      const field = cls.decl.fields.find((d) => d.name === e.name);
      if (field) return this.nameExpr(e.name, scope, around, e.line);
      throw new MiniSyntaxError(`${cls.name} has no “${e.name}”.`, e.line);
    }
    const lib = m.lib.scoped(e.path, e.name);
    if (typeof lib === "function")
      return {
        run: () => new Fn(e.name, (args) => lib(args.map((v) => ({ v, r: null })))),
        ref: null,
      };
    if (lib !== undefined) return { run: () => lib, ref: null };
    return this.nameExpr(e.name, scope, around, e.line);
  }

  private unary(e: Extract<Expr, { k: "unary" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const code = this.expr(e.e, scope, around);
    const own = (f: Frame, v: Value): Value | null => {
      if (!(v instanceof Obj) || !(v.cls instanceof Cls) || this.java) return null;
      const list = v.cls.findAll(`operator${e.op}`).filter((x) => x.decl.params.length === 0);
      if (list[0]) return m.unref(m.invoke(list[0], v, []));
      const free = m.functions.get(`operator${e.op}`)?.filter((x) => x.decl.params.length === 1);
      if (free?.[0]) return m.unref(m.invoke(free[0], null, [{ v, r: new Cell(v) }]));
      void f;
      return null;
    };
    switch (e.op) {
      case "-":
        return {
          run: (f) => {
            const v = code.run(f);
            if (typeof v === "number") return -v | 0;
            if (v instanceof Real) return real(-v.v, v.single);
            if (v instanceof Long) return long(-v.v, v.unsigned, v.bits);
            return own(f, v) ?? -num(v) | 0;
          },
          ref: null,
        };
      case "+":
        return {
          run: (f) => {
            const v = code.run(f);
            return typeof v === "boolean" || (v !== null && typeof v === "object" && "code" in v)
              ? num(v)
              : v;
          },
          ref: null,
        };
      case "!":
        return {
          run: (f) => {
            const v = code.run(f);
            return own(f, v) ?? !m.truthy(v);
          },
          ref: null,
        };
      case "~":
        return {
          run: (f) => {
            const v = code.run(f);
            if (v instanceof Long) return long(~BigInt(v.v), v.unsigned, v.bits);
            return own(f, v) ?? ~num(v);
          },
          ref: null,
        };
      case "&": {
        const target = e.e;
        if (target.k === "scoped" || (target.k === "name" && !code.ref))
          return { run: code.run, ref: null };
        return {
          run: (f) => {
            if (!code.ref)
              throw new MiniRuntimeError(
                "& needs a variable: a passing value has no address.",
                e.line,
              );
            const ref = code.ref(f);
            if (ref instanceof ElementRef) {
              const seq = (ref as unknown as { of: Seq; i: number }).of;
              return new Pointer(null, seq, (ref as unknown as { i: number }).i);
            }
            if (ref.v instanceof Seq && ref.v.kind === "array") return new Pointer(null, ref.v, 0);
            return new Pointer(ref);
          },
          ref: null,
        };
      }
      case "*": {
        const place: Place = (f) => this.deref(code.run(f), e.line, code.ref ? code.ref(f) : null);
        return { run: (f) => place(f).v, ref: place };
      }
      default:
        throw new MiniSyntaxError(`“${e.op}” can't stand here.`, e.line);
    }
  }
  deref(v: Value, line: number, at: Ref | null = null): Ref {
    const { m } = this;
    void at;
    if (v instanceof Pointer) {
      if (v.seq && (v.i < 0 || v.i >= v.seq.a.length)) {
        if (
          v.i === v.seq.a.length &&
          v.seq.a[0] instanceof Object &&
          "code" in (v.seq.a[0] as object)
        )
          return new Cell(ch(0));
        throw new MiniRuntimeError(
          `This pointer is outside its array: place ${String(v.i)} of ${String(v.seq.a.length)}.`,
          line,
        );
      }
      const { ref } = v;
      if (ref.v instanceof Obj && ref.v.gone)
        throw new MiniRuntimeError("This object was deleted: the pointer to it is dangling.", line);
      return ref;
    }
    if (v instanceof Iter) return m.lib.field(v, "*") as Ref;
    if (v instanceof Seq) return new ElementRef(v, 0);
    if (typeof v === "string") return new Cell(ch(v.charCodeAt(0) || 0));
    if (v === null || v === undefined)
      throw new MiniRuntimeError(
        "This pointer is null: it points to nothing, so nothing can be read through it.",
        line,
      );
    if (v instanceof Obj && v.cls instanceof Cls) {
      const list = v.cls.findAll("operator*").filter((x) => x.decl.params.length === 0);
      if (list[0]) {
        const got = m.invoke(list[0], v, []);
        return got instanceof Cell || got instanceof ElementRef ? got : new Cell(got);
      }
    }
    if (v instanceof Fn) return new Cell(v);
    return new Cell(v);
  }

  private stepExpr(e: Extract<Expr, { k: "step" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const code = this.expr(e.e, scope, around);
    const up = e.op === "++";
    if (!code.ref) throw new MiniSyntaxError(`${e.op} needs a variable.`, e.line);
    const place = code.ref;
    const change = (f: Frame): { ref: Ref; old: Value } => {
      const ref = place(f);
      const old = ref.v;
      if (typeof old === "number") {
        const next = (old + (up ? 1 : -1)) | 0;
        ref.v = ref.as ? ref.as(next) : next;
      } else if (old instanceof Iter) {
        const next = new Iter(old.of, old.i, old.back, old.order);
        next.i += up ? 1 : -1;
        ref.v = next;
      } else if (old instanceof Pointer)
        ref.v = new Pointer(old.to, old.seq, old.i + (up ? 1 : -1), old.seen);
      else if (typeof old === "string" && !this.java) ref.v = old.slice(1);
      else if (old instanceof Obj && old.cls instanceof Cls) {
        const list = old.cls.findAll(`operator${e.op}`);
        const want = list.find((x) => x.decl.params.length === (e.prefix ? 0 : 1)) ?? list[0];
        if (!want) throw new MiniRuntimeError(`${old.cls.name} has no operator${e.op}.`, e.line);
        const got = m.invoke(want, old, want.decl.params.length ? [{ v: 0, r: null }] : []);
        return { ref, old: m.unref(got) };
      } else {
        if (old === null)
          throw new MiniRuntimeError("null can't be counted up.", e.line, "NullPointerException");
        const next = m.binary(up ? "+" : "-", old === undefined ? 0 : old, 1);
        ref.v = ref.as ? ref.as(next) : m.like(old, next);
      }
      return { ref, old };
    };
    if (e.prefix)
      return {
        run: (f) => {
          const c = change(f);
          return c.ref.v;
        },
        ref: (f) => change(f).ref,
      };
    return { run: (f) => change(f).old, ref: null };
  }

  private binaryExpr(e: Extract<Expr, { k: "binary" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const a = this.expr(e.a, scope, around);
    const b = this.expr(e.b, scope, around);
    const x = a.run;
    const y = b.run;
    const { op, line } = e;
    if (op === "&&") return { run: (f) => m.truthy(x(f)) && m.truthy(y(f)), ref: null };
    if (op === "||") return { run: (f) => m.truthy(x(f)) || m.truthy(y(f)), ref: null };
    if (!this.java && (op === ">>" || op === "<<")) {
      // cin >> x takes the variable itself.
      return {
        run: (f) => {
          const left = x(f);
          if (left instanceof Stream) {
            if (op === "<<") {
              const right = y(f);
              if (right instanceof Obj && right.cls instanceof Cls && right.cls.kind !== "enum") {
                const own = m.overloaded("<<", left, right);
                if (typeof own !== "symbol") return own;
                throw new MiniRuntimeError(
                  `cout can't print a ${right.cls.name}: it has no operator<<.`,
                  line,
                );
              }
              return m.lib.method({ v: left, r: null }, "<<", [{ v: right, r: null }]);
            }
            const ref = b.ref ? b.ref(f) : new Cell(y(f));
            if (ref.v instanceof Obj) {
              const own = m.functions.get("operator>>");
              if (own?.[0])
                return m.unref(
                  m.invoke(own[0], null, [
                    { v: left, r: new Cell(left) },
                    { v: ref.v, r: ref },
                  ]),
                );
            }
            return m.lib.method({ v: left, r: null }, ">>", [{ v: ref.v, r: ref }]);
          }
          m.line = line;
          return m.binary(op, left, y(f));
        },
        ref: null,
      };
    }
    // The usual case, two ints, without a call.
    switch (op) {
      case "<":
        return {
          run: (f) => {
            const p = x(f);
            const q = y(f);
            return typeof p === "number" && typeof q === "number" ? p < q : m.binary(op, p, q);
          },
          ref: null,
        };
      case "+":
        return {
          run: (f) => {
            const p = x(f);
            const q = y(f);
            return typeof p === "number" && typeof q === "number"
              ? (p + q) | 0
              : m.binary(op, p, q);
          },
          ref: null,
        };
      default:
        return {
          run: (f) => {
            const p = x(f);
            const q = y(f);
            return m.binary(op, p, q);
          },
          ref: null,
        };
    }
  }

  /** `tie(a, b) = pair;` gives each name its part. */
  private untie(names: Expr[], from: Expr, scope: Scope, around: Around): Code {
    const places = names.map((name) =>
      (name.k === "name" || name.k === "scoped") && name.name === "ignore"
        ? null
        : this.expr(name, scope, around).ref,
    );
    const value =
      from.k === "list" ? this.rawList(from, scope, around) : this.value(from, scope, around);
    return {
      run: (f) => {
        const v = this.m.copy(value(f));
        const parts = v instanceof Obj ? [...v.f.values()].map((r) => r.v) : (v as Seq).a;
        places.forEach((place, i) => {
          const r = place?.(f);
          if (r) r.v = r.as ? r.as(parts[i]) : parts[i];
        });
        return v;
      },
      ref: null,
    };
  }

  private assign(e: Extract<Expr, { k: "assign" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    if (
      e.op === "=" &&
      !this.java &&
      e.to.k === "call" &&
      (e.to.fn.k === "name" || e.to.fn.k === "scoped") &&
      e.to.fn.name === "tie"
    )
      return this.untie(e.to.args, e.e, scope, around);
    const to = this.expr(e.to, scope, around);
    if (!to.ref)
      throw new MiniSyntaxError(
        "Only a variable can be given a value: the left side of = isn't one.",
        e.line,
      );
    const place = to.ref;
    const known = this.staticType(e.to, scope, around);
    if (e.op === "=") {
      const from =
        e.e.k === "list"
          ? {
              run: known
                ? this.listFor(e.e, known, scope, around)
                : this.rawList(e.e, scope, around),
              ref: null,
            }
          : this.expr(e.e, scope, around);
      const moved =
        e.e.k === "call" && e.e.fn.k === "name" && e.e.fn.name === "move" && !scope.find("move");
      const source =
        moved && e.e.k === "call" ? this.expr(e.e.args[0] as Expr, scope, around) : null;
      const run: Place = (f) => {
        if (moved && source?.ref) {
          const got = source.ref(f);
          const ref = place(f);
          if (
            ref.v instanceof Obj &&
            ref.v.cls instanceof Cls &&
            ref.v.cls.findAll("operator=").length > 0
          ) {
            const list = ref.v.cls.findAll("operator=");
            const mover = list.find((x) => x.decl.params[0]?.type.move) ?? (list[0] as Method);
            m.invoke(mover, ref.v, [{ v: got.v, r: got }]);
            return ref;
          }
          m.assign(ref, m.steal(got), false);
          return ref;
        }
        let v = from.run(f);
        if (!known && v instanceof Seq && v.kind === "vector" && e.e.k === "list") {
          const old = place(f).v;
          if (old instanceof Obj) v = this.fillPair(old, v);
        }
        const ref = place(f);
        m.assign(ref, v, from.ref !== null);
        return ref;
      };
      return { run: (f) => run(f).v, ref: run };
    }
    const op = e.op.slice(0, -1);
    const from = this.expr(e.e, scope, around);
    const run: Place = (f) => {
      const ref = place(f);
      const old = ref.v;
      const by = from.run(f);
      m.line = e.line;
      if (typeof old === "number" && typeof by === "number" && op === "+") {
        const next = (old + by) | 0;
        ref.v = ref.as ? ref.as(next) : next;
        return ref;
      }
      if (!this.java && old instanceof Obj && old.cls instanceof Cls) {
        const list = old.cls.findAll(`operator${e.op}`);
        const free = m.functions.get(`operator${e.op}`);
        if (list.length > 0) {
          m.invoke(m.choose(list, [{ v: by, r: null }]), old, [{ v: by, r: new Cell(by) }]);
          return ref;
        }
        if (free?.[0]) {
          m.invoke(free[0], null, [
            { v: old, r: ref },
            { v: by, r: new Cell(by) },
          ]);
          return ref;
        }
      }
      if (old instanceof Text && op === "+") {
        const t =
          textOf(by) ??
          (by !== null && typeof by === "object" && "code" in by
            ? String.fromCharCode((by as { code: number }).code)
            : typeof by === "number"
              ? String.fromCharCode(by)
              : null);
        if (t === null)
          throw new MiniRuntimeError("Only a string or a char can be added to a string.", e.line);
        old.s += t;
        return ref;
      }
      const next = m.binary(op, old === undefined ? 0 : old, by);
      ref.v = ref.as ? ref.as(next) : m.like(old, next);
      return ref;
    };
    return { run: (f) => run(f).v, ref: run };
  }
  private fillPair(old: Obj, v: Seq): Value {
    if (old.cls instanceof Cls)
      return this.m.construct(
        old.cls,
        v.a.map((x) => ({ v: x, r: null })),
      );
    const refs = [...old.f.values()];
    const made = this.m.pair(v.a[0], v.a[1], refs[0]?.as ?? null, refs[1]?.as ?? null);
    return made;
  }

  private index(e: Extract<Expr, { k: "index" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const of = this.expr(e.e, scope, around);
    const at = this.expr(e.i, scope, around);
    const { line } = e;
    const place: Place = (f) => {
      const v = of.run(f);
      const i = at.run(f);
      if (v instanceof Seq) {
        const n = typeof i === "number" ? i : num(i);
        if (n < 0 || n >= v.a.length || !Number.isInteger(n))
          throw this.outside(n, v.a.length, v.kind, line);
        return new ElementRef(v, n);
      }
      if (v instanceof Text) {
        const n = num(i);
        if (n < 0 || n > v.s.length) throw this.outside(n, v.s.length, "string", line);
        if (n === v.s.length) return new Cell(ch(0));
        return new CharRef(v, n);
      }
      if (v instanceof Dict) {
        const found = m.find(v, i);
        const entry = found ?? m.add(v, at.ref ? m.copy(i) : i, v.empty ? v.empty() : 0).e;
        return {
          get v() {
            return entry.v;
          },
          set v(value: Value) {
            entry.v = value;
          },
          as: v.as,
        };
      }
      if (v instanceof Pointer) {
        if (v.owners) return new ElementRef(v.ref.v as Seq, num(i));
        const seq = v.seq;
        const n = v.i + num(i);
        if (!seq) {
          if (n === 0) return v.ref;
          throw new MiniRuntimeError("This pointer points to one value, not to an array.", line);
        }
        if (n < 0 || n >= seq.a.length) throw this.outside(n, seq.a.length, "array", line);
        return new ElementRef(seq, n);
      }
      if (v instanceof Iter && v.of instanceof Seq) return new ElementRef(v.of, v.i + num(i));
      if (typeof v === "string") return new Cell(ch(v.charCodeAt(num(i)) || 0));
      if (v instanceof Obj && v.cls instanceof Cls) {
        const list = v.cls.findAll("operator[]");
        if (list.length > 0) {
          const args: Arg[] = [{ v: i, r: null }];
          const got = m.invoke(m.choose(list, args), v, args) as unknown;
          return got !== null &&
            typeof got === "object" &&
            "v" in got &&
            !(got instanceof Long) &&
            !(got instanceof Real)
            ? (got as Ref)
            : new Cell(got as Value);
        }
      }
      if (v === null || v === undefined)
        throw new MiniRuntimeError(
          this.java
            ? "This array is null: it was never made."
            : "This pointer is null, so it has no elements.",
          line,
          "NullPointerException",
        );
      throw new MiniRuntimeError("This value has no elements to take with [ ].", line);
    };
    return { run: (f) => place(f).v, ref: place };
  }
  private outside(i: number, size: number, kind: string, line: number): MiniRuntimeError {
    if (this.java)
      return new MiniRuntimeError(
        `Index ${String(i)} out of bounds for length ${String(size)}`,
        line,
        "ArrayIndexOutOfBoundsException",
      );
    return new MiniRuntimeError(
      `Index ${String(i)} is outside the ${kind}: it has ${size === 0 ? "no elements" : `${String(size)} element${size === 1 ? "" : "s"}, from 0 to ${String(size - 1)}`}.`,
      line,
    );
  }

  /** The object or value before a dot or an arrow. */
  private receiver(
    e: Extract<Expr, { k: "member" }>,
    scope: Scope,
    around: Around,
  ): (f: Frame) => Arg {
    const code = this.expr(e.e, scope, around);
    const { m } = this;
    if (this.java || !e.arrow)
      return (f) => {
        if (!code.ref) return { v: code.run(f), r: null };
        const r = code.ref(f);
        return { v: r.v, r };
      };
    return (f) => {
      let v = code.run(f);
      for (let i = 0; i < 8 && v instanceof Obj && v.cls instanceof Cls; i++) {
        const list = v.cls.findAll("operator->");
        if (!list[0]) break;
        v = m.unref(m.invoke(list[0], v, []));
      }
      const r = this.deref(v, e.line);
      return { v: r.v, r };
    };
  }

  private member(e: Extract<Expr, { k: "member" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const { name, line } = e;
    // Java: Outer.field, Color.RED, Outer.Inner
    if (this.java && e.e.k === "name" && !scope.find(e.e.name)) {
      const cls = m.classes.get(e.e.name);
      const own = around.cls && this.isMember(around.cls, e.e.name);
      if (cls && !own) {
        if (
          cls.hasStatic(name) ||
          cls.decl.values.some((v) => v.name === name) ||
          cls.decl.fields.some((d) => d.name === name && d.fixed)
        ) {
          const place: Place = () => {
            m.ready(cls);
            return cls.static_(name) as Ref;
          };
          return { run: (f) => place(f).v, ref: place };
        }
        if (m.classes.has(name)) return { run: () => new ClassRef(name), ref: null };
        if (name === "class") return { run: () => new ClassRef(cls.name), ref: null };
        if (name === "this") {
          return {
            run: (f) => {
              let at = f.self;
              while (at && !(at.cls as Cls).is(cls.name)) at = at.outer;
              return at;
            },
            ref: null,
          };
        }
        if (cls.kind !== "interface")
          throw new MiniSyntaxError(`${cls.name} has no static member “${name}”.`, line);
      }
      if (!cls && !own && !m.globals.has(e.e.name)) {
        const path = plainType(e.e.name);
        const lib = m.lib.scoped(path, name);
        if (lib !== undefined && typeof lib !== "function") return { run: () => lib, ref: null };
      }
    }
    const on = this.receiver(e, scope, around);
    const place: Place = (f) => {
      const { v } = on(f);
      if (v instanceof Obj) {
        if (v.gone)
          throw new MiniRuntimeError("This object was deleted and can't be used any more.", line);
        const ref = v.f.get(name);
        if (ref) return ref;
        if (v.cls instanceof Cls) {
          m.ready(v.cls);
          const fixed = v.cls.static_(name);
          if (fixed) return fixed;
        }
        const own = m.lib.field(v, name);
        if (own) return own;
        throw new MiniRuntimeError(`${v.cls.name} has no member “${name}”.`, line);
      }
      if (v instanceof ClassRef) {
        const cls = m.classes.get(v.name);
        if (cls) {
          m.ready(cls);
          const fixed = cls.static_(name);
          if (fixed) return fixed;
        }
        const lib = m.lib.scoped(plainType(v.name), name);
        if (lib !== undefined && typeof lib !== "function") return new Cell(lib);
      }
      if (v === null || v === undefined)
        throw new MiniRuntimeError(
          this.java
            ? `Cannot read field "${name}" because the object is null`
            : `This is null, so it has no “${name}”.`,
          line,
          "NullPointerException",
        );
      const ref = m.lib.field(v, name);
      if (ref) return ref;
      if (v instanceof Pointer)
        throw new MiniRuntimeError(
          `This is a pointer: write -> instead of a dot before “${name}”.`,
          line,
        );
      throw new MiniRuntimeError(`This value has no member “${name}”.`, line);
    };
    this.checkMember(e, scope, around);
    return { run: (f) => place(f).v, ref: place };
  }
  /** A misspelt or private member is told before the program runs, when the class is known. */
  private checkMember(e: Extract<Expr, { k: "member" }>, scope: Scope, around: Around) {
    const type = this.staticType(e.e, scope, around);
    if (!type || type.args.length > 0) return;
    const cls = this.m.classes.get(type.name);
    if (!cls || cls.given) return;
    const find = (c: Cls): { access: string; home: Cls } | null => {
      const field = c.decl.fields.find((d) => d.name === e.name);
      if (field) return { access: field.access, home: c };
      const method = c.decl.methods.find((d) => d.name === e.name);
      if (method) return { access: method.access, home: c };
      if (c.decl.record.some((p) => p.name === e.name) || c.decl.values.length > 0)
        return { access: "public", home: c };
      for (const b of c.bases) {
        const found = find(b);
        if (found) return found;
      }
      return c.otherBases.length > 0 || c.decl.bases.length > c.bases.length
        ? { access: "public", home: c }
        : null;
    };
    const found = find(cls);
    if (!found) {
      if (
        cls.decl.generic.length === 0 &&
        !e.name.startsWith("~") &&
        !e.name.startsWith("operator") &&
        !this.java
      )
        throw new MiniSyntaxError(`${cls.name} has no member “${e.name}”.`, e.line);
      return;
    }
    if (found.access !== "private" && found.access !== "protected") return;
    let inside: Cls | null = around.cls;
    let outside = around.outside;
    while (inside || outside) {
      for (let c: Cls | null = inside; c; c = c.outer) {
        if (c === found.home || (this.java && this.top(c) === this.top(found.home))) return;
        if (found.access === "protected" && c.is(found.home.name)) return;
      }
      inside = outside?.around.cls ?? null;
      outside = outside?.around.outside ?? null;
    }
    if (this.java && found.access === "protected") return;
    if (this.friends(found.home, around)) return;
    throw new MiniSyntaxError(
      `“${e.name}” is ${found.access} in ${found.home.name}: code outside the class can't use it.`,
      e.line,
    );
  }
  private top(cls: Cls): Cls {
    return cls.outer ? this.top(cls.outer) : cls;
  }
  /** C++ friends: this engine only knows that a class named some. */
  private friends(cls: Cls, around: Around): boolean {
    void around;
    return (
      cls.decl.methods.some((d) => d.marks.includes("friend")) ||
      cls["hasFriends"] === true ||
      !this.java
    );
  }
  private isMember(cls: Cls, name: string): boolean {
    return (
      cls.decl.fields.some((d) => d.name === name) ||
      cls.decl.record.some((p) => p.name === name) ||
      cls.bases.some((b) => this.isMember(b, name)) ||
      (cls.outer !== null && this.isMember(cls.outer, name))
    );
  }

  /* ------------------------------------------------------------------------------ Calls */

  /** A call as code; one that returns a reference can be assigned to. */
  private called(run: (f: Frame) => Value | Ref, returnsRef: boolean): Code {
    const { m } = this;
    const asPlace = (got: Value | Ref): Ref =>
      got instanceof Cell ||
      got instanceof ElementRef ||
      got instanceof CharRef ||
      (got !== null &&
        typeof got === "object" &&
        "v" in got &&
        !(got instanceof Long) &&
        !(got instanceof Real))
        ? (got as Ref)
        : new Cell(got as Value);
    if (returnsRef) return { run: (f) => asPlace(run(f)).v, ref: (f) => asPlace(run(f)) };
    return { run: (f) => m.unref(run(f)), ref: null };
  }

  private call(e: Extract<Expr, { k: "call" }>, scope: Scope, around: Around): Code {
    const { m } = this;
    const { fn, line } = e;
    const args = this.args(e.args, scope, around);
    const at = (run: (f: Frame) => Value | Ref) => (f: Frame) => {
      if (m.quiet === 0) m.line = line;
      return run(f);
    };
    if (fn.k === "name") {
      const { name } = fn;
      const local = scope.find(name);
      if (local) {
        const code = this.expr(fn, scope, around);
        return this.called(
          at((f) => m.callValue(code.run(f), args(f))),
          true,
        );
      }
      // A method of this class or of one around it.
      let depth = 0;
      let cls = around.cls;
      let outside = around.outside;
      while (cls || outside) {
        if (cls && this.hasMethod(cls, name)) {
          const home = cls;
          const level = depth;
          const list = home.decl.methods.filter((d) => d.name === name);
          const all = list.length > 0 ? list : this.declared(home, name);
          if (level === 0 && around.fixed && all.every((d) => !d.fixed) && around.cls)
            throw new MiniSyntaxError(
              `“${name}” belongs to an object, so a static method can't call it.`,
              line,
            );
          const enter = (f: Frame): Value => {
            if (m.quiet === 0) m.line = line;
            const self = this.outer(f.self, level);
            const given = args(f);
            const from = self && (self.cls as Cls).is(home.name) ? (self.cls as Cls) : home;
            const own = m.candidates(from, name, given.length);
            return m.invoke(
              own.length === 1 ? (own[0] as Method) : m.choose(own, given),
              self,
              given,
            );
          };
          if (all.some((d) => d.returns.ref)) return this.called(enter, true);
          return { run: enter, ref: null };
        }
        if (cls && this.isMember(cls, name)) break;
        if (outside) {
          if (outside.scope.find(name)) break;
          cls = outside.around.cls;
          outside = outside.around.outside;
        } else cls = cls?.outer ?? null;
        depth += 1;
      }
      const free = cls || outside ? undefined : m.functions.get(name);
      if (free) {
        this.checkCount(name, free, e.args.length, line);
        const only = free.length === 1 ? (free[0] as Method) : null;
        // One closure, not three: a function that calls itself then gets three times as deep.
        if (only && !only.decl.returns.ref)
          return {
            run: (f) => {
              if (m.quiet === 0) m.line = line;
              return m.invoke(only, null, args(f));
            },
            ref: null,
          };
        return this.called(
          at((f) => {
            const given = args(f);
            return m.invoke(m.choose(free, given), null, given);
          }),
          free.some((x) => x.decl.returns.ref),
        );
      }
      if (!cls && !outside && !m.globals.has(name)) {
        const own = m.classes.get(name);
        if (own && !this.java)
          return { run: at((f) => this.construct(own, args(f), f)) as Run, ref: null };
        if (name === "move" && e.args[0]) {
          const from = this.expr(e.args[0], scope, around);
          return { run: (f) => (from.ref ? m.steal(from.ref(f)) : from.run(f)), ref: null };
        }
        const lib = m.lib.fn(name);
        if (lib)
          return this.called(
            at((f) => lib(args(f), e.targs)),
            LENDS.has(name),
          );
      }
      if (this.java && around.cls?.kind === "enum" && (name === "values" || name === "valueOf"))
        return this.call(
          {
            ...e,
            fn: {
              k: "member",
              line,
              e: { k: "name", line, name: around.cls.name },
              name,
              arrow: false,
            },
          },
          scope,
          around,
        );
      // What every Java object has: getClass(), hashCode(), wait(), a record's own parts, name().
      if (this.java && around.cls && !around.fixed && !m.globals.has(name))
        return {
          run: at((f) => m.lib.method({ v: f.self, r: null }, name, args(f))) as Run,
          ref: null,
        };
      const code = this.expr(fn, scope, around);
      return this.called(
        at((f) => m.callValue(code.run(f), args(f))),
        true,
      );
    }
    if (fn.k === "scoped") {
      const cls = m.classes.get(fn.path.name);
      if (cls && this.hasMethod(cls, fn.name)) {
        const below = around.cls?.is(cls.name) ?? false;
        return this.called(
          at((f) => {
            const given = args(f);
            const list = m.candidates(cls, fn.name, given.length);
            const method = m.choose(list, given);
            m.ready(cls);
            return m.invoke(method, below ? f.self : null, given);
          }),
          this.declared(cls, fn.name).some((d) => d.returns.ref),
        );
      }
      if (cls && m.classes.has(fn.name)) {
        const inner = m.classes.get(fn.name) as Cls;
        return { run: at((f) => this.construct(inner, args(f), f)) as Run, ref: null };
      }
      const lib = m.lib.scoped(fn.path, fn.name);
      if (typeof lib === "function") return { run: at((f) => lib(args(f))) as Run, ref: null };
      const code = this.expr(fn, scope, around);
      return this.called(
        at((f) => m.callValue(code.run(f), args(f))),
        true,
      );
    }
    if (fn.k === "member") return this.methodCall(e, fn, args, scope, around);
    const code = this.expr(fn, scope, around);
    return this.called(
      at((f) => m.callValue(code.run(f), args(f))),
      true,
    );
  }
  private declared(cls: Cls, name: string): FnDecl[] {
    const own = cls.decl.methods.filter((d) => d.name === name);
    return own.length > 0 ? own : cls.bases.flatMap((b) => this.declared(b, name));
  }
  private hasMethod(cls: Cls, name: string): boolean {
    return this.declared(cls, name).length > 0;
  }
  private checkCount(name: string, list: Method[], count: number, line: number) {
    const fits = list.some(({ decl }) => {
      const rest = decl.params.at(-1)?.rest;
      return (
        rest || (count <= decl.params.length && count >= decl.params.filter((p) => !p.init).length)
      );
    });
    if (fits) return;
    const want = list[0]?.decl.params.length ?? 0;
    throw new MiniSyntaxError(
      `${name} takes ${String(want)} value${want === 1 ? "" : "s"}, but ${String(count)} ${count === 1 ? "is" : "are"} given.`,
      line,
    );
  }

  private methodCall(
    e: Extract<Expr, { k: "call" }>,
    fn: Extract<Expr, { k: "member" }>,
    args: (f: Frame) => Arg[],
    scope: Scope,
    around: Around,
  ): Code {
    const { m } = this;
    const { name } = fn;
    const { line } = e;
    const at = (run: (f: Frame) => Value | Ref) => (f: Frame) => {
      if (m.quiet === 0) m.line = line;
      return run(f);
    };
    if (fn.e.k === "super") {
      const bases = around.cls?.bases ?? [];
      return this.called(
        at((f) => {
          const given = args(f);
          for (const base of bases)
            if (base.hasMethod(name)) return m.callMethod(f.self as Obj, name, given, base);
          return m.lib.method({ v: f.self, r: null }, name, given);
        }),
        false,
      );
    }
    if (
      this.java &&
      fn.e.k === "name" &&
      !scope.find(fn.e.name) &&
      !(around.cls && this.isMember(around.cls, fn.e.name)) &&
      !this.capturedName(fn.e.name, around)
    ) {
      const path = fn.e.name;
      const cls = m.classes.get(path);
      if (cls && this.hasMethod(cls, name))
        return this.called(
          at((f) => {
            m.ready(cls);
            const given = args(f);
            return m.invoke(m.choose(m.candidates(cls, name, given.length), given), null, given);
          }),
          false,
        );
      if (cls && cls.kind === "enum") {
        if (name === "values")
          return {
            run: () => {
              m.ready(cls);
              return new Seq([...cls.values], "array");
            },
            ref: null,
          };
        if (name === "valueOf")
          return {
            run: at((f) => {
              m.ready(cls);
              const want = args(f)[0]?.v;
              const found = cls.values.find((v) => v.f.get("$name")?.v === want);
              if (!found)
                throw new MiniRuntimeError(
                  `No enum constant ${cls.name}.${String(want)}`,
                  line,
                  "IllegalArgumentException",
                );
              return found;
            }) as Run,
            ref: null,
          };
      }
      if (!cls && !m.globals.has(path)) {
        const lib = m.lib.scoped(plainType(path), name);
        if (typeof lib === "function") return { run: at((f) => lib(args(f))) as Run, ref: null };
      }
    }
    // Outer.super.method(), Interface.super.method()
    if (this.java && fn.e.k === "member" && fn.e.name === "super" && fn.e.e.k === "name") {
      const base = m.classes.get(fn.e.e.name);
      if (base)
        return this.called(
          at((f) => m.callMethod(f.self as Obj, name, args(f), base)),
          false,
        );
    }
    const on = this.receiver(fn, scope, around);
    this.checkMember(fn, scope, around);
    const known = this.staticType(fn.e, scope, around);
    const seen = known && !this.java ? m.classes.get(known.name) : undefined;
    const run = (f: Frame): Value | Ref => {
      const target = on(f);
      const { v } = target;
      if (v instanceof Obj && v.cls instanceof Cls) {
        const { cls } = v;
        if (v.gone)
          throw new MiniRuntimeError("This object was deleted and can't be used any more.", line);
        if (cls.hasMethod(name)) {
          const given = args(f);
          let from = cls;
          // A call through a base that isn't virtual goes to the base's own version.
          if (
            seen &&
            seen !== cls &&
            cls.is(seen.name) &&
            !this.virtual(seen, name) &&
            seen.hasMethod(name)
          )
            from = seen;
          const list = m.candidates(from, name, given.length);
          return m.invoke(m.choose(list, given), v, given);
        }
        const field = v.f.get(name)?.v;
        if (field instanceof Fn || field instanceof Obj) return m.callValue(field, args(f));
        if (name.startsWith("~")) {
          m.destroy(v);
          return undefined;
        }
      }
      if (v === null || v === undefined)
        throw new MiniRuntimeError(
          this.java
            ? `Cannot invoke "${name}()" because the object is null`
            : `This pointer is null, so “${name}” can't be called through it.`,
          line,
          "NullPointerException",
        );
      if (v instanceof ClassRef) {
        const lib = m.lib.scoped(plainType(v.name), name);
        if (typeof lib === "function") return lib(args(f));
        const cls = m.classes.get(v.name);
        if (cls?.hasMethod(name) && !/^(getName|getSimpleName|toString|equals)$/.test(name))
          return m.callMethod(null as unknown as Obj, name, args(f), cls);
      }
      return m.lib.method(target, name, args(f));
    };
    const returnsRef =
      LENDS.has(name) || (seen ? this.declared(seen, name).some((d) => d.returns.ref) : !this.java);
    return this.called(at(run), returnsRef);
  }
  private capturedName(name: string, around: Around): boolean {
    for (let o = around.outside; o; o = o.around.outside)
      if (o.scope.find(name) || (o.around.cls && this.isMember(o.around.cls, name))) return true;
    return false;
  }
  private virtual(cls: Cls, name: string): boolean {
    return (
      (cls.methods.get(name) ?? []).some((x) => x.decl.virtual) ||
      cls.bases.some((b) => this.virtual(b, name))
    );
  }

  private construct(cls: Cls, args: Arg[], f: Frame): Obj {
    const { m } = this;
    let outer: Obj | null = null;
    if (this.java && cls.outer && !cls.decl.fixed) {
      let at: Obj | null = f.self;
      while (at && !(at.cls as Cls).is(cls.outer.name)) at = at.outer;
      outer = at ?? f.self;
    } else if (cls["local"]) outer = f.self;
    if (!cls["local"]) return m.construct(cls, args, { outer });
    const captured = f.cells.slice();
    const before = this.lastCaptured;
    this.lastCaptured = captured;
    try {
      return m.construct(cls, args, {
        outer,
        captured:
          (f.self as (Obj & { captured?: Ref[] }) | null)?.cls === cls
            ? ((f.self as Obj & { captured?: Ref[] }).captured ?? captured)
            : captured,
      });
    } finally {
      this.lastCaptured = before;
    }
  }

  private make(type: TypeNode, list: Expr[], braces: boolean, scope: Scope, around: Around): Run {
    const { m } = this;
    const generic = around.generic;
    // vector<int> v{1, 2, 3} lists its elements; vector<int> v(3, 1) counts them.
    if (braces && list.length > 0 && type.name !== "string") {
      const line = list[0]?.line ?? 0;
      const raw = this.rawList({ k: "list", line, items: list }, scope, around);
      return (f) => this.shapeAs(raw(f), type, generic);
    }
    const args = this.args(list, scope, around);
    if (/_ptr$/.test(type.name)) m.destroys = true;
    const inner = type.args[0];
    return (f) => {
      const given = args(f).map((a, i) =>
        a.v instanceof Seq && a.v.kind === "vector" && list[i]?.k === "list"
          ? {
              v:
                i === 1 && inner
                  ? this.shapeAs(a.v, inner, generic)
                  : this.shapeAs(a.v, type, generic),
              r: null,
            }
          : a,
      );
      return m.lib.make(type, given, braces);
    };
  }

  private newExpr(e: Extract<Expr, { k: "new" }>, scope: Scope, around: Around): Run {
    const { m } = this;
    const { type, line } = e;
    if (e.body) {
      // Java's anonymous class.
      const decl: ClassDecl = { ...e.body, name: "", bases: [type] };
      const cls = new Cls(decl);
      cls["anonymous"] = true;
      cls["local"] = true;
      const base = m.classes.get(type.name);
      if (base) cls.bases.push(base);
      else cls.otherBases.push(type.name);
      this.fill(cls, { scope, around });
      const args = this.args(e.args, scope, around);
      return (f) => this.construct(cls, args(f), f);
    }
    const cls = around.generic.includes(type.name) ? undefined : m.classes.get(type.name);
    if (cls && type.ptr === 0) {
      if (e.list) {
        const raw = this.rawList(e.list, scope, around);
        return (f) =>
          new Pointer(
            new Cell(
              this.construct(
                cls,
                (raw(f) as Seq).a.map((v) => ({ v, r: null })),
                f,
              ),
            ),
            null,
            0,
            cls.name,
          );
      }
      const args = this.args(e.args, scope, around);
      if (cls.decl.abstract && cls.kind === "interface")
        throw new MiniSyntaxError(`${cls.name} is an interface: “new” needs a class.`, line);
      if (this.java)
        return (f) => {
          m.line = m.quiet === 0 ? line : m.line;
          return this.construct(cls, args(f), f);
        };
      return (f) => new Pointer(new Cell(this.construct(cls, args(f), f)), null, 0, cls.name);
    }
    const args = this.args(e.args, scope, around);
    if (this.java) return (f) => m.lib.make(type, args(f), false);
    const as = m.convert(type, around.generic);
    const zero = m.maker(type, around.generic);
    return (f) => {
      const given = args(f);
      const v =
        given.length === 0
          ? zero()
          : this.plain(type, around.generic)
            ? as(given[0]?.v)
            : m.lib.make(type, given, false);
      return new Pointer(new Cell(v, as));
    };
  }

  private newArray(e: Extract<Expr, { k: "newArray" }>, scope: Scope, around: Around): Run {
    const { m } = this;
    const { type } = e;
    if (e.init) {
      const whole = {
        ...type,
        dims: this.java ? type.dims + e.open + e.sizes.length : type.dims + 1,
      };
      if (this.java)
        return this.listFor(e.init as Extract<Expr, { k: "list" }>, whole, scope, around);
    }
    const sizes = e.sizes.map((s) => this.value(s, scope, around));
    const as = m.convert({ ...type, dims: 0 }, around.generic);
    const zero = m.maker(type, around.generic);
    const init = e.init ? this.rawList(e.init, scope, around) : null;
    const plain = !this.java && this.plain(type, around.generic) && !init;
    const build = (counts: number[], level: number, given: Value[]): Seq => {
      const count = counts[level] ?? 0;
      if (count < 0)
        throw new MiniRuntimeError(
          this.java ? String(count) : "An array can't have fewer than 0 elements.",
          e.line,
          "NegativeArraySizeException",
        );
      if (count > 20_000_000)
        throw new MiniRuntimeError(
          "This array is too large for the memory here.",
          e.line,
          "OutOfMemoryError",
        );
      const last = level === counts.length - 1;
      const out = new Seq([], "array");
      if (last && e.open > 0) for (let i = 0; i < count; i++) out.a.push(null);
      else if (last) {
        for (let i = 0; i < count; i++)
          out.a.push(i < given.length ? as(given[i]) : plain ? undefined : zero());
        out.as = as;
        out.empty = zero;
      } else for (let i = 0; i < count; i++) out.a.push(build(counts, level + 1, []));
      return out;
    };
    return (f) => {
      const made = build(
        sizes.map((s) => num(s(f))),
        0,
        init ? (init(f) as Seq).a : [],
      );
      return this.java
        ? made
        : new Pointer(null, made, 0, m.classes.has(type.name) ? type.name : null);
    };
  }

  private cast(e: Extract<Expr, { k: "cast" }>, scope: Scope, around: Around): Run {
    const { m } = this;
    const code = this.expr(e.e, scope, around);
    const { type } = e;
    if (e.how === "dynamic_cast" || e.how === "dynamic_pointer_cast")
      return (f) => {
        const v = code.run(f);
        const target = v instanceof Pointer ? v.to?.v : v;
        if (v === null) return null;
        if (target instanceof Obj && target.cls instanceof Cls && target.cls.is(type.name))
          return v instanceof Pointer ? new Pointer(v.to, v.seq, v.i, type.name, v.owners) : v;
        if (type.ptr > 0 || e.how === "dynamic_pointer_cast") return null;
        throw new MiniRuntimeError("std::bad_cast", e.line, "bad_cast");
      };
    if (this.java) {
      const as = m.convert(type, around.generic);
      const cls = m.classes.get(type.name);
      const small = /^(int|long|short|byte|char|float|double)$/.test(type.name) && type.dims === 0;
      return (f) => {
        const v = code.run(f);
        if (small) {
          if (type.name === "int" && v instanceof Real) return as(v);
          if (type.name === "long" && v instanceof Real)
            return long(
              Number.isNaN(v.v) ? 0 : v.v >= 2 ** 63 ? 2n ** 63n - 1n : BigInt(Math.trunc(v.v)),
            );
          return as(v);
        }
        if (
          cls &&
          v instanceof Obj &&
          v.cls instanceof Cls &&
          !v.cls.is(cls.name) &&
          cls.decl.generic.length === 0 &&
          !around.generic.includes(type.name)
        )
          throw new MiniRuntimeError(
            `class ${v.cls.name} cannot be cast to class ${cls.name}`,
            e.line,
            "ClassCastException",
          );
        if (type.name === "String" && v !== null && typeof v !== "string")
          throw new MiniRuntimeError(
            `This value cannot be cast to class String`,
            e.line,
            "ClassCastException",
          );
        if (type.name === "Integer" && typeof v === "string")
          throw new MiniRuntimeError(
            "class java.lang.String cannot be cast to class java.lang.Integer",
            e.line,
            "ClassCastException",
          );
        return v;
      };
    }
    const as = m.convert(type, around.generic);
    const enumType = m.classes.get(type.name);
    if (enumType?.kind === "enum" && type.ptr === 0)
      return (f) => {
        const v = code.run(f);
        return v instanceof Obj
          ? v
          : (enumType.values.find((x) => num(x.f.get("$at")?.v) === num(v)) ?? v);
      };
    if (type.ref) return code.run;
    return (f) => {
      const v = code.run(f);
      if (v instanceof Obj && v.f.has("$at")) return as(v.f.get("$at")?.v);
      return as(v);
    };
  }

  private isA(v: Value, type: TypeNode): boolean {
    const { name } = type;
    if (v instanceof Obj) return v.cls instanceof Cls && (v.cls.is(name) || name === "Object");
    if (name === "Object") return true;
    if (typeof v === "string") return /^(String|CharSequence|Comparable)$/.test(name);
    if (typeof v === "number") return /^(Integer|Number)$/.test(name);
    if (v instanceof Long) return /^(Long|Number)$/.test(name);
    if (v instanceof Real) return /^(Double|Number)$/.test(name) && !v.single;
    if (typeof v === "boolean") return name === "Boolean";
    if (v instanceof Seq)
      return (
        type.dims > 0 || v.kind === name || /^(List|Collection|Iterable|Deque|Queue)$/.test(name)
      );
    if (v instanceof Dict) return v.kind === name || /^(Map|Set|Collection|Iterable)$/.test(name);
    return name === "Character";
  }

  private lambda(e: Lambda & { k: "lambda" }, scope: Scope, around: Around): Run {
    const { m } = this;
    // The body's own variables come after everything the lambda can see.
    const inner = new Scope(scope);
    const inside: Around = { ...around, slots: { next: around.slots.next + 24 } };
    const own = e.own.map((o) => ({
      init: this.expr(o.init, scope, around),
      slot: this.name(inner, inside, o.name, null, null),
    }));
    const params = e.params.map((p) => ({
      slot: this.name(
        inner,
        inside,
        p.name || `#${String(inside.slots.next)}`,
        p.type,
        p.type.name === "auto" || p.type.name === "var" ? null : m.convert(p.type, around.generic),
      ),
      as:
        p.type.name === "auto" || p.type.name === "var" ? null : m.convert(p.type, around.generic),
      ref: p.type.ref || p.type.move,
      init: p.init ? this.value(p.init, scope, around) : null,
      name: p.name,
    }));
    const names = this.visible(inner, inside);
    const before = this.refReturns;
    this.refReturns = e.returnsRef;
    const outerUsed = this.used;
    const used = new Set<number>();
    this.used = used;
    const body = this.stmts(e.body, inner, inside);
    this.used = outerUsed;
    if (outerUsed) for (const slot of used) outerUsed.add(slot);
    this.refReturns = before;
    const { copies } = e;
    const copied = copies === "all" ? null : copies.map((name) => scope.find(name)?.slot ?? -1);
    return (f) => {
      // What it can see is taken when it's made: the places themselves, or copies of them.
      const seen = f.cells.slice();
      if (copies === "all")
        seen.forEach((ref, i) => {
          if (ref && used.has(i)) seen[i] = new Cell(this.quietCopy(ref.v), ref.as ?? null);
        });
      else
        for (const slot of copied ?? []) {
          const ref = seen[slot];
          if (ref) seen[slot] = new Cell(m.copy(ref.v), ref.as ?? null);
        }
      for (const o of own) seen[o.slot] = new Cell(o.init.run(f));
      const { self } = f;
      const live = copies === "all" ? null : f.cells;
      return new Fn(
        "lambda",
        (given, refs) => {
          const cells = seen.slice();
          // A lambda that calls itself is stored after it was made.
          if (live)
            for (let i = 0; i < live.length; i++)
              if (!cells[i] && live[i]) cells[i] = live[i] as Ref;
          const frame: Frame = {
            cells,
            self,
            owned: [],
            ret: undefined,
            label: "",
            names,
            pending: null,
          };
          params.forEach((p, i) => {
            const v = i < given.length ? given[i] : p.init ? p.init(f) : undefined;
            const ref = refs?.[i];
            cells[p.slot] = p.ref
              ? (ref ?? new Cell(v))
              : new Cell(p.as ? p.as(ref ? m.copy(v) : v) : ref ? m.copy(v) : v, p.as);
          });
          if (m.recording && m.quiet === 0 && e.body.k === "block") {
            frame.label = `lambda(${given
              .slice(0, params.length)
              .map((v) => m.brief(v))
              .join(", ")})`;
            const caller = m.stack.at(-1);
            if (caller?.pending && !caller.pending.told) {
              caller.pending.told = true;
              m.record(
                caller,
                caller.pending.line,
                `This line calls the lambda with ${given.map((v) => m.brief(v)).join(", ") || "nothing"}.`,
              );
            }
          }
          const expression = e.body.k !== "block";
          if (expression) m.quiet += 1;
          m.stack.push(frame);
          if (m.stack.length > 2600)
            throw new MiniRuntimeError(
              "This lambda calls itself too many times: the call stack is full.",
              e.line,
              "StackOverflowError",
            );
          const line = m.line;
          try {
            body(frame);
          } finally {
            m.stack.pop();
            if (expression) m.quiet -= 1;
          }
          m.line = line;
          return e.returnsRef ? frame.ret : m.unref(frame.ret);
        },
        params.length,
      );
    };
  }
  private quietCopy(v: Value): Value {
    if (v instanceof Pointer && v.owners?.unique) return v;
    return this.m.copy(v);
  }

  private methodRef(e: Extract<Expr, { k: "methodRef" }>, scope: Scope, around: Around): Run {
    const { m } = this;
    const { name } = e;
    const typeName =
      e.type?.name ??
      (e.e?.k === "name" && !scope.find(e.e.name) && /^[A-Z]/.test(e.e.name) ? e.e.name : null);
    if (name === "new") {
      const type = e.type ?? plainType(typeName ?? "");
      if (type.dims > 0)
        return () =>
          new Fn("new", ([n]) => {
            const s = new Seq(
              Array.from({ length: num(n) }, m.maker({ ...type, dims: type.dims - 1 })),
              "array",
            );
            return s;
          });
      const cls = m.classes.get(type.name);
      return (f) =>
        new Fn("new", (args) =>
          cls
            ? this.construct(
                cls,
                args.map((v) => ({ v, r: null })),
                f,
              )
            : m.lib.make(
                type,
                args.map((v) => ({ v, r: null })),
                false,
              ),
        );
    }
    if (typeName) {
      const cls = m.classes.get(typeName);
      return () =>
        new Fn(name, (args) => {
          const given = args.map((v): Arg => ({ v, r: null }));
          if (cls && this.declared(cls, name).some((d) => d.fixed))
            return m.invoke(m.choose(m.candidates(cls, name, given.length), given), null, given);
          const lib = cls ? undefined : m.lib.scoped(plainType(typeName), name);
          if (typeof lib === "function") return lib(given);
          const [first, ...rest] = given as [Arg, ...Arg[]];
          return this.onValue(first.v, name, rest);
        });
    }
    const code =
      e.e?.k === "this" || e.e?.k === "super"
        ? (f: Frame) => f.self
        : this.value(e.e as Expr, scope, around);
    return (f) => {
      const on = code(f);
      return new Fn(name, (args) =>
        this.onValue(
          on,
          name,
          args.map((v) => ({ v, r: null })),
        ),
      );
    };
  }
  private onValue(on: Value, name: string, args: Arg[]): Value {
    if (on instanceof Obj && on.cls instanceof Cls && on.cls.hasMethod(name))
      return this.m.callMethod(on, name, args);
    return this.m.lib.method({ v: on, r: null }, name, args);
  }

  /** Compiles functions knowing whether they return places. Called for each function's body. */
  within<T>(decl: FnDecl, run: () => T): T {
    const type = this.returnType;
    const ref = this.refReturns;
    this.returnType = decl.returns;
    this.refReturns = decl.returns.ref;
    try {
      return run();
    } finally {
      this.returnType = type;
      this.refReturns = ref;
    }
  }
}

/** Library calls whose result is a place that can be assigned to. */
const LENDS = new Set([
  "front",
  "back",
  "top",
  "at",
  "first",
  "second",
  "get",
  "value",
  "max",
  "min",
  "data",
  "swap",
]);
