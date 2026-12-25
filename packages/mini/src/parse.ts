import {
  MiniSyntaxError,
  plainType,
  type Access,
  type ClassDecl,
  type Declarator,
  type Expr,
  type FieldDecl,
  type FnDecl,
  type MiniLanguage,
  type Param,
  type Program,
  type Stmt,
  type TypeNode,
} from "./ast.js";
import { lex, type Token } from "./lex.js";

const NUMBERS = [
  "int",
  "long",
  "short",
  "char",
  "bool",
  "float",
  "double",
  "void",
  "unsigned",
  "signed",
  "size_t",
];
const CPP_TYPES = new Set([
  ...NUMBERS,
  ..."auto string wstring string_view vector array deque list forward_list map set multimap multiset unordered_map unordered_set stack queue priority_queue pair tuple optional function bitset thread mutex recursive_mutex shared_mutex lock_guard unique_lock scoped_lock shared_lock atomic atomic_int condition_variable unique_ptr shared_ptr weak_ptr stringstream istringstream ostringstream initializer_list greater less ostream istream exception runtime_error logic_error invalid_argument out_of_range overflow_error domain_error length_error bad_alloc bad_cast ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t uintptr_t FILE chrono pthread_t pthread_mutex_t sem_t span variant any type_index ofstream ifstream fstream".split(
    " ",
  ),
]);
const JAVA_TYPES = new Set([
  "int",
  "long",
  "short",
  "byte",
  "char",
  "boolean",
  "float",
  "double",
  "void",
  "var",
]);
const MODIFIERS = new Set([
  "public",
  "private",
  "protected",
  "static",
  "final",
  "abstract",
  "native",
  "synchronized",
  "transient",
  "volatile",
  "strictfp",
  "default",
  "sealed",
  "non",
]);
const CPP_MARKS = new Set([
  "static",
  "const",
  "constexpr",
  "inline",
  "virtual",
  "explicit",
  "friend",
  "extern",
  "register",
  "volatile",
  "mutable",
  "thread_local",
  "consteval",
  "constinit",
  "typename",
]);
const ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);
const POWER: Record<string, number> = {
  "||": 1,
  "&&": 2,
  "|": 3,
  "^": 4,
  "&": 5,
  "==": 6,
  "!=": 6,
  "<": 7,
  ">": 7,
  "<=": 7,
  ">=": 7,
  "<=>": 8,
  "<<": 9,
  ">>": 9,
  ">>>": 9,
  "+": 10,
  "-": 10,
  "*": 11,
  "/": 11,
  "%": 11,
};

/** Reads a program into a tree. Throws a MiniSyntaxError with the line when it can't. */
/** `known` names types that another part of the program made. */
export function parse(code: string, language: MiniLanguage, known: string[] = []): Program {
  const tokens = lex(code, language);
  return new Parser(language === "java" ? shortNames(tokens) : tokens, language, known).program();
}

/** `java.util.List` is `List`: the library knows its classes by their own names. */
function shortNames(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] as Token;
    const before = tokens[i - 1]?.text ?? "";
    if (
      token.k === "name" &&
      /^javax?$/.test(token.text) &&
      !/^(import|static|package|\.)$/.test(before)
    ) {
      let at = i;
      while (tokens[at + 1]?.text === "." && /^[a-z]\w*$/.test(tokens[at]?.text ?? "")) at += 2;
      if (at > i && /^[A-Z]/.test(tokens[at]?.text ?? "")) {
        i = at - 1;
        continue;
      }
    }
    out.push(token);
  }
  return out;
}

class Parser {
  private at = 0;
  private readonly java: boolean;
  /** Reading what stands after `case`, where an arrow belongs to the case. */
  private inCase = false;
  /** Names that are types in this program: its classes, aliases and template parameters. */
  private readonly types: Set<string>;
  private readonly aliases = new Map<string, TypeNode>();

  constructor(
    private readonly tokens: Token[],
    private readonly language: MiniLanguage,
    known: string[],
  ) {
    this.java = language === "java";
    this.types = new Set([...(this.java ? JAVA_TYPES : CPP_TYPES), ...known]);
    tokens.forEach((token, i) => {
      const next = tokens[i + 1];
      if (token.k !== "name" || next?.k !== "name") return;
      if (/^(class|struct|enum|interface|record|union|typename)$/.test(token.text)) {
        if (next.text === "class") this.types.add(tokens[i + 2]?.text ?? "");
        else this.types.add(next.text);
      }
      if (token.text === "using" && tokens[i + 2]?.text === "=") this.types.add(next.text);
      if (token.text === "typedef") {
        let j = i + 1;
        while (tokens[j] && tokens[j]?.text !== ";") {
          if (tokens[j]?.text === "{") j = this.close(j);
          j += 1;
        }
        const name = tokens[j - 1];
        if (name?.k === "name") this.types.add(name.text);
      }
    });
  }

  /* ---------------------------------------------------------------------- Small helpers */

  private get now(): Token {
    return this.tokens[this.at] as Token;
  }
  private peek(by = 1): Token {
    return this.tokens[Math.min(this.at + by, this.tokens.length - 1)] as Token;
  }
  private is(text: string, by = 0): boolean {
    const token = this.peek(by);
    return token.text === text && (token.k === "op" || token.k === "name");
  }
  private take(text: string): boolean {
    if (!this.is(text)) return false;
    this.at += 1;
    return true;
  }
  private fail(what: string, line = this.now.line): never {
    throw new MiniSyntaxError(what, line);
  }
  private need(text: string): void {
    if (this.take(text)) return;
    // A missing ; belongs to the line before, where it should have been.
    const before = this.tokens[this.at - 1];
    const line = text === ";" && before ? before.line : this.now.line;
    const found = this.now.k === "end" ? "the end of the code" : `“${this.now.text}”`;
    this.fail(
      `“${text}” is missing${text === ";" ? " at the end of this line" : ` before ${found}`}.`,
      line,
    );
  }
  private name(what = "a name"): string {
    const token = this.now;
    if (token.k !== "name") this.fail(`Here should be ${what}, but there is “${token.text}”.`);
    this.at += 1;
    return token.text;
  }
  private close(from: number): number {
    const pairs: Record<string, string> = { "{": "}", "(": ")", "[": "]" };
    const open = this.tokens[from]?.text ?? "";
    const end = pairs[open];
    let depth = 0;
    for (let i = from; i < this.tokens.length; i++) {
      const token = this.tokens[i] as Token;
      if (token.k !== "op") continue;
      if (token.text === open) depth += 1;
      else if (token.text === end && --depth === 0) return i;
    }
    this.fail(`This “${open}” is never closed.`, this.tokens[from]?.line);
  }
  /** Tries to read something; goes back when it isn't that. */
  private maybe<T>(read: () => T | null): T | null {
    const from = this.at;
    try {
      const found = read();
      if (found !== null) return found;
    } catch (error) {
      if (!(error instanceof MiniSyntaxError)) throw error;
    }
    this.at = from;
    return null;
  }

  /* ------------------------------------------------------------------------------ Types */

