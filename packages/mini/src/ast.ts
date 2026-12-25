/** The languages this engine reads. C is read as C++ without classes. */
export type MiniLanguage = "c" | "cpp" | "java";

/** A type as written: `const vector<int>&`, `Node*`, `int[][]`. */
export type TypeNode = {
  name: string;
  args: TypeNode[];
  /** How many `*`. */
  ptr: number;
  ref: boolean;
  /** `&&`, which takes what a temporary owns. */
  move: boolean;
  constant: boolean;
  /** How many `[]` in Java. */
  dims: number;
};

type At = { line: number };

export type Param = { type: TypeNode; name: string; init: Expr | null; rest?: boolean };
export type Lambda = At & {
  k: "lambda";
  params: Param[];
  body: Stmt;
  /** C++: names copied when it's made. Everything else is shared. */
  copies: string[] | "all";
  /** `[total = 0]`: variables of its own. */
  own: { name: string; init: Expr }[];
  returnsRef: boolean;
};

export type Expr = At &
  (
    | { k: "lit"; value: unknown }
    | { k: "name"; name: string }
    | { k: "scoped"; path: TypeNode; name: string }
    | { k: "this" }
    | { k: "super" }
    | { k: "list"; items: Expr[] }
    | { k: "unary"; op: string; e: Expr }
    | { k: "step"; op: "++" | "--"; prefix: boolean; e: Expr }
    | { k: "binary"; op: string; a: Expr; b: Expr }
    | { k: "assign"; op: string; to: Expr; e: Expr }
    /** `a = 1, b = 2`: one after another; the value is the last one's. */
    | { k: "comma"; list: Expr[] }
    | { k: "cond"; test: Expr; a: Expr; b: Expr }
    | { k: "call"; fn: Expr; args: Expr[]; targs: TypeNode[] }
    | { k: "member"; e: Expr; name: string; arrow: boolean }
    | { k: "index"; e: Expr; i: Expr }
    | { k: "cast"; type: TypeNode; e: Expr; how: string }
    | { k: "make"; type: TypeNode; args: Expr[]; braces: boolean }
    | { k: "new"; type: TypeNode; args: Expr[]; body: ClassDecl | null; list: Expr | null }
    | { k: "newArray"; type: TypeNode; sizes: Expr[]; open: number; init: Expr | null }
    | { k: "delete"; e: Expr; array: boolean }
    | { k: "is"; e: Expr; type: TypeNode; name: string | null }
    | { k: "sizeof"; type: TypeNode | null; e: Expr | null }
    | { k: "methodRef"; e: Expr | null; type: TypeNode | null; name: string }
    | { k: "switch"; s: Extract<Stmt, { k: "switch" }> }
    | { k: "throw"; e: Expr }
    | (Lambda & { k: "lambda" })
  );

export type Declarator = {
  name: string;
  type: TypeNode;
  /** Sizes of a C array: `int a[3][4]`. */
  sizes: (Expr | null)[];
  init: Expr | null;
  /** `Foo f(1, 2)` or `Foo f{1, 2}`. */
  args: Expr[] | null;
  braces: boolean;
};

export type Stmt = At &
  (
    | { k: "block"; body: Stmt[]; plain?: boolean }
    | { k: "decl"; list: Declarator[]; fixed: boolean }
    | { k: "unpack"; names: string[]; ref: boolean; init: Expr }
    | { k: "expr"; e: Expr }
    | { k: "if"; init: Stmt | null; test: Expr; a: Stmt; b: Stmt | null }
    | { k: "while"; test: Expr; body: Stmt }
    | { k: "do"; test: Expr; body: Stmt; end: number }
    | { k: "for"; init: Stmt | null; test: Expr | null; step: Expr[]; body: Stmt }
    | { k: "each"; type: TypeNode; names: string[]; of: Expr; body: Stmt }
    | { k: "switch"; e: Expr; cases: { tests: (Expr | null)[]; body: Stmt[]; arrow: boolean }[] }
    | { k: "return"; e: Expr | null }
    | { k: "yield"; e: Expr }
    | { k: "break"; label: string | null }
    | { k: "continue"; label: string | null }
    | { k: "label"; name: string; s: Stmt }
    | {
        k: "try";
        open: Declarator[];
        body: Stmt;
        catches: { types: TypeNode[]; name: string | null; body: Stmt }[];
        last: Stmt | null;
      }
    | { k: "class"; c: ClassDecl }
    | { k: "empty" }
  );

export type FnDecl = At & {
  name: string;
  params: Param[];
  returns: TypeNode;
  body: Stmt | null;
  fixed: boolean;
  virtual: boolean;
  /** Written `const`, `override`, `= default` and so on. */
  marks: string[];
  /** A constructor's `: a(1), Base(2)`. */
  inits: { name: string; args: Expr[]; braces: boolean }[];
  access: Access;
  /** Names of its template parameters. */
  generic: string[];
};
export type Access = "public" | "private" | "protected" | "package";
export type FieldDecl = Declarator & At & { fixed: boolean; access: Access };

export type ClassDecl = At & {
  name: string;
  kind: "class" | "struct" | "interface" | "enum" | "record" | "union";
  bases: TypeNode[];
  fields: FieldDecl[];
  methods: FnDecl[];
  ctors: FnDecl[];
  dtor: FnDecl | null;
  inner: ClassDecl[];
  /** Java's `static { }` blocks and `{ }` blocks. */
  blocks: { body: Stmt; fixed: boolean }[];
  values: { name: string; args: Expr[]; body: ClassDecl | null; at: number | null }[];
  record: Param[];
  fixed: boolean;
  abstract: boolean;
  generic: string[];
};

export type Program = {
  language: MiniLanguage;
  classes: ClassDecl[];
  functions: FnDecl[];
  globals: Stmt[];
  aliases: Map<string, TypeNode>;
};

/** Code that can't be read, with the line and what's wrong in plain words. */
export class MiniSyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
  }
}

export const plainType = (name: string, args: TypeNode[] = []): TypeNode => ({
  name,
  args,
  ptr: 0,
  ref: false,
  move: false,
  constant: false,
  dims: 0,
});
