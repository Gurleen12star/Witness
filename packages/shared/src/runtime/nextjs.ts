/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;
declare const __cache: Record<string, unknown>;
declare const __defs: Record<string, { toString(): string }>;
declare function __find(path: string): string | null;
declare function __load(path: string): any;
declare function __dir(path: string): string;
declare function __join(dir: string, request: string): string;

import { reactBaseSource } from "./react.js";

/** The file a Next.js task starts from: the home page of the app. */
export const NEXT_ENTRY = "app/page.jsx";

/** True when the files hold at least one page (`app/page.jsx`, `app/courses/page.jsx`, ...). */
export const hasNextPage = (files: Record<string, string | undefined>): boolean =>
  Object.keys(files).some((name) => /^app\/(?:.+\/)?page\.(?:jsx?|tsx?)$/.test(name));

/**
 * A teaching version of the Next.js App Router, on top of React 18 (which has already been loaded
 * as the globals `React` and `ReactDOM`, with the small React Router the React course uses).
 * What it does, with the names and behaviour of Next.js:
 *
 *  - routes from folders: `app/**\/page.jsx`, with `[id]` and `[...slug]` segments, `(groups)`,
 *    nested `layout.jsx`, `loading.jsx`, `not-found.jsx` and `error.jsx`;
 *  - Server Components by default: the page, layouts and components may be `async`, and a file that
 *    uses state, effects or event handlers without `"use client"` is an error, as in Next.js;
 *  - route handlers: `app/**\/route.js` answers `fetch("/api/...")` from the app itself;
 *  - `next/link`, `next/navigation`, `next/image`, `next/dynamic`, `next/cache`, `next/server`,
 *    `next/font`, `metadata` and `generateMetadata`, and `<form action={serverAction}>`.
 *
 * It is not Next.js: there is no server, no streaming and no bundler. Written as a function so
 * it's type-checked, then sent as its own source text, after React and the student's files.
 */