  private type(): TypeNode {
    let constant = false;
    while (
      this.is("const") ||
      this.is("constexpr") ||
      this.is("final") ||
      this.is("typename") ||
      this.is("volatile") ||
      this.is("struct") ||
      this.is("mutable")
    ) {
      if (this.is("const") || this.is("constexpr")) constant = true;
      this.at += 1;
    }
    while (this.now.text.startsWith("@") && this.java) this.annotation();
    let name = this.name("a type");
    if (!this.java && /^(unsigned|signed|long|short)$/.test(name)) {
      const words = [name];
      while (
        /^(unsigned|signed|long|short|int|char|double)$/.test(this.now.text) &&
        this.now.k === "name"
      )
        words.push(this.name());
      const unsigned = words.includes("unsigned");
      if (words.includes("double")) name = "double";
      else if (words.includes("char")) name = unsigned ? "uint8_t" : "char";
      else if (words.includes("long")) name = unsigned ? "uint64_t" : "int64_t";
      else if (words.includes("short")) name = unsigned ? "uint16_t" : "int16_t";
      else name = unsigned ? "uint32_t" : "int";
    } else if (!this.java) {
      // std:: says nothing here; Outer::Inner is known by its last name.
      while (this.is("::") && this.peek().k === "name" && this.types.has(this.peek().text)) {
        this.at += 1;
        name = this.name();
      }
    } else {
      while (this.is(".") && this.peek().k === "name" && /^[A-Z]/.test(this.peek().text)) {
        this.at += 1;
        name = this.name();
      }
    }
    const type = plainType(name);
    if (this.is("<")) {
      this.at += 1;
      while (!this.is(">")) {
        if (this.is("?")) {
          this.at += 1;
          if (this.take("extends") || this.take("super")) type.args.push(this.type());
          else type.args.push(plainType("Object"));
        } else if (!this.java && !this.startsType()) {
          // array<int, 5>: a number among the types is kept as its text.
          const e = this.binary(8);
          type.args.push({ ...plainType("#"), args: [], dims: this.constant(e) });
        } else {
          const inner = this.type();
          // function<int(int, int)>
          if (this.is("(")) this.at = this.close(this.at) + 1;
          type.args.push(inner);
        }
        while (this.java && this.take("&")) this.type();
        if (!this.take(",") && !this.is(">")) this.fail("A “>” is missing after this type.");
      }
      this.at += 1;
      // map<…>::iterator
      while (!this.java && this.is("::") && this.peek().k === "name") {
        this.at += 1;
        const part = this.name();
        type.name = /iterator$/.test(part) ? "auto" : part;
      }
    }
    if (this.java) {
      while (this.is("[") && this.is("]", 1)) {
        this.at += 2;
        type.dims += 1;
      }
    } else {
      for (;;) {
        if (this.is("const")) {
          if (type.ptr === 0) constant = true;
          this.at += 1;
        } else if (this.is("*")) {
          this.at += 1;
          type.ptr += 1;
        } else if (this.is("&")) {
          this.at += 1;
          type.ref = true;
        } else if (this.is("&&")) {
          this.at += 1;
          type.move = true;
        } else break;
      }
    }
    type.constant = constant;
    return this.known(type);
  }
  private known(type: TypeNode): TypeNode {
    const alias = this.aliases.get(type.name);
    if (!alias || type.args.length > 0) return type;
    return {
      ...alias,
      ptr: alias.ptr + type.ptr,
      ref: alias.ref || type.ref,
      move: type.move,
      constant: alias.constant || type.constant,
    };
  }
  private constant(e: Expr): number {
    if (e.k === "lit" && typeof e.value === "number") return e.value;
    return -1;
  }
  private startsType(): boolean {
    const token = this.now;
    if (token.k !== "name") return false;
    if (
      /^(const|typename|struct|constexpr|final|unsigned|signed|volatile|mutable)$/.test(token.text)
    )
      return true;
    if (token.text === "std" && this.is("::", 1))
      return this.types.has(this.peek(2).text) || this.is("chrono", 2);
    if (this.types.has(token.text)) return true;
    return this.java && /^[A-Z]/.test(token.text);
  }
  private annotation() {
    this.at += 1;
    while (this.take(".")) this.at += 1;
    if (this.is("(")) this.at = this.close(this.at) + 1;
  }
  private generics(): string[] {
    const names: string[] = [];
    if (!this.take("<")) return names;
    while (!this.is(">")) {
      const name = this.name();
      names.push(name);
      this.types.add(name);
      if (this.take("extends"))
        do this.type();
        while (this.take("&"));
      this.take(",");
    }
    this.at += 1;
    return names;
  }

  /* ---------------------------------------------------------------------- The whole file */

  program(): Program {
    const program: Program = {
      language: this.language,
      classes: [],
      functions: [],
      globals: [],
      aliases: this.aliases,
    };
    while (this.now.k !== "end") {
      if (this.take(";")) continue;
      if (this.java) this.javaTop(program);
      else this.cppTop(program);
    }
    return program;
  }

  private javaTop(program: Program) {
    if (this.is("import") || this.is("package")) {
      while (!this.take(";")) this.at += 1;
      return;
    }
    const marks = this.marks();
    if (this.isClass()) program.classes.push(this.javaClass(marks));
    else {
      // Java without a class around it, as in lessons: loose methods and statements.
      this.member(marks, program);
    }
  }
  /** Loose Java: a method or a statement outside any class. */
  private member(marks: Set<string>, program: Program) {
    const generic = this.is("<") ? this.generics() : [];
    const line = this.now.line;
    const method = this.maybe(() => {
      const returns = this.type();
      const name = this.name();
      if (!this.is("(")) return null;
      const params = this.params();
      if (this.take("throws"))
        do this.type();
        while (this.take(","));
      return this.is("{") ? { returns, name, params } : null;
    });
    if (method) {
      program.functions.push(
        this.fn({ ...method, line, body: this.block(), generic, marks: [...marks] }),
      );
      return;
    }
    program.globals.push(this.statement());
  }

