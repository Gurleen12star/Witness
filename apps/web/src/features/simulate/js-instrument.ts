import { parse, type Node } from "acorn";
import MagicString from "magic-string";

/**
 * Rewrites a script so every line reports what it left behind, for the simulation. Statements
 * report after they ran, tests report whether they were true, and functions report when they
 * start and what they return. Lines stay where they are, so numbers are the student's own.
 * The runtime behind these calls is `js-runtime.ts`.
 */
export type JsReady = { ok: true; code: string } | { ok: false; message: string; line: number };

type AnyNode = Node & Record<string, unknown>;
type Scope = { names: Set<string>; parent: Scope | null };

const nameList = (scope: Scope) => {
  const chain: Scope[] = [];
  for (let s: Scope | null = scope; s; s = s.parent) chain.unshift(s);
  const names = [...new Set(chain.flatMap((s) => [...s.names]))].filter(
    (name) => name !== "arguments" && name !== "__t",
  );
  return `()=>[${names
    .slice(-30)
    .map((name) => `[${JSON.stringify(name)},()=>${name}]`)
    .join(",")}]`;
};

function bind(node: AnyNode | null | undefined, into: Set<string>) {
  if (!node) return;
  if (node.type === "Identifier") into.add(node.name as string);
  else if (node.type === "ObjectPattern")
    for (const p of node.properties as AnyNode[])
      bind((p.type === "RestElement" ? p.argument : p.value) as AnyNode, into);
  else if (node.type === "ArrayPattern")
    for (const e of node.elements as (AnyNode | null)[]) bind(e, into);
  else if (node.type === "RestElement") bind(node.argument as AnyNode, into);
  else if (node.type === "AssignmentPattern") bind(node.left as AnyNode, into);
}

