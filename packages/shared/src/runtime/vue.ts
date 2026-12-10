/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;
declare const __cache: Record<string, unknown>;
declare function __find(path: string): string | null;
declare function __load(path: string): any;

/** The file a Vue task starts from: a single-file component, as in a real Vue project. */
export const VUE_ENTRY = "App.vue";

/** Removes the indentation every line shares, so a script a student indented reads like any other. */
function dedent(code: string): string {
  const lines = code.split("\n");
  let common = Infinity;
  for (const line of lines) {
    if (line.trim() === "") continue;
    common = Math.min(common, /^[ \t]*/.exec(line)?.[0].length ?? 0);
  }
  if (!Number.isFinite(common) || common === 0) return code;
  return lines
    .map((line) => line.slice(Math.min(common, /^[ \t]*/.exec(line)?.[0].length ?? 0)))
    .join("\n");
}

/**
 * Turns a `.vue` single-file component into a JavaScript module: the `<script>` runs as written,
 * the `<template>` becomes the component's template, and `<style>` is added to the page. Both
 * `export default { ... }` (options and `setup()`) and `<script setup>` are understood; scoped
 * styles are not (every style is global here).
 */
export function compileVue(source: string): string {
  const styles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1] ?? "");
  const script = /<script\b([^>]*)>([\s\S]*?)<\/script>/.exec(source);
  const rest = source
    .replace(/<script\b[\s\S]*?<\/script>/g, "")
    .replace(/<style\b[\s\S]*?<\/style>/g, "");
  const open = rest.indexOf("<template");
  const close = rest.lastIndexOf("</template>");
  const template =
    open >= 0 && close > open ? rest.slice(rest.indexOf(">", open) + 1, close).trim() : "";

  let head = "";
  let body = "const __comp = {};";
  if (script) {
    const code = dedent(script[2] ?? "");
    if (/\bsetup\b/.test(script[1] ?? "")) {
      const imports: string[] = [];
      const inner = code.replace(/^\s*import[\s\S]*?from\s+["'][^"']+["'];?[ \t]*$/gm, (line) => {
        imports.push(line.trim());
        return "";
      });
      const names = new Set<string>();
      const imported = new Set<string>();
      for (const line of imports) {
        const named = /import\s*(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from/.exec(line);
        if (named?.[1]) {
          names.add(named[1]);
          imported.add(named[1]);
        }
        for (const part of (named?.[2] ?? "").split(",")) {
          const bit = part.trim().split(/\s+as\s+/);
          const name = bit[bit.length - 1]?.trim();
          if (name) {
            names.add(name);
            imported.add(name);
          }
        }
      }
      for (const m of inner.matchAll(
        /^(?:const|let|var|function\*?|class|async function)\s+(\w+)/gm,
      ))
        if (m[1]) names.add(m[1]);
      for (const m of inner.matchAll(/^(?:const|let|var)\s*\{([^}]*)\}\s*=/gm))
        for (const part of (m[1] ?? "").split(",")) {
          const name = part
            .trim()
            .split(/\s*:\s*/)
            .pop()
            ?.split("=")[0]
            ?.trim();
          if (name) names.add(name);
        }
      for (const m of inner.matchAll(/^(?:const|let|var)\s*\[([^\]]*)\]\s*=/gm))
        for (const part of (m[1] ?? "").split(",")) {
          const name = part.trim().split("=")[0]?.trim();
          if (name && /^\w+$/.test(name)) names.add(name);
        }
      let options = "";
      const wired = inner
        .replace(/defineProps\(([\s\S]*?)\)(?=\s*;?\s*(?:\n|$))/, (_all, arg: string) => {
          options += `props: ${arg.trim() || "[]"}, `;
          return "__props";
        })
        .replace(/defineEmits\(([\s\S]*?)\)(?=\s*;?\s*(?:\n|$))/, (_all, arg: string) => {
          options += `emits: ${arg.trim() || "[]"}, `;
          return "__ctx.emit";
        });
      // A template compiled at run time finds components in `components`, not in what setup returns.
      const known = [...imported].filter((name) => /^[A-Z]/.test(name));
      if (known.length) options += `components: { ${known.join(", ")} }, `;
      head = imports.join("\n");
      body = `const __comp = { ${options}setup(__props, __ctx) {\n${wired}\nreturn { ${[...names].join(", ")} };\n} };`;
    } else {
      head = "";
      body = /export\s+default/.test(code)
        ? `${code.replace(/export\s+default/, "const __comp =")}\n;`
        : `${code}\nconst __comp = {};`;
    }
  }
  const css = styles.join("\n").trim();
  const style = css
    ? `if (typeof document !== "undefined" && document.head) { var __style = document.createElement("style"); __style.textContent = ${JSON.stringify(css)}; document.head.appendChild(__style); }\n`
    : "";
  return `${head}\n${body}\n${template ? `__comp.template = ${JSON.stringify(template)};\n` : ""}${style}export default __comp;\n`;
}