function nextRuntime() {
  const g = globalThis as any;
  const React = g.React;
  const ReactDOM = g.ReactDOM;
  const h = React.createElement;
  const { useState, useEffect, useContext, useMemo, createContext, Fragment, Component } = React;
  const rr = __builtins["react-router-dom"] as any;

  /* ----------------------------------------------------------------------- the files */

  const EXT = ["jsx", "tsx", "js", "ts"];
  const has = (path: string) => path in __defs;
  const special = (dir: string, name: string): string | null => {
    for (const ext of EXT) if (has(`${dir}${name}.${ext}`)) return `${dir}${name}.${ext}`;
    return null;
  };

  type Segment =
    | { kind: "static"; value: string }
    | { kind: "param"; name: string }
    | { kind: "rest"; name: string };

  const segmentsOf = (dir: string): Segment[] =>
    dir
      .split("/")
      .filter((part) => part !== "" && !/^\(.*\)$/.test(part))
      .map((part): Segment => {
        const rest = /^\[\.\.\.(\w+)\]$/.exec(part);
        if (rest) return { kind: "rest", name: rest[1] as string };
        const param = /^\[(\w+)\]$/.exec(part);
        if (param) return { kind: "param", name: param[1] as string };
        return { kind: "static", value: part };
      });

  type Route = {
    segments: Segment[];
    dir: string;
    file: string;
    layouts: string[];
    loading: string | null;
    error: string | null;
    notFound: string | null;
  };
  type Handler = { segments: Segment[]; file: string };

  const discover = () => {
    const pages: Route[] = [];
    const handlers: Handler[] = [];
    for (const path of Object.keys(__defs)) {
      const page = /^app\/((?:.*\/)?)page\.(?:jsx|tsx|js|ts)$/.exec(path);
      if (page) {
        const dir = page[1] as string;
        const chain: string[] = [""];
        let walked = "";
        for (const part of dir.split("/").filter(Boolean)) {
          walked += part + "/";
          chain.push(walked);
        }
        const layouts: string[] = [];
        let loading: string | null = null;
        let error: string | null = null;
        let notFound: string | null = null;
        for (const prefix of chain) {
          const folder = `app/${prefix}`;
          const layout = special(folder, "layout");
          if (layout) layouts.push(layout);
          loading = special(folder, "loading") ?? loading;
          error = special(folder, "error") ?? error;
          notFound = special(folder, "not-found") ?? notFound;
        }
        pages.push({
          segments: segmentsOf(dir),
          dir,
          file: path,
          layouts,
          loading,
          error,
          notFound,
        });
        continue;
      }
      const route = /^app\/((?:.*\/)?)route\.(?:jsx|tsx|js|ts)$/.exec(path);
      if (route) handlers.push({ segments: segmentsOf(route[1] as string), file: path });
    }
    return { pages, handlers };
  };

  const matchSegments = (segments: Segment[], pathname: string) => {
    const have = pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const params: Record<string, any> = {};
    let score = 0;
    for (let i = 0; i < segments.length; i += 1) {
      const want = segments[i] as Segment;
      if (want.kind === "rest") {
        if (have.length <= i) return null;
        params[want.name] = have.slice(i);
        return { params, score: score + 1 };
      }
      if (have[i] === undefined) return null;
      if (want.kind === "param") {
        params[want.name] = have[i];
        score += 2;
      } else if (want.value === have[i]) score += 3;
      else return null;
    }
    return have.length === segments.length ? { params, score: score + 100 } : null;
  };

  const best = <T extends { segments: Segment[] }>(list: T[], pathname: string) => {
    let found: { item: T; params: Record<string, any>; score: number } | null = null;
    for (const item of list) {
      const hit = matchSegments(item.segments, pathname);
      if (hit && (!found || hit.score > found.score)) found = { item, ...hit };
    }
    return found;
  };

  /* --------------------------------------------------------- server and client files */

  const CLIENT_ONLY =
    /\b(useState|useEffect|useReducer|useRef|useContext|useLayoutEffect|useRouter|usePathname|useSearchParams|useParams|useTransition|useOptimistic)\b(?:\)?\s*\(|\.call\()/;
  const HANDLER =
    /\bon(?:Click|Change|Submit|Input|KeyDown|KeyUp|Focus|Blur|MouseEnter|MouseLeave)\s*:/;

  const bodyOf = (path: string) => {
    const text = String(__defs[path]);
    return text.slice(text.indexOf("{") + 1);
  };
  const isClient = (path: string) =>
    /(?:^|[;{}\n])\s*["']use client["']\s*(?:;|\n|$)/.test(bodyOf(path));
  const importsOf = (path: string) => {
    const out: string[] = [];
    for (const m of bodyOf(path).matchAll(/require\(["'](\.[^"']*)["']\)/g)) {
      const found = __find(__join(__dir(path), m[1] as string));
      if (found) out.push(found);
    }
    return out;
  };

  /** Server Components can't use state, effects or event handlers, so say so, as Next.js does. */
  const checkServerFiles = (entries: string[]) => {
    const seen = new Set<string>();
    const visit = (path: string) => {
      if (seen.has(path)) return;
      seen.add(path);
      if (isClient(path)) return;
      const body = bodyOf(path);
      const hook = CLIENT_ONLY.exec(body);
      if (hook)
        throw new Error(
          `You're importing a component that needs ${hook[1]}. It only works in a Client Component but none of its parents are marked with "use client", so they're Server Components by default. Add "use client" at the top of ${path}.`,
        );
      if (HANDLER.test(body))
        throw new Error(
          `Event handlers cannot be passed to Client Component props in ${path}. Add "use client" at the top of the file that handles the event.`,
        );
      for (const next of importsOf(path)) visit(next);
    };
    for (const entry of entries) visit(entry);
  };

  /* ------------------------------------------------------------------------ responses */

  class Reply {
    status: number;
    ok: boolean;
    headers: any;
    body: string;
    constructor(body?: any, init?: any) {
      this.body = body === undefined || body === null ? "" : String(body);
      this.status = (init && init.status) || 200;
      this.ok = this.status >= 200 && this.status < 300;
      const table: Record<string, string> = {};
      const given = (init && init.headers) || {};
      for (const key of Object.keys(given)) table[key.toLowerCase()] = String(given[key]);
      this.headers = {
        get: (name: string) => table[String(name).toLowerCase()] ?? null,
        has: (name: string) => String(name).toLowerCase() in table,
        set: (name: string, value: string) => {
          table[String(name).toLowerCase()] = String(value);
        },
      };
    }
    json() {
      return Promise.resolve(JSON.parse(this.body));
    }
    text() {
      return Promise.resolve(this.body);
    }
    static json(data: unknown, init?: any) {
      const reply = new Reply(JSON.stringify(data), init);
      reply.headers.set("content-type", "application/json");
      return reply;
    }
    static redirect(to: string, status = 307) {
      const reply = new Reply("", { status });
      reply.headers.set("location", String(to));
      return reply;
    }
  }
  if (typeof g.Response !== "function") g.Response = Reply;
  const Responder: any = g.Response;
  const NextResponse = class extends Responder {
    static json(data: unknown, init?: any) {
      return Responder.json(data, init);
    }
  };
  __builtins["next/server"] = { NextResponse, NextRequest: class {} };

  /* ---------------------------------------------------------------- shared contexts */

  const ParamsContext = createContext({} as any);
  const VersionContext = createContext(0);
  const FallbackContext = createContext(null as any);
  let bump: () => void = () => undefined;

  const dig = (value: any) => (value && value.default !== undefined ? value.default : value);
  const isAsync = (type: any) =>
    typeof type === "function" && type.constructor && type.constructor.name === "AsyncFunction";
  const forPage = (value: Record<string, any>) => Object.assign(Promise.resolve(value), value);

  const stable = (props: any) => {
    try {
      return JSON.stringify(props, (key, value) =>
        key === "children" || typeof value === "function" ? undefined : value,
      );
    } catch {
      return String(Math.random());
    }
  };

  /** An `async` Server Component: run it, show the loading UI meanwhile, then show its result. */
  const asyncTypes = new Map<any, any>();
  const serverVersion = (type: any) => {
    let wrapper = asyncTypes.get(type);
    if (wrapper) return wrapper;
    wrapper = function AsyncServer(props: any) {
      const version = useContext(VersionContext);
      const fallback = useContext(FallbackContext);
      const [state, setState] = useState({ done: false, value: null as any, error: null as any });
      const key = stable(props);
      useEffect(() => {
        let live = true;
        Promise.resolve()
          .then(() => type(props))
          .then(
            (value: any) => live && setState({ done: true, value, error: null }),
            (error: any) => live && setState({ done: true, value: null, error }),
          );
        return () => {
          live = false;
        };
      }, [version, key]);
      if (state.error) throw state.error;
      return state.done ? state.value : fallback;
    };
    asyncTypes.set(type, wrapper);
    return wrapper;
  };

  class FormDataShim {
    list: [string, string][] = [];
    constructor(form?: any) {
      if (!form) return;
      for (const el of Array.from(form.querySelectorAll("input, select, textarea")) as any[]) {
        const name = el.name || el.getAttribute("name");
        if (!name) continue;
        const kind = String(el.type || "").toLowerCase();
        if ((kind === "checkbox" || kind === "radio") && !el.checked) continue;
        this.list.push([name, String(el.value ?? "")]);
      }
    }
    get(name: string) {
      return this.list.find((pair) => pair[0] === name)?.[1] ?? null;
    }
    getAll(name: string) {
      return this.list.filter((pair) => pair[0] === name).map((pair) => pair[1]);
    }
    has(name: string) {
      return this.list.some((pair) => pair[0] === name);
    }
    append(name: string, value: unknown) {
      this.list.push([name, String(value)]);
    }
    set(name: string, value: unknown) {
      this.list = this.list.filter((pair) => pair[0] !== name);
      this.list.push([name, String(value)]);
    }
    delete(name: string) {
      this.list = this.list.filter((pair) => pair[0] !== name);
    }
    entries() {
      return this.list[Symbol.iterator]();
    }
    forEach(fn: (value: string, key: string) => void) {
      for (const [key, value] of this.list) fn(value, key);
    }
    [Symbol.iterator]() {
      return this.list[Symbol.iterator]();
    }
  }
  if (typeof g.FormData !== "function") g.FormData = FormDataShim;
  if (g.window && typeof g.window.FormData !== "function") g.window.FormData = g.FormData;
  const formData = (form: any) => new g.FormData(form);

  /** Makes the JSX runtime understand `async` components and `<form action={fn}>`. */
  const fit = (type: any, props: any) => {
    if (isAsync(type)) return [serverVersion(type), props];
    if (type === "form" && props && typeof props.action === "function") {
      const { action, onSubmit, ...rest } = props;
      return [
        type,
        {
          ...rest,
          onSubmit: (event: any) => {
            if (onSubmit) onSubmit(event);
            event.preventDefault();
            const data = formData(event.currentTarget || event.target);
            Promise.resolve(action(data)).then(bump, bump);
          },
        },
      ];
    }
    return [type, props];
  };
  const runtime: any = __builtins["react/jsx-runtime"];
  const dev: any = __builtins["react/jsx-dev-runtime"];
  if (!runtime.__next) {
    const jsx = runtime.jsx;
    const jsxs = runtime.jsxs;
    const jsxDEV = dev.jsxDEV;
    runtime.jsx = (type: any, props: any, key: any) =>
      jsx(...(fit(type, props) as [any, any]), key);
    runtime.jsxs = (type: any, props: any, key: any) =>
      jsxs(...(fit(type, props) as [any, any]), key);
    dev.jsxDEV = (type: any, props: any, key: any) =>
      jsxDEV(...(fit(type, props) as [any, any]), key);
    runtime.__next = true;
  }

  /* ------------------------------------------------------------------- the next/* modules */

  const hrefOf = (href: any): string => {
    if (typeof href === "string") return href;
    const query = (href && href.query) || {};
    const search = Object.keys(query)
      .map((key) => encodeURIComponent(key) + "=" + encodeURIComponent(String(query[key])))
      .join("&");
    return (href?.pathname ?? "/") + (search ? "?" + search : "") + (href?.hash ?? "");
  };

  function Link(props: any) {
    const { href, replace, prefetch, scroll, children, ...rest } = props;
    void prefetch;
    void scroll;
    const to = hrefOf(href);
    if (/^[a-z][a-z0-9+.-]*:/i.test(to) || to.startsWith("//"))
      return h("a", { ...rest, href: to }, children);
    return h(rr.Link, { ...rest, to, replace }, children);
  }
  __builtins["next/link"] = { default: Link, __esModule: true };

  const useRouter = () => {
    const navigate = rr.useNavigate();
    return useMemo(
      () => ({
        push: (to: any) => navigate(hrefOf(to)),
        replace: (to: any) => navigate(hrefOf(to), { replace: true }),
        back: () => navigate(-1),
        forward: () => navigate(1),
        refresh: () => bump(),
        prefetch: () => undefined,
      }),
      [navigate],
    );
  };

  const REDIRECT = "NEXT_REDIRECT";
  const NOT_FOUND = "NEXT_NOT_FOUND";
  __builtins["next/navigation"] = {
    useRouter,
    usePathname: () => rr.useLocation().pathname,
    useParams: () => useContext(ParamsContext),
    useSearchParams: () => rr.useSearchParams()[0],
    redirect: (to: string) => {
      throw { digest: REDIRECT, to: hrefOf(to) };
    },
    permanentRedirect: (to: string) => {
      throw { digest: REDIRECT, to: hrefOf(to) };
    },
    notFound: () => {
      throw { digest: NOT_FOUND };
    },
  };

  function NextImage(props: any) {
    const { src, alt, width, height, fill, priority, quality, placeholder, ...rest } = props;
    void priority;
    void quality;
    void placeholder;
    const source = typeof src === "string" ? src : src && src.src;
    if (!source) throw new Error('Image is missing required "src" property.');
    if (alt === undefined)
      throw new Error(`Image with src "${source}" is missing required "alt" property.`);
    if (!fill && (width === undefined || height === undefined))
      throw new Error(
        `Image with src "${source}" is missing required "${width === undefined ? "width" : "height"}" property.`,
      );
    return h("img", {
      ...rest,
      src: source,
      alt,
      ...(fill ? { "data-fill": "true" } : { width, height }),
      loading: "lazy",
    });
  }
  __builtins["next/image"] = { default: NextImage, __esModule: true };

  __builtins["next/dynamic"] = {
    __esModule: true,
    default: (loader: () => Promise<any>, options?: any) =>
      function Dynamic(props: any) {
        const [Loaded, setLoaded] = useState(null as any);
        useEffect(() => {
          let live = true;
          loader().then((mod: any) => live && setLoaded(() => dig(mod)));
          return () => {
            live = false;
          };
        }, []);
        return Loaded ? h(Loaded, props) : options && options.loading ? h(options.loading) : null;
      },
  };

  __builtins["next/cache"] = {
    revalidatePath: () => bump(),
    revalidateTag: () => bump(),
    unstable_noStore: () => undefined,
  };

  const font = (name: string) => () => ({
    className: `font-${name.toLowerCase().replace(/_/g, "-")}`,
    variable: `--font-${name.toLowerCase().replace(/_/g, "-")}`,
    style: { fontFamily: name.replace(/_/g, " ") },
  });
  __builtins["next/font/google"] = new Proxy({}, { get: (_t, name) => font(String(name)) });
  __builtins["next/font/local"] = { __esModule: true, default: font("Local") };

  /* ----------------------------------------------------------------------- the pages */

  class Boundary extends Component {
    state = { error: null as any };
    static getDerivedStateFromError(error: any) {
      return { error };
    }
    render() {
      const props: any = this.props;
      const { error } = this.state as any;
      if (!error) return props.children;
      if (error.digest === REDIRECT) return h(Redirect, { to: error.to });
      if (error.digest === NOT_FOUND) return h(props.notFound || DefaultNotFound);
      if (props.errorPage)
        return h(props.errorPage, {
          error,
          reset: () => this.setState({ error: null }),
        });
      throw error;
    }
  }

  function Redirect(props: { to: string }) {
    const navigate = rr.useNavigate();
    useEffect(() => navigate(props.to, { replace: true }), [props.to]);
    return null;
  }

  function DefaultNotFound() {
    return h("div", null, h("h1", null, "404"), h("h2", null, "This page could not be found."));
  }

  /** The root layout may write `<html><body>`: show what is inside the body, as a browser page. */
  function RootLayout(props: any) {
    const tree = props.layout({ children: props.children, params: forPage(props.params) });
    const body =
      tree && tree.type === "html"
        ? React.Children.toArray(tree.props.children).find((el: any) => el && el.type === "body")
        : null;
    useEffect(() => {
      const doc = g.document;
      if (!body || !doc) return;
      if (tree.props.lang) doc.documentElement.setAttribute("lang", tree.props.lang);
      doc.body.className = body.props.className || "";
    }, []);
    return body ? h(Fragment, null, body.props.children) : tree;
  }

  const read = (file: string | null) => (file ? dig(__load(file)) : null);
  const named = (file: string, key: string) => {
    const mod = __load(file);
    return mod ? mod[key] : undefined;
  };

  const queryOf = (search: string) => {
    const out: Record<string, any> = {};
    for (const bit of search.replace(/^\?/, "").split("&")) {
      if (!bit) continue;
      const at = bit.indexOf("=");
      const key = decodeURIComponent((at < 0 ? bit : bit.slice(0, at)).replace(/\+/g, " "));
      const value = at < 0 ? "" : decodeURIComponent(bit.slice(at + 1).replace(/\+/g, " "));
      out[key] = key in out ? [].concat(out[key], value as any) : value;
    }
    return out;
  };

  /** The query of an address, with the methods of URLSearchParams that routes use. */
  const paramsOf = (search: string) => {
    const query = queryOf(search);
    const all = (key: string): string[] => (key in query ? [].concat(query[key]) : []);
    return {
      get: (key: string) => all(key)[0] ?? null,
      getAll: all,
      has: (key: string) => key in query,
      toString: () => search.replace(/^\?/, ""),
      forEach: (fn: (value: string, key: string) => void) => {
        for (const key of Object.keys(query)) for (const value of all(key)) fn(value, key);
      },
    };
  };

  const titleFrom = async (route: Route, params: any, search: any) => {
    let template = "";
    let title: string | null = null;
    for (const file of [...route.layouts, route.file]) {
      let meta = named(file, "metadata");
      const make = named(file, "generateMetadata");
      if (typeof make === "function")
        meta = await make({ params: forPage(params), searchParams: forPage(search) });
      if (!meta || meta.title === undefined) continue;
      if (typeof meta.title === "string") {
        title = template ? template.replace("%s", meta.title) : meta.title;
      } else if (meta.title && typeof meta.title === "object") {
        if (meta.title.template) template = meta.title.template;
        if (meta.title.absolute !== undefined) title = meta.title.absolute;
        else if (meta.title.default !== undefined) title = meta.title.default;
      }
    }
    return title;
  };

  function NextApp(props: { pages: Route[]; handlers: Handler[] }) {
    const location = rr.useLocation();
    const [version, setVersion] = useState(0);
    bump = () => setVersion((v: number) => v + 1);
    const found = useMemo(() => best(props.pages, location.pathname), [location.pathname]);
    const search = useMemo(() => queryOf(location.search), [location.search]);

    useEffect(() => {
      if (!found) return;
      let live = true;
      titleFrom(found.item, found.params, search).then((title) => {
        if (live && title !== null && g.document) g.document.title = title;
      });
      return () => {
        live = false;
      };
    }, [location.pathname, location.search, version]);

    const rootFile = special("app/", "layout");
    const notFound = read(special("app/", "not-found"));
    if (!found) {
      const content = h(notFound || DefaultNotFound);
      const layout = rootFile ? read(rootFile) : null;
      return typeof layout === "function" && !isAsync(layout)
        ? h(RootLayout, { layout, params: {}, children: content })
        : h("div", null, content);
    }

    const { item, params } = found;
    const Page = read(item.file);
    if (typeof Page !== "function")
      throw new Error(`${item.file} must export your page: export default function Page() { ... }`);
    const loadingFile = item.loading;
    const Loading = read(loadingFile);
    const fallback = Loading ? h(Loading) : null;

    let tree: any = h(
      FallbackContext.Provider,
      { value: fallback },
      h(isAsync(Page) ? serverVersion(Page) : Page, {
        params: forPage(params),
        searchParams: forPage(search),
      }),
    );
    tree = h(
      Boundary,
      {
        key: location.pathname + location.search,
        notFound: read(item.notFound),
        errorPage: read(item.error),
      },
      tree,
    );
    for (let i = item.layouts.length - 1; i >= 0; i -= 1) {
      const Layout = read(item.layouts[i] as string);
      if (typeof Layout !== "function") continue;
      if (item.layouts[i] === rootFile && !isAsync(Layout))
        tree = h(RootLayout, { layout: Layout, params, children: tree });
      else
        tree = h(
          isAsync(Layout) ? serverVersion(Layout) : Layout,
          { params: forPage(params) },
          tree,
        );
    }
    return h(
      VersionContext.Provider,
      { value: version },
      h(ParamsContext.Provider, { value: params }, tree),
    );
  }

  /* ------------------------------------------------------------- route handlers (fetch) */

  /**
   * Answers a request for one of the app's own routes from its route handler. Gives a function
   * that runs the handler (so the scenario can hold the answer), or null when no route matches.
   */
  const serveFor = (handlers: Handler[]) => (method: string, url: string, init: any) => {
    const path = url.replace(/^[a-z]+:\/\/[^/]+/i, "");
    const [pathname = "/", search = ""] = path.replace(/#.*$/, "").split("?");
    const hit = best(handlers, pathname);
    if (!hit) return null;
    return async () => {
      const handler = named(hit.item.file, method);
      if (typeof handler !== "function")
        return { status: 405, body: { error: "Method Not Allowed" } };
      const text = init && typeof init.body === "string" ? init.body : "";
      const request: any = {
        method,
        url,
        headers: {
          get: (name: string) => (init && init.headers ? (init.headers[name] ?? null) : null),
        },
        nextUrl: { pathname, search, searchParams: paramsOf(search) },
        json: () => Promise.resolve(text ? JSON.parse(text) : null),
        text: () => Promise.resolve(text),
      };
      try {
        const answer = await handler(request, { params: forPage(hit.params) });
        const body = await answer.text();
        let parsed: unknown = body;
        try {
          parsed = JSON.parse(body);
        } catch {
          // plain text stays text
        }
        return { status: answer.status ?? 200, body: parsed };
      } catch {
        return { status: 500, body: { error: "Internal Server Error" } };
      }
    };
  };

  /* ----------------------------------------------------------------------- starting */

  let root: any = null;
  g.__mountApp = () => {
    if (root) {
      root.unmount();
      root = null;
    }
    for (const key of Object.keys(__cache)) delete __cache[key];
    asyncTypes.clear();
    g.document.body.innerHTML = '<div id="root"></div>';
    const { pages, handlers } = discover();
    if (pages.length === 0)
      throw new Error("There is no page yet. Make app/page.jsx: it is the home page of the app.");
    checkServerFiles(pages.flatMap((page) => [page.file, ...page.layouts]));
    g.__serve = serveFor(handlers);
    root = ReactDOM.createRoot(g.document.getElementById("root"));
    root.render(h(rr.BrowserRouter, null, h(NextApp, { pages, handlers })));
  };
  // A check mounts the app itself for every scenario, with that scenario's mock answers in place;
  // a first mount without them would ask for data nothing answers.
  if (!g.__grading) g.__mountApp();
}

export const nextRuntimeSource = () => `${reactBaseSource()}(${nextRuntime.toString()})();\n`;
