// Turns the React practice files (a small, regular subset of JSX) into Vue and Angular files.
import ts from "typescript";

const K = ts.SyntaxKind;
const sf = (code) =>
  ts.createSourceFile("App.jsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
const fail = (msg) => {
  throw new Error(msg);
};

/** A component's own names, found by reading the root function. */
function analyse(code) {
  const file = sf(code);
  const info = {
    states: new Map(),
    setters: new Map(),
    derived: new Map(),
    methods: new Map(),
    module: new Map(),
    root: null,
    returns: null,
    order: [],
    imports: [],
  };
  for (const st of file.statements) {
    if (ts.isImportDeclaration(st)) continue;
    if (ts.isFunctionDeclaration(st) && st.name && /^[A-Z]/.test(st.name.text)) {
      if (info.root) fail("more than one component");
      info.root = st;
      continue;
    }
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (!ts.isIdentifier(d.name)) fail("destructured module const");
        info.module.set(d.name.text, { node: d, stmt: st });
        info.order.push({ kind: "module", name: d.name.text });
      }
      continue;
    }
    if (ts.isFunctionDeclaration(st) && st.name) {
      info.module.set(st.name.text, { node: st, stmt: st, fn: true });
      info.order.push({ kind: "module", name: st.name.text });
      continue;
    }
    fail("unsupported module statement " + K[st.kind]);
  }
  if (!info.root) fail("no component");
  if (info.root.parameters.length) fail("component with props");
  let capture = null;
  for (const st of info.root.body.statements) {
    if (ts.isReturnStatement(st)) {
      info.returns = st.expression;
      continue;
    }
    if (ts.isIfStatement(st) && !st.elseStatement && returnsJsx(st.thenStatement)) {
      info.early = { cond: st.expression, jsx: returnedJsx(st.thenStatement) };
      continue;
    }
    if ((ts.isIfStatement(st) || ts.isForOfStatement(st) || ts.isForStatement(st)) && capture) {
      capture.statements.push(st);
      continue;
    }
    if (ts.isVariableStatement(st) && st.declarationList.flags & ts.NodeFlags.Let) {
      const d = st.declarationList.declarations[0];
      capture = { name: d.name.text, statements: [st] };
      info.derived.set(capture.name, { block: capture, name: capture.name });
      info.order.push({ kind: "derived", name: capture.name });
      continue;
    }
    if (ts.isVariableStatement(st)) {
      capture = null;
      for (const d of st.declarationList.declarations) {
        const init = d.initializer;
        if (init && ts.isCallExpression(init) && init.expression.getText() === "useMemo") {
          const fn = init.arguments[0];
          if (ts.isBlock(fn.body)) fail("useMemo block");
          info.derived.set(d.name.text, { node: fn.body, name: d.name.text });
          info.order.push({ kind: "derived", name: d.name.text });
          continue;
        }
        if (ts.isArrayBindingPattern(d.name)) {
          if (!init || !ts.isCallExpression(init) || init.expression.getText() !== "useState")
            fail("array destructuring that is not useState");
          const [a, b] = d.name.elements;
          const name = a.name.text;
          const setter = b.name.text;
          info.states.set(name, { init: init.arguments[0], name, setter });
          info.setters.set(setter, name);
          info.order.push({ kind: "state", name });
          continue;
        }
        if (!ts.isIdentifier(d.name)) fail("destructuring");
        if (
          init &&
          /use[A-Z]/.test(init.getText().slice(0, 12)) &&
          ts.isCallExpression(init) &&
          /^use[A-Z]/.test(init.expression.getText())
        )
          fail("hook " + init.expression.getText());
        if (
          init &&
          containsJsx(init) &&
          (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
        )
          fail("a helper that returns JSX");
        if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
          info.methods.set(d.name.text, { node: init, name: d.name.text });
          info.order.push({ kind: "method", name: d.name.text });
        } else {
          info.derived.set(d.name.text, { node: init, name: d.name.text });
          info.order.push({ kind: "derived", name: d.name.text });
        }
      }
      continue;
    }
    if (ts.isFunctionDeclaration(st) && st.name) {
      info.methods.set(st.name.text, { node: st, name: st.name.text });
      info.order.push({ kind: "method", name: st.name.text });
      continue;
    }
    if (ts.isExpressionStatement(st) && /^use[A-Z]/.test(st.expression.getText()))
      fail("hook call");
    fail("unsupported statement in component: " + K[st.kind]);
  }
  if (!info.returns) fail("no return");
  return info;
}