export function instrumentForSteps(source: string): JsReady {
  let program: AnyNode;
  try {
    program = parse(source, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true,
    }) as unknown as AnyNode;
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message.replace(/\s*\(\d+:\d+\)$/, "") : "Syntax error",
      line: (error as { loc?: { line: number } }).loc?.line ?? 1,
    };
  }
  const out = new MagicString(source);
  const lineOf = (node: AnyNode) => node.loc?.start.line ?? 1;

  const test = (node: AnyNode | null | undefined, line: number, scope: Scope) => {
    if (!node) return;
    out.prependRight(node.start, `__t.t(${String(line)},${nameList(scope)},(`);
    visit(node, scope);
    out.appendLeft(node.end, "))");
  };

  /** Puts a single statement in braces, so a report can stand beside it. */
  const block = (node: AnyNode, scope: Scope, first = "") => {
    if (node.type === "BlockStatement") {
      if (first) out.appendLeft(node.start + 1, first);
      list(node.body as AnyNode[], { names: new Set(), parent: scope });
      return;
    }
    // The brace goes in last: what's put in later stands further left.
    statement(node, { names: new Set(), parent: scope });
    out.prependRight(node.start, `{${first}`);
    out.appendLeft(node.end, "}");
  };

  const list = (nodes: AnyNode[], scope: Scope) => {
    for (const node of nodes) statement(node, scope);
  };

  const statement = (node: AnyNode, scope: Scope): void => {
    const line = lineOf(node);
    const report = () => `;__t.s(${String(line)},${nameList(scope)});`;
    switch (node.type) {
      case "EmptyStatement":
        return;
      case "FunctionDeclaration":
        fn(node, scope, (node.id as AnyNode).name as string);
        return;
      case "ClassDeclaration":
        visit(node.body as AnyNode, scope);
        return;
      case "BlockStatement":
        list(node.body as AnyNode[], { names: new Set(), parent: scope });
        return;
      case "ExpressionStatement":
        if (typeof node.directive === "string") return;
        visit(node.expression as AnyNode, scope);
        out.appendLeft(node.end, report());
        return;
      case "VariableDeclaration":
        for (const d of node.declarations as AnyNode[]) {
          visit(d.init as AnyNode, scope);
          bind(d.id as AnyNode, scope.names);
        }
        out.appendLeft(node.end, report());
        return;
      case "ReturnStatement": {
        const value = node.argument as AnyNode | null;
        if (value) {
          out.prependRight(value.start, `__t.r(${String(line)},${nameList(scope)},(`);
          visit(value, scope);
          out.appendLeft(value.end, "))");
        } else out.prependRight(node.start, `__t.r(${String(line)},${nameList(scope)});`);
        return;
      }
      case "BreakStatement":
      case "ContinueStatement":
        out.prependRight(node.start, `__t.s(${String(line)},${nameList(scope)});`);
        return;
      case "ThrowStatement":
        visit(node.argument as AnyNode, scope);
        return;
      case "IfStatement":
        test(node.test as AnyNode, line, scope);
        block(node.consequent as AnyNode, scope);
        if (node.alternate) {
          const other = node.alternate as AnyNode;
          if (other.type === "IfStatement") statement(other, scope);
          else block(other, scope);
        }
        return;
      case "WhileStatement":
        test(node.test as AnyNode, line, scope);
        block(node.body as AnyNode, scope);
        return;
      case "DoWhileStatement":
        block(node.body as AnyNode, scope);
        test(node.test as AnyNode, lineOf(node.test as AnyNode), scope);
        return;
      case "ForStatement": {
        const inner: Scope = { names: new Set(), parent: scope };
        const init = node.init as AnyNode | null;
        if (init?.type === "VariableDeclaration")
          for (const d of init.declarations as AnyNode[]) {
            visit(d.init as AnyNode, inner);
            bind(d.id as AnyNode, inner.names);
          }
        else visit(init, inner);
        test(node.test as AnyNode, line, inner);
        visit(node.update as AnyNode, inner);
        block(node.body as AnyNode, inner);
        return;
      }
      case "ForInStatement":
      case "ForOfStatement": {
        const inner: Scope = { names: new Set(), parent: scope };
        const left = node.left as AnyNode;
        if (left.type === "VariableDeclaration")
          for (const d of left.declarations as AnyNode[]) bind(d.id as AnyNode, inner.names);
        visit(node.right as AnyNode, scope);
        block(node.body as AnyNode, inner, `__t.t(${String(line)},${nameList(inner)},true);`);
        return;
      }
      case "SwitchStatement": {
        visit(node.discriminant as AnyNode, scope);
        out.prependRight(node.start, `__t.s(${String(line)},${nameList(scope)});`);
        const inner: Scope = { names: new Set(), parent: scope };
        for (const branch of node.cases as AnyNode[]) list(branch.consequent as AnyNode[], inner);
        return;
      }
      case "TryStatement": {
        block(node.block as AnyNode, scope);
        const handler = node.handler as AnyNode | null;
        if (handler) {
          const inner: Scope = { names: new Set(), parent: scope };
          bind(handler.param as AnyNode, inner.names);
          block(handler.body as AnyNode, inner);
        }
        if (node.finalizer) block(node.finalizer as AnyNode, scope);
        return;
      }
      case "LabeledStatement":
        visit(node.body as AnyNode, scope);
        return;
      default:
        visit(node, scope);
    }
  };

  const fn = (node: AnyNode, scope: Scope, name: string) => {
    const inner: Scope = { names: new Set(), parent: scope };
    for (const p of node.params as AnyNode[]) {
      if (p.type === "AssignmentPattern") visit(p.right as AnyNode, scope);
      bind(p, inner.names);
    }
    const given = [...inner.names];
    const body = node.body as AnyNode;
    if (body.type !== "BlockStatement") {
      visit(body, inner);
      return;
    }
    const nodes = body.body as AnyNode[];
    const plain =
      !node.async && !node.generator && !nodes.some((n) => typeof n.directive === "string");
    if (plain) {
      const args = `[${given.map((g) => `[${JSON.stringify(g)},${g}]`).join(",")}]`;
      out.appendLeft(
        body.start + 1,
        `try{__t.f(${JSON.stringify(name)},${args},${String(lineOf(node))},${nameList(inner)});`,
      );
      out.prependRight(body.end - 1, "}finally{__t.e()}");
    }
    list(nodes, { names: new Set(), parent: inner });
  };

  const visit = (node: AnyNode | null | undefined, scope: Scope, name = ""): void => {
    if (!node || typeof node !== "object") return;
    switch (node.type) {
      case "FunctionExpression":
      case "ArrowFunctionExpression":
        fn(
          node,
          scope,
          ((node.id as AnyNode | null)?.name as string | undefined) ?? (name || "function"),
        );
        return;
      case "MethodDefinition":
      case "Property":
      case "PropertyDefinition": {
        const key = node.key as AnyNode;
        visit(node.value as AnyNode, scope, String(key.name ?? key.value ?? ""));
        return;
      }
      case "VariableDeclarator":
        visit(node.init as AnyNode, scope, String((node.id as AnyNode).name ?? ""));
        return;
      default:
        if (/Statement$/.test(node.type) || node.type === "VariableDeclaration") {
          statement(node, scope);
          return;
        }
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
  list(program.body as AnyNode[], top);
  return { ok: true, code: out.toString() };
}