  private cppTop(program: Program) {
    const line = this.now.line;
    if (this.take("using")) {
      if (this.take("namespace")) {
        while (!this.take(";")) this.at += 1;
        return;
      }
      if (this.is("=", 1)) this.alias();
      else while (!this.take(";")) this.at += 1;
      return;
    }
    if (this.take("typedef")) return this.typedef(program.classes);
    if (this.is("namespace")) {
      this.at += 1;
      while (!this.is("{")) this.at += 1;
      this.at += 1;
      while (!this.take("}")) {
        if (this.now.k === "end") this.fail("This namespace is never closed.", line);
        if (!this.take(";")) this.cppTop(program);
      }
      return;
    }
    if (this.is("extern") && this.peek().k === "string") {
      this.at += 2;
      this.take("{");
      return;
    }
    const generic = this.template();
    if (this.isClass()) {
      const made = this.cppClass(generic);
      program.classes.push(made);
      if (!this.is(";")) program.globals.push(...this.rest(plainType(made.name), line));
      else this.at += 1;
      return;
    }
    const marks = this.marks();
    // Foo::Foo(int x) : …   and   Foo::~Foo()
    const owner = this.maybe(() => {
      const name = this.name();
      if (this.is("<")) {
        this.at += 1;
        while (!this.take(">")) this.at += 1;
      }
      if (!this.is("::")) return null;
      this.at += 1;
      if (this.is("~")) {
        this.at += 2;
        return { name, ctor: false };
      }
      if (!this.is(name)) return null;
      this.at += 1;
      return this.is("(") ? { name, ctor: true } : null;
    });
    if (owner) {
      const home = this.home(program, owner.name, line);
      const params = this.params();
      const inits = this.inits();
      const made = this.fn({
        name: owner.name,
        line,
        params,
        body: this.block(),
        inits,
        marks: [...marks],
      });
      if (!owner.ctor) home.dtor = made;
      else {
        const at = home.ctors.findIndex((c) => !c.body && c.params.length === params.length);
        if (at >= 0) {
          made.params.forEach((p, i) => (p.init ??= home.ctors[at]?.params[i]?.init ?? null));
          home.ctors[at] = made;
        } else home.ctors.push(made);
      }
      return;
    }
    const type = this.type();
    // int Foo::area() const { … }   and   int Foo::count = 0;
    if (this.now.k === "name" && !this.is("operator") && (this.is("::", 1) || this.is("<", 1))) {
      const outside = this.maybe(() => {
        const name = this.name();
        if (this.take("<")) while (!this.take(">")) this.at += 1;
        return this.take("::") ? name : null;
      });
      if (outside) {
        const home = this.home(program, outside, line);
        const name = this.fnName();
        if (this.is("(")) {
          const params = this.params();
          const after = this.after();
          const made = this.fn({
            name,
            line,
            params,
            returns: type,
            body: this.block(),
            marks: [...marks, ...after],
          });
          const at = home.methods.findIndex(
            (m) => m.name === name && !m.body && m.params.length === params.length,
          );
          const declared = home.methods[at];
          if (declared) {
            made.fixed = declared.fixed;
            made.virtual = declared.virtual;
            made.access = declared.access;
            made.params.forEach((p, i) => (p.init ??= declared.params[i]?.init ?? null));
            home.methods[at] = made;
          } else home.methods.push(made);
          return;
        }
        const field = home.fields.find((f) => f.name === name);
        const given = this.declarator(type, name);
        if (field) {
          field.init = given.init;
          field.args = given.args;
          field.sizes = given.sizes;
        }
        this.need(";");
        return;
      }
    }
    if (this.is("operator") || (this.now.k === "name" && this.is("(", 1))) {
      const made = this.maybe(() => {
        const name = this.fnName();
        const params = this.params();
        const after = this.after();
        if (this.is("{") || this.is(";")) return { name, params, after };
        return null;
      });
      if (made) {
        const body = this.take(";") ? null : this.block();
        if (body)
          program.functions.push(
            this.fn({
              name: made.name,
              params: made.params,
              line,
              returns: type,
              body,
              generic,
              marks: [...marks, ...made.after],
            }),
          );
        return;
      }
    }
    program.globals.push(...this.rest(type, line, marks.has("static")));
  }
  private home(program: Program, name: string, line: number): ClassDecl {
    const find = (list: ClassDecl[]): ClassDecl | undefined => {
      for (const c of list) {
        const found = c.name === name ? c : find(c.inner);
        if (found) return found;
      }
      return undefined;
    };
    return find(program.classes) ?? this.fail(`There is no class “${name}” above this line.`, line);
  }
  private fnName(): string {
    if (!this.take("operator")) return this.name("a function's name");
    if (this.is("(") && this.is(")", 1)) {
      this.at += 2;
      return "operator()";
    }
    if (this.is("[")) {
      this.at += 2;
      return "operator[]";
    }
    if (this.now.k === "name") {
      // operator bool()
      const type = this.type();
      return `operator ${type.name}`;
    }
    let text = this.now.text;
    this.at += 1;
    while (this.now.k === "op" && !this.is("(") && !this.now.gap) {
      text += this.now.text;
      this.at += 1;
    }
    return `operator${text}`;
  }
  private alias() {
    const name = this.name();
    this.need("=");
    const type = this.type();
    if (this.is("(")) this.at = this.close(this.at) + 1;
    this.aliases.set(name, type);
    this.types.add(name);
    this.need(";");
  }
  private typedef(classes: ClassDecl[]) {
    let type: TypeNode;
    if (this.isClass()) {
      // typedef struct { … } Node;   typedef struct Node { … } Node;
      const c = this.cppClass([]);
      while (this.take("*"));
      const name = this.name();
      if (!c.name) c.name = name;
      classes.push(c);
      if (name !== c.name) this.aliases.set(name, plainType(c.name));
      this.types.add(name);
      this.need(";");
      return;
    }
    type = this.type();
    if (this.is("(")) {
      // typedef int (*Compare)(int, int);
      this.at += 2;
      const name = this.name();
      this.need(")");
      this.at = this.close(this.at) + 1;
      this.aliases.set(name, plainType("function"));
      this.need(";");
      return;
    }
    const name = this.name();
    this.aliases.set(name, type);
    this.need(";");
  }
  private template(): string[] {
    const names: string[] = [];
    while (this.take("template")) {
      if (!this.take("<")) break;
      while (!this.is(">")) {
        if (this.take("typename") || this.take("class")) {
          while (this.is("...")) this.at += 1;
          const name = this.name();
          names.push(name);
          this.types.add(name);
          if (this.take("=")) this.type();
        } else {
          this.type();
          names.push(this.name());
          if (this.take("=")) this.binary(8);
        }
        this.take(",");
      }
      this.at += 1;
    }
    return names;
  }
  private marks(): Set<string> {
    const marks = new Set<string>();
    for (;;) {
      if (this.java && this.now.text.startsWith("@") && !this.is("@interface")) this.annotation();
      else if (this.java && this.is("non") && this.is("-", 1)) this.at += 3;
      else if (
        this.now.k === "name" &&
        (this.java ? MODIFIERS : CPP_MARKS).has(this.now.text) &&
        !(this.is("const") || this.is("constexpr") || this.is("typename")) &&
        !(this.java && this.is("default") && (this.is(":", 1) || this.is("->", 1))) &&
        !(this.java && this.is("synchronized") && this.is("(", 1))
      ) {
        marks.add(this.now.text);
        this.at += 1;
      } else return marks;
    }
  }
  private isClass(): boolean {
    if (this.now.k !== "name") return false;
    if (this.java) {
      if (/^(class|interface|enum)$/.test(this.now.text)) return true;
      return this.is("record") && this.peek().k === "name" && (this.is("(", 2) || this.is("<", 2));
    }
    if (!/^(class|struct|enum|union)$/.test(this.now.text)) return false;
    for (let i = this.at + 1; i < this.tokens.length; i++) {
      const text = this.tokens[i]?.text ?? "";
      if (text === "{" || text === ";") return text === "{" || i === this.at + 2;
      if (text === "(" || text === "=" || text === "*") return false;
    }
    return false;
  }

  /* ---------------------------------------------------------------------------- Classes */

  private emptyClass(name: string, kind: ClassDecl["kind"], line: number): ClassDecl {
    return {
      line,
      name,
      kind,
      bases: [],
      fields: [],
      methods: [],
      ctors: [],
      dtor: null,
      inner: [],
      blocks: [],
      values: [],
      record: [],
      fixed: false,
      abstract: false,
      generic: [],
    };
  }
  private fn(part: Partial<FnDecl> & Pick<FnDecl, "name" | "line" | "params" | "body">): FnDecl {
    return {
      returns: plainType("void"),
      fixed: part.marks?.includes("static") ?? false,
      virtual: part.marks?.some((m) => /^(virtual|override|final)$/.test(m)) ?? false,
      marks: [],
      inits: [],
      access: "public",
      generic: [],
      ...part,
    };
  }