const returnedJsx = (st) => {
  if (ts.isReturnStatement(st)) return st.expression;
  if (ts.isBlock(st) && st.statements.length === 1) return returnedJsx(st.statements[0]);
  return null;
};
const returnsJsx = (st) => {
  const e = returnedJsx(st);
  return !!e && isJsx(unparenGlobal(e));
};
function unparenGlobal(n) {
  while (n && ts.isParenthesizedExpression(n)) n = n.expression;
  return n;
}
const isJsx = (n) =>
  n && (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n) || ts.isJsxFragment(n));
const unparen = (n) => {
  while (n && ts.isParenthesizedExpression(n)) n = n.expression;
  return n;
};
const containsJsx = (n) => {
  let found = false;
  const walk = (x) => {
    if (found) return;
    if (isJsx(x)) found = true;
    else ts.forEachChild(x, walk);
  };
  walk(n);
  return found;
};

function bindingNames(name, out) {
  if (ts.isIdentifier(name)) out.add(name.text);
  else if (ts.isObjectBindingPattern(name) || ts.isArrayBindingPattern(name))
    for (const e of name.elements) if (!ts.isOmittedExpression(e)) bindingNames(e.name, out);
}

/** The text of a node with the component's names rewritten for a target. */
function makeRewriter(info, fw) {
  const scope = (name) =>
    info.states.has(name)
      ? "state"
      : info.derived.has(name)
        ? "derived"
        : info.methods.has(name)
          ? "method"
          : info.module.has(name)
            ? "module"
            : null;
  const cur = (name, mode) => {
    const kind = scope(name);
    if (mode === "template") return name;
    if (fw === "vue") return kind === "state" || kind === "derived" ? `${name}.value` : name;
    return `this.${name}`;
  };

  function rw(node, env) {
    const start = node.getStart();
    const edits = [];
    const visit = (n, locals) => {
      if (
        ts.isCallExpression(n) &&
        ts.isIdentifier(n.expression) &&
        info.setters.has(n.expression.text) &&
        !locals.has(n.expression.text)
      ) {
        const state = info.setters.get(n.expression.text);
        const target = cur(state, env.mode);
        const arg = n.arguments[0];
        let value;
        if (arg && (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg))) {
          if (
            arg.parameters.length === 1 &&
            ts.isIdentifier(arg.parameters[0].name) &&
            !ts.isBlock(arg.body)
          ) {
            const p = arg.parameters[0].name.text;
            value = rw(
              arg.body,
              { ...env, subst: new Map([...(env.subst ?? []), [p, target]]) },
              locals,
            );
          } else value = `(${rw(arg, env)})(${target})`;
        } else value = rw(arg, env);
        const p = n.parent;
        const bare = ts.isExpressionStatement(p) || (ts.isArrowFunction(p) && p.body === n);
        edits.push([
          n.getStart() - start,
          n.getEnd() - start,
          bare ? `${target} = ${value}` : `(${target} = ${value})`,
        ]);
        return;
      }
      if (ts.isIdentifier(n)) {
        const p = n.parent;
        const isRef =
          !(ts.isPropertyAccessExpression(p) && p.name === n) &&
          !(ts.isPropertyAssignment(p) && p.name === n) &&
          !(ts.isParameter(p) && p.name === n) &&
          !(ts.isVariableDeclaration(p) && p.name === n) &&
          !(ts.isBindingElement(p) && p.name === n) &&
          !(ts.isFunctionDeclaration(p) && p.name === n) &&
          !(ts.isMethodDeclaration(p) && p.name === n) &&
          !ts.isJsxAttribute(p) &&
          !(ts.isShorthandPropertyAssignment(p) && p.name === n && false);
        if (isRef && !locals.has(n.text)) {
          let text = null;
          if (env.subst?.has(n.text)) text = env.subst.get(n.text);
          else if (scope(n.text)) text = cur(n.text, env.mode);
          if (text !== null && text !== n.text) {
            edits.push([
              n.getStart() - start,
              n.getEnd() - start,
              ts.isShorthandPropertyAssignment(p) ? `${n.text}: ${text}` : text,
            ]);
          }
        }
        return;
      }
      if (ts.isStringLiteral(n) && env.mode === "template") {
        const v = n.text;
        edits.push([
          n.getStart() - start,
          n.getEnd() - start,
          `'${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`,
        ]);
        return;
      }
      if (ts.isArrowFunction(n) || ts.isFunctionExpression(n) || ts.isFunctionDeclaration(n)) {
        const next = new Set(locals);
        for (const prm of n.parameters) bindingNames(prm.name, next);
        const collect = (x) => {
          if (ts.isVariableDeclaration(x)) bindingNames(x.name, next);
          if (!ts.isFunctionLike(x) || x === n) ts.forEachChild(x, collect);
        };
        ts.forEachChild(n.body, collect);
        if (n.body) visit(n.body, next);
        return;
      }
      if (ts.isPropertyAccessExpression(n)) return visit(n.expression, locals);
      if (ts.isPropertyAssignment(n)) {
        if (ts.isComputedPropertyName(n.name)) visit(n.name, locals);
        return visit(n.initializer, locals);
      }
      if (ts.isShorthandPropertyAssignment(n)) {
        if (!locals.has(n.name.text) && (scope(n.name.text) || env.subst?.has(n.name.text))) {
          const text = env.subst?.has(n.name.text)
            ? env.subst.get(n.name.text)
            : cur(n.name.text, env.mode);
          if (text !== n.name.text)
            edits.push([n.getStart() - start, n.getEnd() - start, `${n.name.text}: ${text}`]);
        }
        return;
      }
      ts.forEachChild(n, (c) => visit(c, locals));
    };
    visit(node, env.locals ?? new Set());
    edits.sort((a, b) => b[0] - a[0]);
    let text = node.getText();
    for (const [s, e, r] of edits) text = text.slice(0, s) + r + text.slice(e);
    return text;
  }
  return { rw, scope, cur };
}

