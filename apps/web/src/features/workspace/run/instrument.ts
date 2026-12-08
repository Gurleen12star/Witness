import { parse, type Node } from "acorn";
import MagicString from "magic-string";

/**
 * Rewrites a student's script so a run can be replayed and can never hang the page: before each
 * statement it records a step (the line, and the variables in scope), and every loop counts its
 * turns. Code is only inserted, never moved, and never across lines, so line numbers stay the
 * student's own.
 *
 * The runtime that receives the calls (`__w`) is the runner's prelude.
 */
export type Instrumented =
  { ok: true; code: string } | { ok: false; message: string; line: number };

type AnyNode = Node & Record<string, unknown>;

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
/** Names the runtime owns; a student variable by one of these names isn't watched. */
const RESERVED = new Set(["__w", "arguments", "undefined", "eval"]);

type Scope = { names: Set<string>; parent: Scope | null };

const visible = (scope: Scope | null): string[] => {
  const names = new Set<string>();
  for (let current = scope; current; current = current.parent) {
    for (const name of current.names) names.add(name);
  }
  return [...names].filter((name) => !RESERVED.has(name) && IDENTIFIER.test(name)).slice(0, 40);
};

/** Names a pattern binds: `a`, `{ a, b: c }`, `[d, ...e]`. */
function patternNames(node: AnyNode | null | undefined, into: Set<string>) {
  if (!node) return;
  switch (node.type) {
    case "Identifier":
      into.add(node.name as string);
      break;
    case "ObjectPattern":
      for (const property of node.properties as AnyNode[]) {
        patternNames(
          (property.type === "RestElement" ? property.argument : property.value) as AnyNode,
          into,
        );
      }
      break;
    case "ArrayPattern":
      for (const element of node.elements as (AnyNode | null)[]) patternNames(element, into);
      break;
    case "RestElement":
      patternNames(node.argument as AnyNode, into);
      break;
    case "AssignmentPattern":
      patternNames(node.left as AnyNode, into);
      break;
  }
}

/** `var` and function declarations anywhere in a function body, hoisted to its top. */
function hoisted(body: AnyNode, into: Set<string>) {
  const visit = (node: AnyNode | null | undefined) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "FunctionDeclaration") {
      into.add((node.id as AnyNode).name as string);
      return;
    }
    if (
      node.type === "FunctionExpression" ||
      node.type === "ArrowFunctionExpression" ||
      node.type === "ClassDeclaration" ||
      node.type === "ClassExpression"
    )
      return;
    if (node.type === "VariableDeclaration" && node.kind === "var") {
      for (const declaration of node.declarations as AnyNode[])
        patternNames(declaration.id as AnyNode, into);
    }
    for (const key of Object.keys(node)) {
      if (key === "loc" || key === "start" || key === "end") continue;
      const value = node[key];
      if (Array.isArray(value)) value.forEach((child) => visit(child as AnyNode));
      else if (value && typeof value === "object" && "type" in value) visit(value as AnyNode);
    }
  };
  visit(body);
}