  private cppClass(generic: string[]): ClassDecl {
    const line = this.now.line;
    const kind = this.name() as ClassDecl["kind"];
    if (kind === "enum" && (this.is("class") || this.is("struct"))) this.at += 1;
    const c = this.emptyClass(this.now.k === "name" ? this.name() : "", kind, line);
    c.generic = generic;
    if (this.is("<")) while (!this.take(">")) this.at += 1;
    this.types.add(c.name);
    this.take("final");
    if (this.take(":")) {
      if (kind === "enum") this.type();
      else
        do {
          while (/^(public|private|protected|virtual)$/.test(this.now.text)) this.at += 1;
          c.bases.push(this.type());
        } while (this.take(","));
    }
    if (this.is(";")) return c;
    this.need("{");
    if (kind === "enum") {
      let next = 0;
      while (!this.take("}")) {
        const name = this.name();
        if (this.take("=")) next = this.number(this.expression());
        c.values.push({ name, args: [], body: null, at: next });
        next += 1;
        if (!this.take(",") && !this.is("}")) this.fail("A “,” is missing between these names.");
      }
      return c;
    }
    let access: Access = kind === "class" ? "private" : "public";
    while (!this.take("}")) {
      if (this.now.k === "end")
        this.fail(`The class “${c.name}” is never closed: “}” is missing.`, line);
      if (this.take(";")) continue;
      if (/^(public|private|protected)$/.test(this.now.text) && this.is(":", 1)) {
        access = this.now.text as Access;
        this.at += 2;
        continue;
      }
      if (this.is("using")) {
        this.at += 1;
        if (this.is("=", 1)) this.alias();
        else while (!this.take(";")) this.at += 1;
        continue;
      }
      if (this.take("typedef")) {
        this.typedef(c.inner);
        continue;
      }
      this.cppMember(c, access);
    }
    return c;
  }
  private number(e: Expr): number {
    if (e.k === "lit") return Number(e.value);
    if (e.k === "unary" && e.op === "-") return -this.number(e.e);
    if (e.k === "binary" && e.op === "<<") return this.number(e.a) << this.number(e.b);
    return 0;
  }
  private cppMember(c: ClassDecl, access: Access) {
    const line = this.now.line;
    const generic = this.template();
    if (this.is("friend")) {
      this.at += 1;
      if (this.is("class") || this.is("struct")) {
        while (!this.take(";")) this.at += 1;
        return;
      }
      const type = this.type();
      const name = this.fnName();
      const params = this.params();
      this.after();
      if (this.is("{"))
        c.methods.push(
          this.fn({
            name,
            line,
            params,
            returns: type,
            body: this.block(),
            fixed: true,
            marks: ["friend"],
            generic,
          }),
        );
      else this.need(";");
      return;
    }
    if (this.isClass()) {
      const inner = this.cppClass(generic);
      c.inner.push(inner);
      if (!this.is(";"))
        for (const s of this.rest(plainType(inner.name), line))
          if (s.k === "decl")
            c.fields.push(...s.list.map((d) => ({ ...d, line, fixed: false, access })));
          else this.fail("This isn't a member.");
      else this.at += 1;
      return;
    }
    const marks = this.marks();
    if (this.is("~")) {
      this.at += 2;
      this.params();
      marks.forEach((m) => void m);
      const after = this.after();
      if (this.take(";")) {
        c.dtor = this.fn({
          name: c.name,
          line,
          params: [],
          body: after.includes("default") ? { k: "block", line, body: [] } : null,
          marks: [...marks],
        });
      } else
        c.dtor = this.fn({ name: c.name, line, params: [], body: this.block(), marks: [...marks] });
      c.dtor.access = access;
      return;
    }
    if (this.is(c.name) && this.is("(", 1)) {
      this.at += 1;
      const params = this.params();
      const after = this.after();
      const inits = this.inits();
      const body = this.take(";") ? null : this.block();
      c.ctors.push(
        this.fn({
          name: c.name,
          line,
          params,
          body,
          inits,
          access,
          marks: [...marks, ...after],
          generic,
        }),
      );
      return;
    }
    const type: TypeNode = this.is("operator") ? plainType("auto") : this.type();
    if (this.is("operator") || (this.now.k === "name" && this.is("(", 1))) {
      const name = this.fnName();
      const params = this.params();
      const after = this.after();
      const body = this.take(";") ? null : this.block();
      c.methods.push(
        this.fn({
          name,
          line,
          params,
          returns: type,
          body,
          access,
          marks: [...marks, ...after],
          generic,
        }),
      );
      if (after.includes("= 0")) c.abstract = true;
      return;
    }
    do {
      while (this.take("*")) type.ptr += 1;
      const d = this.declarator({ ...type }, this.name("a member's name"));
      if (this.take(":")) this.expression();
      c.fields.push({ ...d, line, fixed: marks.has("static"), access });
    } while (this.take(","));
    this.need(";");
  }
  /** What stands after a function's parameters: const, override, noexcept, -> T, = 0. */
  private after(): string[] {
    const marks: string[] = [];
    for (;;) {
      if (
        /^(const|override|final|noexcept|volatile|mutable)$/.test(this.now.text) &&
        this.now.k === "name"
      ) {
        marks.push(this.now.text);
        this.at += 1;
        if (this.is("(")) this.at = this.close(this.at) + 1;
      } else if (this.is("&") || this.is("&&")) this.at += 1;
      else if (this.take("->")) this.type();
      else if (
        this.is("=") &&
        (this.is("default", 1) || this.is("delete", 1) || this.peek().text === "0")
      ) {
        marks.push(this.peek().text === "0" ? "= 0" : this.peek().text);
        this.at += 2;
      } else return marks;
    }
  }
  private inits(): FnDecl["inits"] {
    const list: FnDecl["inits"] = [];
    if (!this.take(":")) return list;
    do {
      const name = this.name();
      if (this.is("<")) while (!this.take(">")) this.at += 1;
      const braces = this.is("{");
      this.at += 1;
      list.push({ name, args: this.args(braces ? "}" : ")"), braces });
    } while (this.take(","));
    return list;
  }

  private javaClass(marks: Set<string>): ClassDecl {
    const line = this.now.line;
    const kind = this.name() as ClassDecl["kind"];
    const c = this.emptyClass(this.name("a class name"), kind, line);
    c.fixed = marks.has("static") || kind !== "class";
    c.abstract = marks.has("abstract") || kind === "interface";
    this.types.add(c.name);
    c.generic = this.generics();
    if (kind === "record") c.record = this.params();
    while (this.is("extends") || this.is("implements") || this.is("permits")) {
      const keep = !this.is("permits");
      this.at += 1;
      do {
        const base = this.type();
        if (keep) c.bases.push(base);
      } while (this.take(","));
    }
    this.javaBody(c);
    return c;
  }
  private javaBody(c: ClassDecl) {
    const line = this.now.line;
    this.need("{");
    if (c.kind === "enum") {
      while (this.now.k === "name" && !this.is(";")) {
        const name = this.name();
        const args = this.take("(") ? this.args(")") : [];
        let body: ClassDecl | null = null;
        if (this.is("{")) {
          body = this.emptyClass(c.name, "class", this.now.line);
          this.javaBody(body);
        }
        c.values.push({ name, args, body, at: null });
        if (!this.take(",")) break;
      }
      this.take(";");
    }
    while (!this.take("}")) {
      if (this.now.k === "end")
        this.fail(`The class “${c.name}” is never closed: “}” is missing.`, line);
      if (this.take(";")) continue;
      if (this.is("{")) {
        c.blocks.push({ body: this.block(), fixed: false });
        continue;
      }
      if (this.is("static") && this.is("{", 1)) {
        this.at += 1;
        c.blocks.push({ body: this.block(), fixed: true });
        continue;
      }
      const at = this.now.line;
      const marks = this.marks();
      const access =
        (["public", "private", "protected"] as const).find((m) => marks.has(m)) ??
        (c.kind === "interface" ? "public" : "package");
      if (this.isClass()) {
        c.inner.push(this.javaClass(marks));
        continue;
      }
      const generic = this.is("<") ? this.generics() : [];
      if (this.is(c.name) && (this.is("(", 1) || (c.kind === "record" && this.is("{", 1)))) {
        this.at += 1;
        const short = this.is("{");
        const params = short ? c.record.map((p) => ({ ...p })) : this.params();
        this.throwsPart();
        c.ctors.push(
          this.fn({
            name: c.name,
            line: at,
            params,
            body: this.block(),
            access,
            marks: [...marks, ...(short ? ["compact"] : [])],
          }),
        );
        continue;
      }
      const type = this.type();
      const name = this.name("a member's name");
      if (this.is("(")) {
        const params = this.params();
        this.throwsPart();
        const body = this.take(";") ? null : this.block();
        c.methods.push(
          this.fn({
            name,
            line: at,
            params,
            returns: type,
            body,
            access,
            virtual: !marks.has("static"),
            marks: [...marks],
            generic,
          }),
        );
        continue;
      }
      const field = (n: string): FieldDecl => ({
        ...this.declarator({ ...type }, n),
        line: at,
        fixed: marks.has("static") || c.kind === "interface",
        access,
      });
      c.fields.push(field(name));
      while (this.take(",")) c.fields.push(field(this.name()));
      this.need(";");
    }
  }
  private throwsPart() {
    if (this.take("throws"))
      do this.type();
      while (this.take(","));
  }