const escTs = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
const attrQuote = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const escText = (s, fw) =>
  fw === "ng"
    ? s.replace(/@/g, "&#64;").replace(/\{/g, "&#123;").replace(/\}/g, "&#125;")
    : s.replace(/\{\{/g, "{ {");

/** Angular's templates can't hold arrows, `new`, spreads, regexes, template strings and the like. */
function ngIllegal(node) {
  let bad = false;
  const walk = (x) => {
    if (bad) return;
    if (
      ts.isArrowFunction(x) ||
      ts.isFunctionExpression(x) ||
      ts.isNewExpression(x) ||
      ts.isTemplateExpression(x) ||
      ts.isNoSubstitutionTemplateLiteral(x) ||
      ts.isSpreadElement(x) ||
      ts.isSpreadAssignment(x) ||
      ts.isRegularExpressionLiteral(x) ||
      ts.isTypeOfExpression(x) ||
      ts.isVoidExpression(x) ||
      (ts.isObjectLiteralExpression(x) && false)
    )
      bad = true;
    else ts.forEachChild(x, walk);
  };
  walk(node);
  return bad;
}

export function convert(code, fw) {
  const info = analyse(code);
  const { rw } = makeRewriter(info, fw);
  const hoisted = []; // Angular getters and handlers, Vue handlers
  let counter = 0;
  const alias = new Map();
  const loopVars = new Map(); // name -> text to pass when a hoisted function needs it

  const usedLoopVars = (node) => {
    const names = [];
    const walk = (x) => {
      if (
        ts.isIdentifier(x) &&
        loopVars.has(x.text) &&
        !(ts.isPropertyAccessExpression(x.parent) && x.parent.name === x) &&
        !names.includes(x.text)
      )
        names.push(x.text);
      ts.forEachChild(x, walk);
    };
    walk(node);
    return names;
  };

  const tplExpr = (node, extraSubst) => {
    const env = { mode: "template", subst: new Map([...alias, ...(extraSubst ?? [])]) };
    if (fw === "ng" && ngIllegal(unparen(node))) {
      const name = `view${++counter}`;
      const used = usedLoopVars(unparen(node));
      const body = rw(unparen(node), { mode: "script" });
      if (used.length) {
        hoisted.push({
          kind: "method",
          name,
          params: used.join(", "),
          body: `{ return ${body}; }`,
        });
        return `${name}(${used.map((u) => loopVars.get(u)).join(", ")})`;
      }
      hoisted.push({ kind: "getter", name, body });
      return name;
    }
    return rw(unparen(node), env);
  };

  const handler = (node, tag) => {
    const expr = unparen(node);
    if (ts.isIdentifier(expr)) {
      const m = info.methods.get(expr.text);
      if (fw === "vue") return expr.text;
      const fn = m?.node;
      const hasParam = fn && fn.parameters.length > 0;
      return `${expr.text}(${hasParam ? "$event" : ""})`;
    }
    if (ts.isArrowFunction(expr) || ts.isFunctionExpression(expr)) {
      const params = expr.parameters.map((p) => p.name.getText());
      const inlineable = !ts.isBlock(expr.body) && !(fw === "ng" && ngIllegal(expr.body));
      if (inlineable) {
        const subst = new Map(alias);
        if (params[0]) subst.set(params[0], "$event");
        let text = rw(expr.body, { mode: "template", subst });
        if (fw === "ng") text = text.replace(/\$event\.target/g, "$any($event.target)");
        return text;
      }
      const name = `on${++counter}`;
      const used = usedLoopVars(expr.body).filter((u) => !params.includes(u));
      const bodyText = ts.isBlock(expr.body)
        ? rw(expr.body, { mode: "script" })
        : `{ ${rw(expr.body, { mode: "script" })}; }`;
      const allParams = [...used, ...params];
      hoisted.push({ kind: "method", name, params: allParams.join(", "), body: bodyText });
      const args = [...used.map((u) => loopVars.get(u)), ...(params.length ? ["$event"] : [])];
      return `${name}(${args.join(", ")})`;
    }
    fail("handler form " + K[expr.kind]);
  };

  const evName = (attr, tag, type) => {
    const raw = attr.slice(2);
    let ev = raw.toLowerCase();
    if (ev === "change")
      ev = tag === "select" || type === "checkbox" || type === "radio" ? "change" : "input";
    return ev;
  };

  function attrsOf(el, ctx) {
    const props = el.attributes.properties;
    const out = [];
    const attrByName = new Map();
    for (const a of props) {
      if (ts.isJsxSpreadAttribute(a)) fail("spread attribute");
      attrByName.set(a.name.text, a);
    }
    const tag = el.tagName.getText();
    const type =
      attrByName.get("type")?.initializer && ts.isStringLiteral(attrByName.get("type").initializer)
        ? attrByName.get("type").initializer.text
        : null;
    const handled = new Set();
    // value + onChange pair => two-way binding
    for (const prop of ["value", "checked"]) {
      const v = attrByName.get(prop);
      const c = attrByName.get("onChange");
      if (
        !v ||
        !c ||
        !v.initializer ||
        !ts.isJsxExpression(v.initializer) ||
        !c.initializer?.expression
      )
        continue;
      const ve = v.initializer.expression;
      const ce = unparen(c.initializer.expression);
      if (!ts.isIdentifier(ve) || !info.states.has(ve.text)) continue;
      if (!ts.isArrowFunction(ce) || ts.isBlock(ce.body)) continue;
      const body = ce.body;
      const want = prop === "value" ? "value" : "checked";
      const p = ce.parameters[0]?.name.getText();
      if (
        ts.isCallExpression(body) &&
        ts.isIdentifier(body.expression) &&
        info.setters.get(body.expression.text) === ve.text &&
        body.arguments.length === 1 &&
        body.arguments[0].getText().replace(/\s/g, "") === `${p}.target.${want}`
      ) {
        const state = ve.text;
        if (fw === "vue") out.push(`v-model="${state}"`);
        else {
          const ev = prop === "checked" || tag === "select" ? "change" : "input";
          out.push(`[${prop}]="${state}"`, `(${ev})="${state} = $any($event.target).${want}"`);
        }
        handled.add(prop);
        handled.add("onChange");
      }
    }
    for (const a of props) {
      const name = a.name.text;
      if (handled.has(name) || name === "key") continue;
      let jsxName = name === "className" ? "class" : name === "htmlFor" ? "for" : name;
      if (/^on[A-Z]/.test(name)) {
        const ev = evName(name, tag, type);
        const h = handler(a.initializer.expression, tag);
        out.push(fw === "vue" ? `@${ev}="${attrQuote(h)}"` : `(${ev})="${attrQuote(h)}"`);
        continue;
      }
      if (!a.initializer) {
        out.push(jsxName);
        continue;
      }
      if (ts.isStringLiteral(a.initializer)) {
        out.push(`${jsxName}="${attrQuote(a.initializer.text)}"`);
        continue;
      }
      const e = a.initializer.expression;
      if (name === "style") fail("style object");
      if (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) {
        out.push(`${jsxName}="${attrQuote(e.text)}"`);
        continue;
      }
      const t = tplExpr(e);
      const dyn =
        fw === "vue"
          ? `:${jsxName}`
          : `[${jsxName === "class" ? "class" : jsxName === "for" ? "htmlFor" : jsxName}]`;
      out.push(`${dyn}="${attrQuote(t)}"`);
    }
    return out;
  }

  const pad = (n) => "  ".repeat(n);

  /** The text of JSX text as React reads it: lines are trimmed and joined by one space. */
  const jsxText = (raw) => {
    const lines = raw.split(/\r\n|\n|\r/);
    const out = [];
    lines.forEach((line, i) => {
      let l = line.replace(/\t/g, " ");
      if (i > 0) l = l.replace(/^ +/, "");
      if (i < lines.length - 1) l = l.replace(/ +$/, "");
      if (l) out.push(l);
    });
    return out.join(" ");
  };

  /** Children of an element or fragment, as lines of template. */
  function children(nodes, depth) {
    const lines = [];
    let run = "";
    const flush = () => {
      const t = run.trim();
      if (t) lines.push(pad(depth) + t);
      run = "";
    };
    for (const c of nodes) {
      if (ts.isJsxText(c)) run += escText(jsxText(c.text), fw);
      else if (ts.isJsxExpression(c)) {
        const r = exprChild(c, depth);
        if (r.inline !== undefined) run += r.inline;
        else {
          flush();
          lines.push(...r.lines);
        }
      } else {
        flush();
        lines.push(...element(c, depth));
      }
    }
    flush();
    return lines;
  }

  function element(el, depth, extra = {}) {
    if (ts.isJsxFragment(el)) {
      if (extra.vFor || extra.cond) fail("directive on fragment handled by caller");
      return children(el.children, depth);
    }
    const open = ts.isJsxElement(el) ? el.openingElement : el;
    const tag = open.tagName.getText();
    if (/^[A-Z]/.test(tag)) fail("component element " + tag);
    const attrs = attrsOf(open, {});
    const head = [tag, ...(extra.attrs ?? []), ...attrs].join(" ");
    if (ts.isJsxSelfClosingElement(el)) {
      return [
        /^(input|br|hr|img)$/.test(tag)
          ? `${pad(depth)}<${head} />`
          : `${pad(depth)}<${head}></${tag}>`,
      ];
    }
    const inner = children(el.children, depth + 1);
    if (inner.length === 0) return [`${pad(depth)}<${head}></${tag}>`];
    if (
      inner.length === 1 &&
      !inner[0].trim().startsWith("<") &&
      !inner[0].trim().startsWith("@") &&
      inner[0].trim().length < 60
    ) {
      return [`${pad(depth)}<${head}>${inner[0].trim()}</${tag}>`];
    }
    return [`${pad(depth)}<${head}>`, ...inner, `${pad(depth)}</${tag}>`];
  }

  const single = (n) => {
    n = unparen(n);
    return isJsx(n) ? n : null;
  };

  /** A node that is shown only sometimes, wrapped for the target. */
  function wrapIf(cond, nodes, depth, kind = "if") {
    // nodes: JSX node (element or fragment)
    if (fw === "ng") {
      const head = kind === "else" ? "} @else {" : `@if (${cond}) {`;
      const inner = ts.isJsxFragment(nodes)
        ? children(nodes.children, depth + 1)
        : element(nodes, depth + 1);
      return { head, inner };
    }
    const dir = kind === "else" ? "v-else" : `v-if="${attrQuote(cond)}"`;
    if (ts.isJsxFragment(nodes))
      return { tpl: `${pad(depth)}<template ${dir}>`, inner: children(nodes.children, depth + 1) };
    return { lines: element(nodes, depth, { attrs: [dir] }) };
  }

  function exprChild(c, depth) {
    const e = c.expression;
    if (!e) {
      // a comment
      const m = /\{\s*\/\*([\s\S]*?)\*\/\s*\}/.exec(c.getText());
      return { lines: m ? [`${pad(depth)}<!--${m[1]}-->`] : [] };
    }
    const x = unparen(e);
    // list
    if (
      ts.isCallExpression(x) &&
      ts.isPropertyAccessExpression(x.expression) &&
      x.expression.name.text === "map" &&
      x.arguments.length === 1 &&
      containsJsx(x.arguments[0])
    ) {
      const cb = x.arguments[0];
      if (!ts.isArrowFunction(cb)) fail("map callback");
      let body = cb.body;
      const aliasNames = [];
      if (ts.isBlock(body)) {
        const sts = body.statements;
        const last = sts[sts.length - 1];
        if (!last || !ts.isReturnStatement(last)) fail("map block body");
        for (const st of sts.slice(0, -1)) {
          if (!ts.isVariableStatement(st)) fail("map block statement");
          for (const d of st.declarationList.declarations) {
            alias.set(d.name.text, `(${tplExpr(d.initializer)})`);
            aliasNames.push(d.name.text);
          }
        }
        body = last.expression;
      }
      const node = single(body);
      if (!node) fail("map body not JSX");
      const list = tplExpr(x.expression.expression);
      const registered = [];
      const params = cb.parameters.map((p, pi) => {
        if (ts.isIdentifier(p.name)) {
          loopVars.set(p.name.text, p.name.text);
          registered.push(p.name.text);
          return p.name.text;
        }
        if (fw === "vue") {
          const names = new Set();
          bindingNames(p.name, names);
          for (const n of names) (loopVars.set(n, n), registered.push(n));
          return p.name.getText();
        }
        const synth = `row${++counter}`;
        loopVars.set(synth, synth);
        registered.push(synth);
        if (ts.isArrayBindingPattern(p.name)) {
          p.name.elements.forEach((el, i) => {
            if (!ts.isOmittedExpression(el)) {
              alias.set(el.name.text, `${synth}[${i}]`);
              loopVars.set(el.name.text, `${synth}[${i}]`);
              aliasNames.push(el.name.text);
              registered.push(el.name.text);
            }
          });
        } else {
          for (const el of p.name.elements) {
            const prop = (el.propertyName ?? el.name).text;
            alias.set(el.name.text, `${synth}.${prop}`);
            loopVars.set(el.name.text, `${synth}.${prop}`);
            aliasNames.push(el.name.text);
            registered.push(el.name.text);
          }
        }
        return synth;
      });
      const open = ts.isJsxElement(node)
        ? node.openingElement
        : ts.isJsxSelfClosingElement(node)
          ? node
          : null;
      if (!open) fail("map of fragment");
      const keyAttr = open.attributes.properties.find(
        (a) => ts.isJsxAttribute(a) && a.name.text === "key",
      );
      const keyExpr = keyAttr?.initializer?.expression;
      const locals = new Set(params);
      const keyText = keyExpr
        ? rw(keyExpr, { mode: "template", locals, subst: new Map(alias) })
        : null;
      try {
        if (fw === "vue") {
          const iter = params.length > 1 ? `(${params.join(", ")})` : params[0];
          const attrs = [`v-for="${iter} in ${attrQuote(list)}"`];
          attrs.push(`:key="${attrQuote(keyText ?? params[1] ?? "undefined")}"`);
          return { lines: elementWithLocals(node, depth, { attrs }) };
        }
        const head = `@for (${params[0]} of ${list}; track ${!keyText || keyText === params[1] ? "$index" : keyText}${params[1] ? `; let ${params[1]} = $index` : ""}) {`;
        const inner = elementWithLocals(node, depth + 1, {});
        return { lines: [pad(depth) + head, ...inner, pad(depth) + "}"] };
      } finally {
        for (const n of aliasNames) alias.delete(n);
        for (const n of registered) loopVars.delete(n);
      }
    }
    // && and ?:
    if (
      ts.isBinaryExpression(x) &&
      x.operatorToken.kind === K.AmpersandAmpersandToken &&
      single(x.right)
    ) {
      const cond = tplExpr(x.left);
      return { lines: emitIf(cond, single(x.right), null, depth) };
    }
    if (
      ts.isConditionalExpression(x) &&
      (single(x.whenTrue) ||
        single(x.whenFalse) ||
        x.whenTrue.kind === K.NullKeyword ||
        x.whenFalse.kind === K.NullKeyword) &&
      (containsJsx(x.whenTrue) || containsJsx(x.whenFalse))
    ) {
      const cond = tplExpr(x.condition);
      const t = single(x.whenTrue);
      const f = single(x.whenFalse);
      if (!t && x.whenTrue.kind !== K.NullKeyword) fail("conditional branch is text");
      if (!f && x.whenFalse.kind !== K.NullKeyword) fail("conditional branch is text");
      if (t && f) return { lines: emitIf(cond, t, f, depth) };
      if (t) return { lines: emitIf(cond, t, null, depth) };
      return { lines: emitIf(`!(${cond})`, f, null, depth) };
    }
    if (containsJsx(x)) fail("JSX inside an expression: " + x.getText().slice(0, 40));
    const t = tplExpr(x);
    return { inline: `{{ ${t} }}` };
  }

  const elementWithLocals = (node, depth, extra) => element(node, depth, extra);

  function emitIf(cond, yes, no, depth) {
    if (fw === "ng") {
      const a = wrapIf(cond, yes, depth);
      const out = [pad(depth) + a.head, ...a.inner];
      if (no) {
        const b = wrapIf(cond, no, depth, "else");
        out.push(pad(depth) + b.head, ...b.inner);
      }
      out.push(pad(depth) + "}");
      return out;
    }
    const out = [];
    const a = wrapIf(cond, yes, depth);
    if (a.lines) out.push(...a.lines);
    else out.push(a.tpl, ...a.inner, `${pad(depth)}</template>`);
    if (no) {
      const b = wrapIf(cond, no, depth, "else");
      if (b.lines) out.push(...b.lines);
      else out.push(b.tpl, ...b.inner, `${pad(depth)}</template>`);
    }
    return out;
  }

  // the root JSX
  const root = single(info.returns);
  if (!root) fail("component does not return JSX");
  const d0 = fw === "vue" ? 1 : 2;
  let tplLines;
  if (info.early) {
    const early = single(info.early.jsx);
    if (!early) fail("early return is not JSX");
    tplLines = emitIf(tplExpr(info.early.cond), early, root, d0);
  } else tplLines = ts.isJsxFragment(root) ? children(root.children, d0) : element(root, d0);

  // script parts
  const rwScript = (n) => rw(n, { mode: "script" });
  const blockText = (d) => {
    const inner = d.block.statements
      .map((st) => rw(st, { mode: "script", locals: new Set([d.name]) }))
      .join("\n");
    return `${inner}\nreturn ${d.name};`
      .split("\n")
      .map((l) => "    " + l)
      .join("\n");
  };
  const moduleItems = info.order
    .filter((o) => o.kind === "module")
    .map((o) => info.module.get(o.name));

  if (fw === "vue") {
    const imports = new Set();
    const body = [];
    for (const m of moduleItems) body.push(m.stmt.getText());
    for (const o of info.order) {
      if (o.kind === "state") {
        imports.add("ref");
        const s = info.states.get(o.name);
        body.push(`const ${o.name} = ref(${s.init ? rwScript(s.init) : ""});`);
      } else if (o.kind === "derived") {
        imports.add("computed");
        const d = info.derived.get(o.name);
        if (d.block) body.push(`const ${o.name} = computed(() => {\n${blockText(d, "vue")}\n});`);
        else {
          if (containsJsx(d.node)) fail("derived JSX");
          body.push(`const ${o.name} = computed(() => ${rwScript(d.node)});`);
        }
      } else if (o.kind === "method") {
        const m = info.methods.get(o.name).node;
        if (ts.isFunctionDeclaration(m)) body.push(rwScript(m));
        else body.push(`const ${o.name} = ${rwScript(m)};`);
      }
    }
    for (const h of hoisted) {
      if (h.kind === "method") body.push(`function ${h.name}(${h.params}) ${h.body}`);
    }
    const head = imports.size
      ? `import { ${[...imports].sort((a, b) => b.localeCompare(a)).join(", ")} } from "vue";\n\n`
      : "";
    const script =
      body.length || head ? `<script setup>\n${head}${body.join("\n\n")}\n</script>\n\n` : "";
    return { "App.vue": `${script}<template>\n${tplLines.join("\n")}\n</template>\n` };
  }

  // Angular
  const typeOf = (init) =>
    init && ts.isArrayLiteralExpression(init) && init.elements.length === 0
      ? ": any[]"
      : init && init.kind === K.NullKeyword
        ? ": any"
        : "";
  const members = [];
  for (const m of moduleItems) {
    const d = m.node;
    if (m.fn) {
      const text = rwScript(d);
      members.push(text.replace(/^function\s+/, ""));
    } else {
      const init = d.initializer;
      if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
        members.push(`${d.name.text} = ${rwScript(init)};`);
      } else members.push(`${d.name.text} = ${init ? rwScript(init) : "undefined"};`);
    }
  }
  for (const o of info.order) {
    if (o.kind === "state") {
      const s = info.states.get(o.name);
      members.push(`${o.name}${typeOf(s.init)} = ${s.init ? rwScript(s.init) : "undefined"};`);
    } else if (o.kind === "derived") {
      const d = info.derived.get(o.name);
      if (d.block) members.push(`get ${o.name}() {\n${blockText(d, "ng")}\n  }`);
      else members.push(`get ${o.name}() {\n    return ${rwScript(d.node)};\n  }`);
    } else if (o.kind === "method") {
      const m = info.methods.get(o.name).node;
      if (ts.isFunctionDeclaration(m)) members.push(rwScript(m).replace(/^function\s+/, ""));
      else {
        const text = rwScript(m);
        members.push(`${o.name} = ${text};`);
      }
    }
  }
  for (const h of hoisted) {
    if (h.kind === "getter") members.push(`get ${h.name}() {\n    return ${h.body};\n  }`);
    else members.push(`${h.name}(${h.params}) ${h.body}`);
  }
  const tpl = escTs(tplLines.join("\n"));
  const cls = members.length ? `\n  ${members.join("\n\n  ")}\n` : "";
  return {
    "app.component.ts": `import { Component } from "@angular/core";\n\n@Component({\n  selector: "app-root",\n  template: \`\n${tpl}\n  \`,\n})\nexport class AppComponent {${cls}}\n`,
  };
}