export function instrument(source: string, file: string, lineOffset = 0): Instrumented {
  let program: AnyNode;
  try {
    program = parse(source, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true,
      allowHashBang: true,
    }) as unknown as AnyNode;
  } catch (error) {
    const line = (error as { loc?: { line: number } }).loc?.line ?? 1;
    const message =
      error instanceof Error ? error.message.replace(/\s*\(\d+:\d+\)$/, "") : "Syntax error";
    return { ok: false, message, line: line + lineOffset };
  }

  const out = new MagicString(source);
  const fileName = JSON.stringify(file);
  const lineOf = (node: AnyNode) => (node.loc?.start.line ?? 1) + lineOffset;
  const step = (node: AnyNode, scope: Scope) => {
    const names = visible(scope);
    const vars = names.length
      ? `()=>({${names.map((name) => `${JSON.stringify(name)}:()=>${name}`).join(",")}})`
      : "null";
    return `__w.s(${fileName},${lineOf(node)},${vars});`;
  };

  /** Statements in a list (a program, a block, a case): a step before each. */
  const list = (statements: AnyNode[], scope: Scope) => {
    for (const statement of statements) {
      if (statement.type === "FunctionDeclaration" || statement.type === "EmptyStatement") {
        visit(statement, scope);
        continue;
      }
      // A directive ("use strict") must stay first to keep its meaning.
      if (statement.type === "ExpressionStatement" && typeof statement.directive === "string")
        continue;
      // Steps sit to the right of an index and closing braces to its left, so a brace that ends
      // one statement always comes before the next statement's step.
      out.prependRight(statement.start, step(statement, scope));
      visit(statement, scope);
      // Names declared with let, const or class become visible from the next statement.
      if (statement.type === "VariableDeclaration") {
        for (const declaration of statement.declarations as AnyNode[])
          patternNames(declaration.id as AnyNode, scope.names);
      }
      if (statement.type === "ClassDeclaration")
        scope.names.add((statement.id as AnyNode).name as string);
    }
  };

  /** A single statement in a place that holds one (an if's branch, a loop's body): made a block. */
  const single = (statement: AnyNode, scope: Scope, guard: boolean) => {
    const counter = guard ? "__w.g();" : "";
    if (statement.type === "BlockStatement") {
      out.appendLeft(statement.start + 1, counter);
      list(statement.body as AnyNode[], { names: new Set(), parent: scope });
      return;
    }
    const inner = { names: new Set<string>(), parent: scope };
    if (statement.type === "EmptyStatement") {
      out.overwrite(statement.start, statement.end, `{${counter}}`);
      return;
    }
    out.prependRight(statement.start, `{${counter}${step(statement, inner)}`);
    visit(statement, inner);
    out.appendLeft(statement.end, "}");
  };

  const fn = (node: AnyNode, scope: Scope) => {
    const names = new Set<string>();
    for (const param of node.params as AnyNode[]) patternNames(param, names);
    if (node.type === "FunctionExpression" && node.id)
      names.add((node.id as AnyNode).name as string);
    const inner: Scope = { names, parent: scope };
    const body = node.body as AnyNode;
    if (body.type === "BlockStatement") {
      hoisted(body, names);
      out.appendLeft(body.start + 1, "__w.g();");
      list(body.body as AnyNode[], { names: new Set(), parent: inner });
    } else {
      visit(body, inner);
    }
  };

  const visit = (node: AnyNode | null | undefined, scope: Scope): void => {
    if (!node || typeof node !== "object") return;
    switch (node.type) {
      case "FunctionDeclaration":
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        fn(node, scope);
        return;
      case "BlockStatement":
        list(node.body as AnyNode[], { names: new Set(), parent: scope });
        return;
      case "IfStatement":
        visit(node.test as AnyNode, scope);
        single(node.consequent as AnyNode, scope, false);
        if (node.alternate) single(node.alternate as AnyNode, scope, false);
        return;
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement": {
        const loopScope: Scope = { names: new Set(), parent: scope };
        const head = (node.init ?? node.left) as AnyNode | null;
        if (head?.type === "VariableDeclaration") {
          for (const declaration of head.declarations as AnyNode[])
            patternNames(declaration.id as AnyNode, loopScope.names);
        }
        for (const key of ["init", "test", "update", "left", "right"])
          visit(node[key] as AnyNode, loopScope);
        single(node.body as AnyNode, loopScope, true);
        return;
      }
      case "WhileStatement":
      case "DoWhileStatement":
        visit(node.test as AnyNode, scope);
        single(node.body as AnyNode, scope, true);
        return;
      case "SwitchStatement": {
        visit(node.discriminant as AnyNode, scope);
        const inner: Scope = { names: new Set(), parent: scope };
        for (const branch of node.cases as AnyNode[]) {
          visit(branch.test as AnyNode, inner);
          list(branch.consequent as AnyNode[], inner);
        }
        return;
      }
      case "TryStatement":
        visit(node.block as AnyNode, scope);
        if (node.handler) {
          const handler = node.handler as AnyNode;
          const names = new Set<string>();
          patternNames(handler.param as AnyNode, names);
          list((handler.body as AnyNode).body as AnyNode[], { names, parent: scope });
        }
        visit(node.finalizer as AnyNode, scope);
        return;
      case "LabeledStatement":
        visit(node.body as AnyNode, scope);
        return;
      default:
        for (const key of Object.keys(node)) {
          if (key === "loc" || key === "start" || key === "end" || key === "type") continue;
          const value = node[key];
          if (Array.isArray(value)) value.forEach((child) => visit(child as AnyNode, scope));
          else if (value && typeof value === "object" && "type" in value)
            visit(value as AnyNode, scope);
        }
    }
  };

  const top: Scope = { names: new Set(), parent: null };
  hoisted(program, top.names);
  list(program.body as AnyNode[], top);
  return { ok: true, code: out.toString() };
}

/**
 * Code to append after a script so the checks can call the functions it declares, including
 * ones declared with `const` (which never become properties of `window`).
 */
export function exposeFunctions(names: readonly string[]): string {
  const safe = [...new Set(names)].filter((name) => IDENTIFIER.test(name) && !RESERVED.has(name));
  if (safe.length === 0) return "";
  const entries = safe.map(
    (name) => `${JSON.stringify(name)}:(()=>{try{return ${name}}catch{return undefined}})()`,
  );
  return `\n;__w.expose({${entries.join(",")}});`;
}