  private params(): Param[] {
    const list: Param[] = [];
    this.need("(");
    if (this.is("void") && this.is(")", 1)) this.at += 1;
    while (!this.take(")")) {
      if (this.now.k === "end") this.fail("The “)” after these parameters is missing.");
      if (this.take("...")) continue;
      const marks = this.java ? this.marks() : null;
      void marks;
      const type = this.type();
      const rest = this.take("...");
      if (rest) type.dims += 1;
      let name = "";
      if (this.is("(") && this.is("*", 1)) {
        // int (*compare)(int, int)
        this.at += 2;
        name = this.name();
        this.need(")");
        this.at = this.close(this.at) + 1;
        type.name = "function";
        type.args = [];
        type.ptr = 0;
      } else if (this.now.k === "name") name = this.name();
      while (this.is("[")) {
        this.at = this.close(this.at) + 1;
        if (this.java) type.dims += 1;
        else type.ptr += 1;
      }
      const init = this.take("=") ? this.expression() : null;
      list.push({ type, name, init, ...(rest ? { rest } : {}) });
      if (!this.take(",") && !this.is(")"))
        this.fail(`A “,” or “)” is missing before “${this.now.text}”.`);
    }
    return list;
  }

  /* ------------------------------------------------------------------------- Statements */

  private block(): Stmt {
    const line = this.now.line;
    this.need("{");
    const body: Stmt[] = [];
    while (!this.take("}")) {
      if (this.now.k === "end") this.fail("This block is never closed: a “}” is missing.", line);
      body.push(this.statement());
    }
    return { k: "block", line, body };
  }

  private statement(): Stmt {
    const token = this.now;
    const line = token.line;
    if (token.k === "op") {
      if (token.text === "{") return this.block();
      if (this.take(";")) return { k: "empty", line };
    }
    if (token.k === "name") {
      const found = this.keyword(token.text, line);
      if (found) return found;
      if (this.java && this.is(":", 1) && !this.is("default")) {
        this.at += 2;
        return { k: "label", line, name: token.text, s: this.statement() };
      }
      const declared = this.declaration(line);
      if (declared) return declared;
    }
    const e = this.whole();
    this.need(";");
    return { k: "expr", line, e };
  }

  private keyword(word: string, line: number): Stmt | null {
    switch (word) {
      case "if": {
        this.at += 1;
        this.take("constexpr");
        this.need("(");
        let init: Stmt | null = null;
        if (!this.java) {
          init = this.maybe(() => {
            const s = this.declaration(line);
            return s && !this.is(")") ? s : null;
          });
          // if (Circle* c = find(…)) declares a name and tests it.
          const named = init ? null : this.maybe(() => this.named(line));
          if (named) init = named.init;
          if (named) {
            this.need(")");
            const a = this.statement();
            return {
              k: "if",
              line,
              init,
              test: named.test,
              a,
              b: this.take("else") ? this.statement() : null,
            };
          }
        }
        const test = this.condition();
        this.need(")");
        const a = this.statement();
        const b = this.take("else") ? this.statement() : null;
        return { k: "if", line, init, test, a, b };
      }
      case "while": {
        this.at += 1;
        this.need("(");
        const test = this.condition();
        this.need(")");
        return { k: "while", line, test, body: this.statement() };
      }
      case "do": {
        this.at += 1;
        const body = this.statement();
        const end = this.now.line;
        this.need("while");
        this.need("(");
        const test = this.whole();
        this.need(")");
        this.need(";");
        return { k: "do", line, body, test, end };
      }
      case "for":
        this.at += 1;
        return this.loop(line);
      case "return": {
        this.at += 1;
        const e = this.is(";") ? null : this.is("{") ? this.list() : this.whole();
        this.need(";");
        return { k: "return", line, e };
      }
      case "break":
      case "continue": {
        this.at += 1;
        const label = this.now.k === "name" ? this.name() : null;
        this.need(";");
        return { k: word, line, label };
      }
      case "yield":
        if (!this.java || this.is("=", 1)) return null;
        this.at += 1;
        {
          const e = this.expression();
          this.need(";");
          return { k: "yield", line, e };
        }
      case "switch": {
        const s = this.switchPart();
        if (this.java) this.take(";");
        return s;
      }
      case "throw": {
        this.at += 1;
        const e: Expr = this.is(";") ? { k: "lit", line, value: null } : this.expression();
        this.need(";");
        return { k: "expr", line, e: { k: "throw", line, e } };
      }
      case "try":
        return this.tryPart(line);
      case "synchronized":
        if (!this.is("(", 1)) return null;
        this.at += 1;
        this.need("(");
        this.expression();
        this.need(")");
        return this.block();
      case "assert": {
        if (!this.java) return null;
        while (!this.take(";")) this.at += 1;
        return { k: "empty", line };
      }
      case "using":
        this.at += 1;
        if (this.is("=", 1)) this.alias();
        else while (!this.take(";")) this.at += 1;
        return { k: "empty", line };
      case "typedef": {
        this.at += 1;
        const classes: ClassDecl[] = [];
        this.typedef(classes);
        return classes[0] ? { k: "class", line, c: classes[0] } : { k: "empty", line };
      }
      default:
    }
    const from = this.at;
    if (this.java) {
      const marks = this.marks();
      if (this.isClass()) {
        const c = this.javaClass(marks);
        return { k: "class", line, c };
      }
      this.at = from;
    } else if (this.isClass()) {
      const c = this.cppClass([]);
      if (this.take(";")) return { k: "class", line, c };
      const s: Stmt[] = [{ k: "class", line, c }, ...this.rest(plainType(c.name), line)];
      return { k: "block", line, body: s, plain: true };
    }
    return null;
  }
  private named(line: number): { init: Stmt; test: Expr } | null {
    if (!this.startsType()) return null;
    const type = this.type();
    const d = this.declarator(type, this.name());
    if (!d.init || !this.is(")")) return null;
    return {
      init: { k: "decl", line, list: [d], fixed: false },
      test: { k: "name", line, name: d.name },
    };
  }
  /** What stands in `if (…)` and `while (…)`: C++ also allows `if (auto p = f())`. */
  private condition(): Expr {
    return this.whole();
  }