/**
 * Connects the student's files to Vue 3, which has already been loaded as the global `Vue` (the
 * full build, so templates compile in the browser and in the grading engine alike). It supplies
 * `vue`, a small `vue-router` and a small `pinia` to `require`, and `__mountApp()`, which starts
 * the app over from nothing: the first thing a scenario does.
 *
 * If the files include `main.js`, that file starts the app, as in a real project. Otherwise the
 * entry component is mounted for you.
 */
function vueRuntime(entry: string) {
  const g = globalThis as any;
  const Vue = g.Vue;
  const created: any[] = [];
  let failure: unknown = null;
  const remember = (error: unknown) => {
    if (failure === null) failure = error;
  };

  const wrapped = Object.create(Vue);
  wrapped.createApp = (...args: any[]) => {
    const app = Vue.createApp(...args);
    app.config.errorHandler = remember;
    app.config.warnHandler = () => undefined;
    created.push(app);
    return app;
  };
  __builtins["vue"] = wrapped;

  /* ------------------------------------------------------------------ vue-router (a small one) */
  const { ref, reactive, computed, h, inject, provide, defineComponent, markRaw } = Vue;
  const split = (full: string) => {
    const [pathPart = "/", queryPart = ""] = full.split("?");
    const query: Record<string, string> = {};
    for (const bit of queryPart.split("&")) {
      if (!bit) continue;
      const [k = "", v = ""] = bit.split("=");
      query[decodeURIComponent(k)] = decodeURIComponent(v);
    }
    return { path: pathPart.replace(/(.)\/+$/, "$1") || "/", query };
  };
  const compilePath = (pattern: string) => {
    const names: string[] = [];
    const source = pattern
      .split("/")
      .map((part) => {
        if (part === "*" || /^:\w+\(\.\*\)\*$/.test(part)) {
          names.push(part === "*" ? "pathMatch" : part.slice(1, part.indexOf("(")));
          return "(.*)";
        }
        if (part.startsWith(":")) {
          names.push(part.slice(1).replace(/[?*+]$/, ""));
          return "([^/]+)";
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("/");
    return { names, regex: new RegExp(`^${source || "/"}/?$`) };
  };
  const flatten = (routes: any[], prefix = "", parents: any[] = []) => {
    const out: any[] = [];
    for (const record of routes) {
      const full = record.path.startsWith("/")
        ? record.path
        : `${prefix}/${record.path}`.replace(/\/+/g, "/");
      const chain = [...parents, record];
      out.push({ record, full: full || "/", chain, ...compilePath(full || "/") });
      if (record.children) out.push(...flatten(record.children, full === "/" ? "" : full, chain));
    }
    return out;
  };
  const ROUTER = Symbol("router");
  const ROUTE = Symbol("route");
  const DEPTH = Symbol("depth");
  const createRouter = (options: any) => {
    const table = flatten(options.routes ?? []);
    const route = reactive({
      path: "/",
      fullPath: "/",
      name: undefined as unknown,
      params: {} as Record<string, string>,
      query: {} as Record<string, string>,
      meta: {} as Record<string, unknown>,
      matched: [] as any[],
    });
    const guards: any[] = [];
    const after: any[] = [];
    const resolve = (to: any) => {
      if (typeof to === "string") {
        const { path, query } = split(to);
        return { path, query, params: {}, name: undefined };
      }
      if (to.name !== undefined) {
        const hit = table.find((entry) => entry.record.name === to.name);
        if (!hit) throw new Error(`No route is named "${String(to.name)}"`);
        let path = hit.full;
        for (const [k, v] of Object.entries(to.params ?? {}))
          path = path.replace(new RegExp(`:${k}\\b[?*+]?`), String(v));
        return { path, query: to.query ?? {}, params: to.params ?? {}, name: to.name };
      }
      return { path: to.path ?? route.path, query: to.query ?? {}, params: {}, name: undefined };
    };
    const find = (path: string) => {
      for (const entry of table) {
        const m = entry.regex.exec(path);
        if (m) {
          const params: Record<string, string> = {};
          entry.names.forEach(
            (name: string, i: number) => (params[name] = decodeURIComponent(m[i + 1] ?? "")),
          );
          return { entry, params };
        }
      }
      return null;
    };
    const apply = (target: any, redirects = 0): any => {
      let hit = find(target.path);
      if (hit?.entry.record.redirect && redirects < 8) {
        const to = hit.entry.record.redirect;
        return apply(resolve(typeof to === "function" ? to(target) : to), redirects + 1);
      }
      const query = target.query as Record<string, string>;
      const search = Object.keys(query).length
        ? "?" +
          Object.entries(query)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
            .join("&")
        : "";
      const next = {
        path: target.path,
        fullPath: target.path + search,
        name: hit?.entry.record.name,
        params: hit ? hit.params : {},
        query,
        meta: Object.assign({}, ...(hit?.entry.chain.map((r: any) => r.meta ?? {}) ?? [])),
        matched: hit ? hit.entry.chain : [],
      };
      return next;
    };
    const run = async (to: any, replace: boolean) => {
      void replace;
      const next = apply(resolve(to));
      for (const guard of guards) {
        const answer = await guard(next, { ...route }, (v: unknown) => v);
        if (answer === false) return;
        if (typeof answer === "string" || (answer && typeof answer === "object")) {
          if (typeof answer === "string" ? answer !== next.fullPath : true)
            return run(answer, true);
        }
      }
      const from = { ...route };
      Object.assign(route, next);
      for (const hook of after) hook(next, from);
    };
    const router: any = {
      currentRoute: {
        get value() {
          return route;
        },
      },
      options,
      push: (to: any) => run(to, false),
      replace: (to: any) => run(to, true),
      back: () => undefined,
      go: () => undefined,
      resolve: (to: any) => {
        const r = apply(resolve(to));
        return { ...r, href: r.fullPath };
      },
      beforeEach: (fn: any) => {
        guards.push(fn);
      },
      afterEach: (fn: any) => {
        after.push(fn);
      },
      hasRoute: (name: string) => table.some((entry) => entry.record.name === name),
      isReady: () => Promise.resolve(),
      install(app: any) {
        app.provide(ROUTER, router);
        app.provide(ROUTE, route);
        app.component("RouterLink", RouterLink);
        app.component("RouterView", RouterView);
        app.config.globalProperties.$router = router;
        Object.defineProperty(app.config.globalProperties, "$route", { get: () => route });
        void run(g.__startPath || "/", true);
      },
    };
    return router;
  };
  const RouterLink = defineComponent({
    name: "RouterLink",
    props: { to: { type: [String, Object], required: true }, replace: Boolean },
    setup(props: any, { slots }: any) {
      const router: any = inject(ROUTER);
      const route: any = inject(ROUTE);
      return () => {
        const target = router.resolve(props.to);
        const active = route.path === target.path;
        return h(
          "a",
          {
            href: target.href,
            class: [
              "router-link",
              active ? "router-link-active" : "",
              active ? "router-link-exact-active" : "",
            ].filter(Boolean),
            onClick: (event: any) => {
              event.preventDefault?.();
              void (props.replace ? router.replace(props.to) : router.push(props.to));
            },
          },
          slots.default?.(),
        );
      };
    },
  });
  const RouterView = defineComponent({
    name: "RouterView",
    setup() {
      const route: any = inject(ROUTE);
      const depth: number = inject(DEPTH, 0);
      provide(DEPTH, depth + 1);
      return () => {
        const record = route.matched[depth];
        const component = record?.component;
        return component ? h(component) : null;
      };
    },
  });
  __builtins["vue-router"] = {
    createRouter,
    createWebHistory: () => ({}),
    createWebHashHistory: () => ({}),
    createMemoryHistory: () => ({}),
    RouterLink,
    RouterView,
    useRouter: () => inject(ROUTER),
    useRoute: () => inject(ROUTE),
  };

  /* ------------------------------------------------------------------------- pinia (a small one) */
  const stores = new WeakMap<object, Map<string, any>>();
  let activePinia: any = null;
  const createPinia = () => {
    const pinia: any = {
      install(app: any) {
        activePinia = pinia;
        app.provide("pinia", pinia);
      },
    };
    stores.set(pinia, new Map());
    activePinia = pinia;
    return pinia;
  };
  const defineStore = (id: string, definition: any, setup?: any) => {
    const body = typeof definition === "string" ? setup : definition;
    return () => {
      if (!activePinia) activePinia = createPinia();
      const registry = stores.get(activePinia) as Map<string, any>;
      const known = registry.get(id);
      if (known) return known;
      let store: any;
      if (typeof body === "function") {
        store = reactive(body());
      } else {
        const state = reactive(body.state ? body.state() : {});
        store = reactive({ ...state });
        for (const [name, getter] of Object.entries<any>(body.getters ?? {}))
          Object.defineProperty(store, name, {
            enumerable: true,
            get: () => getter.call(store, store),
          });
        for (const [name, action] of Object.entries<any>(body.actions ?? {}))
          store[name] = (...args: unknown[]) => action.apply(store, args);
        store.$reset = () => Object.assign(store, body.state ? body.state() : {});
      }
      store.$id = id;
      store.$patch = (change: any) => {
        if (typeof change === "function") change(store);
        else Object.assign(store, change);
      };
      registry.set(id, store);
      return store;
    };
  };
  const storeToRefs = (store: any) => {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(store))
      if (typeof store[key] !== "function" && !key.startsWith("$"))
        out[key] = computed({ get: () => store[key], set: (v: unknown) => (store[key] = v) });
    return out;
  };
  __builtins["pinia"] = { createPinia, defineStore, storeToRefs };
  void markRaw;
  void ref;

  g.__mountApp = () => {
    for (const app of created.splice(0)) {
      try {
        app.unmount();
      } catch {
        /* the app was already gone */
      }
    }
    for (const key of Object.keys(__cache)) delete __cache[key];
    activePinia = null;
    failure = null;
    g.document.body.innerHTML = '<div id="app"></div>';
    const main = __find("main.js");
    if (main) {
      __load(main);
    } else {
      const found = __find(entry);
      if (!found)
        throw new Error(
          `There is no ${entry}. Make a file with that name: it is where the app starts.`,
        );
      const mod = __load(found);
      const component = mod && mod.default ? mod.default : mod;
      wrapped.createApp(component).mount("#app");
    }
    if (failure !== null) throw failure;
  };
  g.__mountApp();
}

export const vueRuntimeSource = (entry: string = VUE_ENTRY) =>
  `(${vueRuntime.toString()})(${JSON.stringify(entry)});\n`;