  private loop(line: number): Stmt {
    this.need("(");
    const each = this.maybe((): { type: TypeNode; names: string[] } | null => {
      if (!this.startsType()) return null;
      const type = this.type();
      if (!this.java && this.is("[")) {
        this.at += 1;
        const names = [this.name()];
        while (this.take(",")) names.push(this.name());
        this.need("]");
        return this.take(":") ? { type, names } : null;
      }
      const name = this.name();
      return this.take(":") ? { type, names: [name] } : null;
    });
    if (each) {
      const of = this.is("{") ? this.list() : this.expression();
      this.need(")");
      return { k: "each", line, ...each, of, body: this.statement() };
    }
    let init: Stmt | null = null;
    if (!this.take(";")) {
      init = this.declaration(line);
      if (!init) {
        const list = [this.expression()];
        while (this.take(",")) list.push(this.expression());
        this.need(";");
        init = {
          k: "block",
          line,
          plain: true,
          body: list.map((e): Stmt => ({ k: "expr", line, e })),
        };
      }
    }
    const test = this.is(";") ? null : this.whole();
    this.need(";");
    const step: Expr[] = [];
    while (!this.is(")")) {
      step.push(this.expression());
      if (!this.take(",") && !this.is(")")) this.need(")");
    }
    this.need(")");
    return { k: "for", line, init, test, step, body: this.statement() };
  }

  private switchPart(): Extract<Stmt, { k: "switch" }> {
    const line = this.now.line;
    this.at += 1;
    this.need("(");
    const e = this.expression();
    this.need(")");
    this.need("{");
    const cases: Extract<Stmt, { k: "switch" }>["cases"] = [];
    while (!this.take("}")) {
      const tests: (Expr | null)[] = [];
      let arrow = false;
      while (this.is("case") || this.is("default")) {
        if (this.take("default")) tests.push(null);
        else {
          this.at += 1;
          this.inCase = true;
          do tests.push(this.expression());
          while (this.take(","));
          this.inCase = false;
        }
        if (this.take("->")) {
          arrow = true;
          break;
        }
        this.need(":");
      }
      if (tests.length === 0) this.fail("Here should be “case” or “default”.");
      const body: Stmt[] = [];
      if (arrow) {
        if (this.is("{")) body.push(this.block());
        else if (this.is("throw")) body.push(this.statement());
        else {
          const at = this.now.line;
          const value = this.expression();
          this.need(";");
          body.push({ k: "yield", line: at, e: value });
        }
      } else
        while (!this.is("case") && !this.is("default") && !this.is("}"))
          body.push(this.statement());
      cases.push({ tests, body, arrow });
    }
    return { k: "switch", line, e, cases };
  }

  private tryPart(line: number): Stmt {
    this.at += 1;
    const open: Declarator[] = [];
    if (this.take("("))
      while (!this.take(")")) {
        const type = this.type();
        open.push(this.declarator(type, this.name()));
        this.take(";");
      }
    const body = this.block();
    const catches: Extract<Stmt, { k: "try" }>["catches"] = [];
    while (this.take("catch")) {
      this.need("(");
      const types: TypeNode[] = [];
      let name: string | null = null;
      if (!this.take("...")) {
        this.take("final");
        do types.push(this.type());
        while (this.java && this.take("|"));
        if (this.now.k === "name") name = this.name();
      }
      this.need(")");
      catches.push({ types, name, body: this.block() });
    }
    const last = this.take("finally") ? this.block() : null;
    if (catches.length === 0 && !last && open.length === 0)
      this.fail("A “try” needs a “catch” after it.", line);
    return { k: "try", line, open, body, catches, last };
  }

  /** `int a = 1, b[3];` or null when this isn't a declaration. */
  private declaration(line: number): Stmt | null {
    const from = this.at;
    const marks = this.marks();
    const fixed = marks.has("static") && !this.java;
    if (!this.startsType()) {
      this.at = from;
      return null;
    }
    const type = this.maybe(() => {
      const found = this.type();
      if (this.is("[") && !this.java && found.name === "auto") return found;
      if (this.is("(") && this.is("*", 1) && !this.java) return found;
      if (this.now.k !== "name" || this.is("instanceof")) return null;
      const next = this.peek();
      const fits = next.k === "op" && /^(=|;|\(|\{|\[|,|:|\))$/.test(next.text);
      return fits ? found : null;
    });
    if (!type) {
      this.at = from;
      return null;
    }
    if (this.is("[")) {
      this.at += 1;
      const names = [this.name()];
      while (this.take(",")) names.push(this.name());
      this.need("]");
      let init: Expr;
      if (this.take("=")) init = this.expression();
      else {
        this.at += 1;
        init = this.expression();
        this.at += 1;
      }
      this.need(";");
      return { k: "unpack", line, names, ref: type.ref || type.move, init };
    }
    return this.rest(type, line, fixed)[0] ?? null;
  }
  private rest(type: TypeNode, line: number, fixed = false): Stmt[] {
    const list: Declarator[] = [];
    do {
      const own = { ...type };
      if (list.length > 0) {
        own.ptr = 0;
        own.ref = false;
      }
      while (this.take("*")) own.ptr += 1;
      if (this.take("&")) own.ref = true;
      if (this.is("(") && this.is("*", 1)) {
        // int (*f)(int) = add;
        this.at += 2;
        const name = this.name();
        while (this.is("[")) this.at = this.close(this.at) + 1;
        this.need(")");
        this.at = this.close(this.at) + 1;
        list.push(this.declarator(plainType("function"), name));
      } else list.push(this.declarator(own, this.name("a variable's name")));
    } while (this.take(","));
    this.need(";");
    return [{ k: "decl", line, list, fixed }];
  }
  private declarator(type: TypeNode, name: string): Declarator {
    const sizes: (Expr | null)[] = [];
    while (this.is("[")) {
      this.at += 1;
      if (this.java) type.dims += 1;
      else sizes.push(this.is("]") ? null : this.expression());
      this.need("]");
    }
    const d: Declarator = { name, type, sizes, init: null, args: null, braces: false };
    if (this.take("=")) d.init = this.is("{") ? this.list() : this.expression();
    else if (!this.java && this.take("(")) d.args = this.args(")");
    else if (!this.java && this.is("{")) {
      if (sizes.length > 0) d.init = this.list();
      else {
        this.at += 1;
        d.args = this.args("}");
        d.braces = true;
      }
    }
    return d;
  }

  /* ------------------------------------------------------------------------ Expressions */

  private args(end: string): Expr[] {
    const list: Expr[] = [];
    while (!this.take(end)) {
      if (this.now.k === "end" || this.is(";"))
        this.fail(`A “${end}” is missing on this line.`, this.tokens[this.at - 1]?.line);
      list.push(this.is("{") ? this.list() : this.expression());
      if (!this.take(",") && !this.is(end))
        this.fail(`A “,” or “${end}” is missing before “${this.now.text}”.`);
    }
    return list;
  }
  private list(): Expr {
    const line = this.now.line;
    this.need("{");
    return { k: "list", line, items: this.args("}") };
  }

  /** An expression, or several with commas between them, which C and C++ allow. */
  private whole(): Expr {
    const line = this.now.line;
    const first = this.expression();
    if (this.java || !this.is(",")) return first;
    const list = [first];
    while (this.take(",")) list.push(this.expression());
    return { k: "comma", line, list };
  }

  private expression(): Expr {
    const line = this.now.line;
    const lambda = this.lambda(line);
    if (lambda) return lambda;
    if (this.is("throw")) {
      this.at += 1;
      return { k: "throw", line, e: this.expression() };
    }
    const left = this.binary(1);
    if (this.is("?")) {
      this.at += 1;
      const a = this.expression();
      this.need(":");
      const b = this.expression();
      return { k: "cond", line, test: left, a, b };
    }
    if (this.now.k === "op" && ASSIGN.has(this.now.text)) {
      const op = this.now.text;
      this.at += 1;
      const e = this.is("{") ? this.list() : this.expression();
      return { k: "assign", line, op, to: left, e };
    }
    if (this.is(">") && this.is(">=", 1) && !this.peek().gap) {
      this.at += 2;
      return { k: "assign", line, op: ">>=", to: left, e: this.expression() };
    }
    return left;
  }

  private operator(): string | null {
    const token = this.now;
    if (token.k === "name") return this.java && token.text === "instanceof" ? "instanceof" : null;
    if (token.k !== "op") return null;
    if (token.text !== ">") return POWER[token.text] ? token.text : null;
    if (this.is(">", 1) && !this.peek().gap) {
      if (this.is(">", 2) && !this.peek(2).gap && this.java) return ">>>";
      if (this.is(">=", 2) && !this.peek(2).gap) return null;
      return ">>";
    }
    if (this.is(">=", 1) && !this.peek().gap) return null;
    return ">";
  }

  private binary(least: number): Expr {
    let left = this.unary();
    for (;;) {
      const op = this.operator();
      const line = this.now.line;
      if (op === "instanceof") {
        if (least > 7) return left;
        this.at += 1;
        const type = this.type();
        const name = this.now.k === "name" ? this.name() : null;
        left = { k: "is", line, e: left, type, name };
        continue;
      }
      const power = op ? (POWER[op] ?? 0) : 0;
      if (!op || power < least) return left;
      this.at += op === ">>" ? 2 : op === ">>>" ? 3 : 1;
      const right = this.binary(power + 1);
      left = { k: "binary", line, op, a: left, b: right };
    }
  }

  private lambda(line: number): Expr | null {
    if (this.java) {
      const arrow = (params: Param[]): Expr => {
        const at = this.now.line;
        const body: Stmt = this.is("{")
          ? this.block()
          : { k: "return", line: at, e: this.expression() };
        return { k: "lambda", line, params, body, copies: [], own: [], returnsRef: false };
      };
      const any = (name: string): Param => ({ type: plainType("var"), name, init: null });
      if (this.now.k === "name" && this.is("->", 1) && !this.inCase) {
        const name = this.name();
        this.at += 1;
        return arrow([any(name)]);
      }
      if (!this.is("(")) return null;
      const end = this.close(this.at);
      if (this.tokens[end + 1]?.text !== "->") return null;
      const names = this.maybe(() => {
        this.at += 1;
        const list: Param[] = [];
        while (!this.take(")")) {
          list.push(any(this.name()));
          if (!this.take(",") && !this.is(")")) return null;
        }
        return list;
      });
      const params = names ?? this.params();
      this.need("->");
      return arrow(params);
    }
    if (!this.is("[")) return null;
    this.at += 1;
    let copies: string[] | "all" = [];
    const own: { name: string; init: Expr }[] = [];
    while (!this.take("]")) {
      if (this.take("=")) copies = "all";
      else if (this.take("&")) {
        if (this.now.k === "name") {
          const name = this.name();
          if (this.take("=")) own.push({ name, init: this.expression() });
        }
      } else if (this.is("this") || this.is("*")) this.at += this.is("*") ? 2 : 1;
      else {
        const name = this.name();
        if (this.take("=")) own.push({ name, init: this.expression() });
        else if (copies !== "all") copies.push(name);
      }
      this.take(",");
    }
    const params = this.is("(") ? this.params() : [];
    let returnsRef = false;
    while (this.is("mutable") || this.is("noexcept") || this.is("constexpr")) this.at += 1;
    if (this.take("->")) returnsRef = this.type().ref;
    const made: Expr = { k: "lambda", line, params, body: this.block(), copies, own, returnsRef };
    return this.after2(made);
  }

  private unary(): Expr {
    const token = this.now;
    const line = token.line;
    if (token.k === "op") {
      if (token.text === "++" || token.text === "--") {
        this.at += 1;
        return { k: "step", line, op: token.text, prefix: true, e: this.unary() };
      }
      if (/^[-+!~*&]$/.test(token.text)) {
        this.at += 1;
        return { k: "unary", line, op: token.text, e: this.unary() };
      }
      if (token.text === "(") {
        const cast = this.maybe((): Expr | null => {
          this.at += 1;
          if (!this.startsType()) return null;
          const type = this.type();
          while (this.java && this.take("&")) this.type();
          if (!this.take(")")) return null;
          const next = this.now;
          const number =
            /^(int|long|short|byte|char|float|double|boolean|bool|int64_t|uint64_t|uint32_t|size_t|int16_t|uint8_t)$/.test(
              type.name,
            );
          const starts =
            next.k === "name" ||
            next.k === "int" ||
            next.k === "real" ||
            next.k === "string" ||
            next.k === "char" ||
            next.text === "(" ||
            next.text === "!" ||
            next.text === "~" ||
            ((next.text === "-" || next.text === "+" || next.text === "*" || next.text === "&") &&
              (number || type.ptr > 0));
          if (!starts || (next.k === "name" && next.text === "instanceof")) return null;
          const lambda = this.lambda(line);
          return { k: "cast", line, type, e: lambda ?? this.unary(), how: "c" };
        });
        if (cast) return cast;
      }
    }
    return this.after2(this.primary());
  }

  /** What follows a value: calls, members, indexes, ++. */
  private after2(start: Expr): Expr {
    let e = start;
    for (;;) {
      const line = this.now.line;
      if (this.take("(")) e = { k: "call", line, fn: e, args: this.args(")"), targs: [] };
      else if (this.take("[")) {
        const i = this.expression();
        this.need("]");
        e = { k: "index", line, e, i };
      } else if (this.is(".") || (!this.java && this.is("->"))) {
        const arrow = this.is("->");
        this.at += 1;
        this.take("template");
        if (this.java && this.is("<")) while (!this.take(">")) this.at += 1;
        if (this.java && this.is("new")) {
          const made = this.primary();
          if (made.k === "new") e = made;
          continue;
        }
        if (this.take("~")) {
          e = { k: "member", line, e, name: `~${this.name()}`, arrow };
          continue;
        }
        const name = this.is("operator") ? this.fnName() : this.name("a member's name");
        e = { k: "member", line, e, name, arrow };
        const targs = this.targs();
        if (targs && this.take("(")) e = { k: "call", line, fn: e, args: this.args(")"), targs };
      } else if (this.is("++") || this.is("--")) {
        e = { k: "step", line, op: this.now.text as "++" | "--", prefix: false, e };
        this.at += 1;
      } else if (this.java && this.take("::")) {
        const name = this.name("a method's name");
        e = { k: "methodRef", line, e, type: null, name };
      } else return e;
    }
  }
  /** `<int>` before a call's parenthesis, or null. */
  private targs(): TypeNode[] | null {
    if (!this.is("<") || this.java) return null;
    return this.maybe(() => {
      this.at += 1;
      const list: TypeNode[] = [];
      while (!this.take(">")) {
        if (this.startsType()) list.push(this.type());
        else if (this.now.k === "int") {
          list.push({ ...plainType("#"), dims: Number(this.now.text) });
          this.at += 1;
        } else return null;
        if (!this.take(",") && !this.is(">")) return null;
      }
      return this.is("(") ? list : null;
    });
  }

  private primary(): Expr {
    const token = this.now;
    const line = token.line;
    if (token.k === "int" || token.k === "real" || token.k === "string" || token.k === "char") {
      this.at += 1;
      let text = token.text;
      if (token.k === "string")
        while (this.now.k === "string") text += (this.tokens[this.at++] as Token).text;
      return { k: "lit", line, value: literal({ ...token, text }) };
    }
    if (this.take("(")) {
      const e = this.whole();
      this.need(")");
      return e;
    }
    if (token.k === "op") {
      if (token.text === "[" && !this.java) return this.lambda(line) as Expr;
      if (token.text === "{") return this.list();
      if (token.text === "::") {
        this.at += 1;
        return { k: "name", line, name: this.name() };
      }
      this.fail(
        token.text === ")" || token.text === ";"
          ? `Something is missing before “${token.text}”.`
          : `“${token.text}” can't stand here.`,
      );
    }
    if (token.k === "end") this.fail("The code ends too early: something is missing.");
    switch (token.text) {
      case "true":
      case "false":
        this.at += 1;
        return { k: "lit", line, value: token.text === "true" };
      case "null":
      case "nullptr":
      case "NULL":
        this.at += 1;
        return { k: "lit", line, value: null };
      case "this":
        this.at += 1;
        return { k: "this", line };
      case "super":
        this.at += 1;
        return { k: "super", line };
      case "new":
        return this.newPart(line);
      case "delete": {
        if (this.java) break;
        this.at += 1;
        const array = this.is("[");
        if (array) this.at += 2;
        return { k: "delete", line, e: this.unary(), array };
      }
      case "sizeof": {
        this.at += 1;
        const type = this.maybe(() => {
          this.need("(");
          if (!this.startsType()) return null;
          const found = this.type();
          return this.take(")") ? found : null;
        });
        return { k: "sizeof", line, type, e: type ? null : this.unary() };
      }
      case "switch":
        return { k: "switch", line, s: this.switchPart() };
      case "static_cast":
      case "dynamic_cast":
      case "const_cast":
      case "reinterpret_cast":
      case "dynamic_pointer_cast":
      case "static_pointer_cast": {
        this.at += 1;
        this.need("<");
        const type = this.type();
        this.need(">");
        this.need("(");
        const e = this.expression();
        this.need(")");
        return { k: "cast", line, type, e, how: token.text };
      }
      default:
    }
    if (this.java) return this.javaName(line);
    return this.cppName(line);
  }

  private javaName(line: number): Expr {
    // int[].class, int[]::new, List<String>::new
    const array = this.maybe((): Expr | null => {
      if (!this.startsType()) return null;
      const type = this.type();
      if (this.take("::")) {
        const name = this.is("new") ? (this.at++, "new") : this.name();
        return { k: "methodRef", line, e: null, type, name };
      }
      if (this.is(".") && this.is("class", 1)) {
        this.at += 2;
        return { k: "lit", line, value: type.name };
      }
      return null;
    });
    if (array) return array;
    return { k: "name", line, name: this.name("a value") };
  }

  private cppName(line: number): Expr {
    if (this.startsType()) {
      // vector<int>(n), int(x), Foo{1}, numeric_limits<int>::max(), Foo::bar()
      const made = this.maybe((): Expr | null => {
        const type = this.type();
        if (type.ptr > 0) return null;
        if (this.take("(")) return { k: "make", line, type, args: this.args(")"), braces: false };
        if (this.is("{") && (type.args.length > 0 || this.types.has(type.name))) {
          this.at += 1;
          return { k: "make", line, type, args: this.args("}"), braces: true };
        }
        return null;
      });
      if (made) return made;
    }
    const first = this.name("a value");
    let path: TypeNode | null = null;
    let name = first;
    for (;;) {
      if (this.is("::") && (this.peek().k === "name" || this.is("~", 1))) {
        this.at += 1;
        path = plainType(name);
        name = this.is("operator") ? this.fnName() : this.name();
      } else if (
        this.is("<") &&
        (this.types.has(name) ||
          /^(numeric_limits|is_same|make_\w+|get|holds_alternative|any_cast|max|min|move|forward|duration_cast|is_\w+)$/.test(
            name,
          ))
      ) {
        const args = this.maybe(() => {
          this.at += 1;
          const list: TypeNode[] = [];
          while (!this.take(">")) {
            if (this.now.k === "int") {
              list.push({ ...plainType("#"), dims: Number(this.now.text) });
              this.at += 1;
            } else list.push(this.type());
            if (!this.take(",") && !this.is(">")) return null;
          }
          return this.is("::") || this.is("(") || this.is("{") ? list : null;
        });
        if (!args) break;
        if (this.is("::")) {
          this.at += 1;
          path = plainType(name, args);
          name = this.name();
        } else if (this.take("("))
          return {
            k: "call",
            line,
            fn: { k: "name", line, name },
            args: this.args(")"),
            targs: args,
          };
        else
          return {
            k: "make",
            line,
            type: plainType(name, args),
            args: (this.need("{"), this.args("}")),
            braces: true,
          };
      } else {
        const targs = !this.types.has(name) ? this.targs() : null;
        if (targs && this.take("(")) {
          const fn: Expr =
            path && path.name !== "std"
              ? { k: "scoped", line, path, name }
              : { k: "name", line, name };
          return { k: "call", line, fn, args: this.args(")"), targs };
        }
        break;
      }
    }
    if (!path || /^(std|chrono|this_thread|placeholders|views|ranges)$/.test(path.name))
      return { k: "name", line, name };
    return { k: "scoped", line, path, name };
  }

  private newPart(line: number): Expr {
    this.at += 1;
    if (!this.java && this.is("(")) this.at = this.close(this.at) + 1;
    if (this.java) {
      while (this.now.text.startsWith("@")) this.annotation();
      const name = this.maybe(() => {
        const type = this.type();
        return type;
      });
      if (!name) this.fail("After “new” comes the name of a class.");
      if (this.is("[") || (name.dims > 0 && this.is("{"))) {
        const sizes: Expr[] = [];
        let open = name.dims;
        const type = { ...name, dims: 0 };
        while (this.is("[")) {
          this.at += 1;
          if (this.is("]")) open += 1;
          else sizes.push(this.expression());
          this.need("]");
        }
        const init = this.is("{") ? this.list() : null;
        return { k: "newArray", line, type, sizes, open, init };
      }
      this.need("(");
      const args = this.args(")");
      let body: ClassDecl | null = null;
      if (this.is("{")) {
        body = this.emptyClass("", "class", this.now.line);
        body.bases = [name];
        this.javaBody(body);
      }
      return { k: "new", line, type: name, args, body, list: null };
    }
    const type = this.type();
    if (this.is("[")) {
      const sizes: Expr[] = [];
      while (this.take("[")) {
        sizes.push(this.expression());
        this.need("]");
      }
      if (this.is("(")) this.at = this.close(this.at) + 1;
      const init = this.is("{") ? this.list() : null;
      return { k: "newArray", line, type, sizes, open: 0, init };
    }
    if (this.is("{")) return { k: "new", line, type, args: [], body: null, list: this.list() };
    return {
      k: "new",
      line,
      type,
      args: this.take("(") ? this.args(")") : [],
      body: null,
      list: null,
    };
  }
}

/** Boxes that say what kind of number was written, read by the runtime. */
export type Written =
  | { w: "int"; text: string; long: boolean; unsigned: boolean }
  | { w: "real"; value: number; single: boolean }
  | { w: "char"; code: number }
  | string
  | number;

function literal(token: Token): Written {
  if (token.k === "string") return token.text;
  if (token.k === "char") return { w: "char", code: token.text.codePointAt(0) ?? 0 };
  if (token.k === "real")
    return { w: "real", value: Number(token.text), single: token.tail === "F" };
  const tail = token.tail ?? "";
  const text = /^0[0-7]+$/.test(token.text) ? `0o${token.text.slice(1)}` : token.text;
  const value = Number(text);
  const hex = /^0[xXbB]/.test(text);
  if (tail === "D") return { w: "real", value, single: false };
  if (!tail && value <= 2147483647) return value;
  if (!tail && hex && value <= 0xffffffff) return value | 0;
  return { w: "int", text, long: true, unsigned: tail.includes("U") };
}
