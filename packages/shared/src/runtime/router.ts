/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;

/**
 * A small version of React Router for React tasks: the parts a first real app uses (`Routes`,
 * `Route`, `Link`, `NavLink`, `Outlet`, `Navigate`, and the hooks `useParams`, `useNavigate`,
 * `useLocation` and `useSearchParams`), with the same names and behaviour. The path is kept in
 * memory, because the code runs in a frame with no address bar of its own.
 *
 * Provides it to `require` as `react-router-dom` and `react-router`. Written as a function so it's
 * type-checked, then sent as its own source text, before the student's code loads.
 */
function routerRuntime() {
  const g = globalThis as any;
  const React = g.React;
  const h = React.createElement;
  const { useContext, useState, useEffect, useMemo, useCallback, createContext, Children } = React;

  // The grading engine has no URLSearchParams of its own; a browser does.
  const Params: any =
    typeof g.URLSearchParams === "function"
      ? g.URLSearchParams
      : class {
          list: [string, string][] = [];
          constructor(init?: any) {
            if (typeof init === "string") {
              for (const pair of init.replace(/^\?/, "").split("&")) {
                if (!pair) continue;
                const at = pair.indexOf("=");
                const key = at < 0 ? pair : pair.slice(0, at);
                const value = at < 0 ? "" : pair.slice(at + 1);
                this.list.push([
                  decodeURIComponent(key.replace(/\+/g, " ")),
                  decodeURIComponent(value.replace(/\+/g, " ")),
                ]);
              }
            } else if (init && typeof init.forEach === "function" && !Array.isArray(init)) {
              init.forEach((value: string, key: string) => this.list.push([key, String(value)]));
            } else if (Array.isArray(init)) {
              for (const [key, value] of init) this.list.push([String(key), String(value)]);
            } else if (init && typeof init === "object") {
              for (const key of Object.keys(init)) this.list.push([key, String(init[key])]);
            }
          }
          get(key: string) {
            const found = this.list.find((pair) => pair[0] === key);
            return found ? found[1] : null;
          }
          getAll(key: string) {
            return this.list.filter((pair) => pair[0] === key).map((pair) => pair[1]);
          }
          has(key: string) {
            return this.list.some((pair) => pair[0] === key);
          }
          set(key: string, value: string) {
            this.delete(key);
            this.list.push([key, String(value)]);
          }
          append(key: string, value: string) {
            this.list.push([key, String(value)]);
          }
          delete(key: string) {
            this.list = this.list.filter((pair) => pair[0] !== key);
          }
          forEach(fn: (value: string, key: string) => void) {
            for (const [key, value] of this.list) fn(value, key);
          }
          toString() {
            return this.list
              .map((pair) => encodeURIComponent(pair[0]) + "=" + encodeURIComponent(pair[1]))
              .join("&");
          }
          [Symbol.iterator]() {
            return this.list[Symbol.iterator]();
          }
        };

  type Location = { pathname: string; search: string; hash: string };
  const RouterContext = createContext(null as any);
  const RouteContext = createContext({ params: {}, outlet: null, base: "" } as any);

  const clean = (path: string) => {
    const parts: string[] = [];
    for (const part of path.split("/")) {
      if (part === "" || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    return "/" + parts.join("/");
  };

  /** Splits "/a/b?x=1#top" into its three parts. */
  const parse = (to: string): Location => {
    let rest = String(to);
    let hash = "";
    let search = "";
    const hashAt = rest.indexOf("#");
    if (hashAt >= 0) {
      hash = rest.slice(hashAt);
      rest = rest.slice(0, hashAt);
    }
    const searchAt = rest.indexOf("?");
    if (searchAt >= 0) {
      search = rest.slice(searchAt);
      rest = rest.slice(0, searchAt);
    }
    return { pathname: rest, search, hash };
  };

  /** A target as a path: absolute as written, relative to where the route is. */
  const resolve = (to: any, base: string): Location => {
    if (typeof to === "object" && to !== null) {
      const where = {
        pathname: to.pathname ?? base,
        search: to.search ? (String(to.search).startsWith("?") ? to.search : "?" + to.search) : "",
        hash: to.hash ?? "",
      };
      return {
        ...where,
        pathname: clean(
          where.pathname.startsWith("/") ? where.pathname : base + "/" + where.pathname,
        ),
      };
    }
    const where = parse(to);
    if (where.pathname === "") return { ...where, pathname: base || "/" };
    const absolute = where.pathname.startsWith("/");
    return { ...where, pathname: clean(absolute ? where.pathname : base + "/" + where.pathname) };
  };

  const text = (where: Location) => where.pathname + where.search + where.hash;

  function Router(props: any) {
    const start = props.initialEntries?.[0] ?? g.__startPath ?? "/";
    const [state, setState] = useState(() => ({ entries: [text(resolve(start, "/"))], index: 0 }));
    const location: Location = useMemo(() => parse(state.entries[state.index]), [state]);
    const navigate = useCallback((to: any, options?: any) => {
      if (typeof to === "number") {
        setState((now: any) => ({
          ...now,
          index: Math.max(0, Math.min(now.entries.length - 1, now.index + to)),
        }));
        return;
      }
      const where = text(resolve(to, "/"));
      setState((now: any) =>
        options && options.replace
          ? { entries: [...now.entries.slice(0, now.index), where], index: now.index }
          : {
              entries: [...now.entries.slice(0, now.index + 1), where],
              index: now.index + 1,
            },
      );
    }, []);
    const value = useMemo(() => ({ location, navigate }), [location, navigate]);
    return h(RouterContext.Provider, { value }, props.children);
  }

  const useRouter = () => {
    const found = useContext(RouterContext);
    if (!found)
      throw new Error(
        "This needs a router around it: wrap your app in <BrowserRouter> (in App.jsx).",
      );
    return found;
  };

  /* ------------------------------------------------------------------------------ matching */

  type Route = { path?: string; index?: boolean; element: any; children: Route[] };
  const routesFrom = (children: any): Route[] => {
    const found: Route[] = [];
    Children.forEach(children, (child: any) => {
      if (!child || typeof child !== "object") return;
      if (child.type === Fragment) {
        found.push(...routesFrom(child.props.children));
        return;
      }
      found.push({
        path: child.props.path,
        index: Boolean(child.props.index),
        element: child.props.element,
        children: routesFrom(child.props.children),
      });
    });
    return found;
  };
  const Fragment = React.Fragment;

  type Branch = { chain: { route: Route; pattern: string }[]; pattern: string };
  const branchesOf = (routes: Route[], parent: string, chain: Branch["chain"]): Branch[] => {
    const out: Branch[] = [];
    for (const route of routes) {
      const pattern = route.index
        ? parent
        : route.path === undefined
          ? parent
          : route.path.startsWith("/")
            ? clean(route.path)
            : clean(parent + "/" + route.path);
      const next = [...chain, { route, pattern }];
      out.push({ chain: next, pattern });
      out.push(...branchesOf(route.children, pattern, next));
    }
    return out;
  };

  const matchPattern = (pattern: string, pathname: string) => {
    const want = pattern.split("/").filter(Boolean);
    const have = pathname.split("/").filter(Boolean);
    const params: Record<string, string> = {};
    for (let i = 0; i < want.length; i += 1) {
      const part = want[i] as string;
      if (part === "*") {
        params["*"] = have.slice(i).map(decodeURIComponent).join("/");
        return params;
      }
      if (have[i] === undefined) return null;
      if (part.startsWith(":")) params[part.slice(1)] = decodeURIComponent(have[i] as string);
      else if (part !== have[i]) return null;
    }
    return want.length === have.length ? params : null;
  };

  const scoreOf = (pattern: string, route: Route) => {
    let score = 0;
    for (const part of pattern.split("/").filter(Boolean))
      score += part === "*" ? -2 : part.startsWith(":") ? 3 : 10;
    return score + (route.index ? 2 : 0);
  };

  function Routes(props: any) {
    const { location } = useRouter();
    const parent = useContext(RouteContext);
    const branches = useMemo(
      () => branchesOf(routesFrom(props.children), parent.base || "", []),
      [props.children, parent.base],
    );
    let best: { branch: Branch; params: any; score: number } | null = null;
    for (const branch of branches) {
      const last = branch.chain[branch.chain.length - 1] as Branch["chain"][number];
      // A parent with children only stands alone when it has no index route to show.
      const params = matchPattern(branch.pattern, location.pathname);
      if (!params) continue;
      const score = scoreOf(branch.pattern, last.route);
      if (!best || score > best.score) best = { branch, params, score };
    }
    if (!best) return null;
    const found = best;
    let outlet: any = null;
    for (let i = found.branch.chain.length - 1; i >= 0; i -= 1) {
      const link = found.branch.chain[i] as Branch["chain"][number];
      const base = clean(
        link.pattern.replace(/\/\*$/, "").replace(/:([^/]+)/g, (_m, name) => found.params[name]),
      );
      outlet = h(
        RouteContext.Provider,
        { value: { params: { ...parent.params, ...found.params }, outlet, base } },
        link.route.element === undefined ? h(Outlet) : link.route.element,
      );
    }
    return outlet;
  }

  function Outlet() {
    return useContext(RouteContext).outlet;
  }
  const Route = () => {
    throw new Error("<Route> must be inside <Routes>.");
  };

  /* ------------------------------------------------------------------------------- links */

  function Link(props: any) {
    const { to, onClick, replace, children, ...rest } = props;
    const { navigate } = useRouter();
    const route = useContext(RouteContext);
    const where = resolve(to, route.base || "/");
    return h(
      "a",
      {
        ...rest,
        href: text(where),
        onClick: (event: any) => {
          if (onClick) onClick(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          navigate(text(where), { replace });
        },
      },
      children,
    );
  }

  function NavLink(props: any) {
    const { to, end, className, children, ...rest } = props;
    const { location } = useRouter();
    const route = useContext(RouteContext);
    const where = resolve(to, route.base || "/");
    const here = location.pathname;
    const isActive = end
      ? here === where.pathname
      : here === where.pathname ||
        here.startsWith(where.pathname === "/" ? "/" : where.pathname + "/");
    const given = typeof className === "function" ? className({ isActive }) : className;
    const joined = [given, isActive ? "active" : ""].filter(Boolean).join(" ");
    return h(
      Link,
      {
        ...rest,
        to,
        className: joined || undefined,
        "aria-current": isActive ? "page" : undefined,
      },
      typeof children === "function" ? children({ isActive }) : children,
    );
  }

  function Navigate(props: any) {
    const { navigate } = useRouter();
    const route = useContext(RouteContext);
    const where = text(resolve(props.to, route.base || "/"));
    useEffect(() => {
      navigate(where, { replace: props.replace !== false });
    }, [where]);
    return null;
  }

  /* ------------------------------------------------------------------------------- hooks */

  const useNavigate = () => {
    const { navigate } = useRouter();
    const route = useContext(RouteContext);
    return useCallback(
      (to: any, options?: any) =>
        typeof to === "number"
          ? navigate(to)
          : navigate(text(resolve(to, route.base || "/")), options),
      [navigate, route.base],
    );
  };
  const useParams = () => useContext(RouteContext).params;
  const useLocation = () => useRouter().location;
  const useSearchParams = () => {
    const { location, navigate } = useRouter();
    const params = useMemo(() => new Params(location.search), [location.search]);
    const set = useCallback(
      (next: any, options?: any) => {
        const value = typeof next === "function" ? next(new Params(location.search)) : next;
        const search = new Params(value).toString();
        navigate(location.pathname + (search ? "?" + search : ""), options);
      },
      [location.pathname, location.search, navigate],
    );
    return [params, set];
  };

  const api = {
    BrowserRouter: Router,
    HashRouter: Router,
    MemoryRouter: Router,
    Router,
    Routes,
    Route,
    Outlet,
    Link,
    NavLink,
    Navigate,
    useNavigate,
    useParams,
    useLocation,
    useSearchParams,
  };
  __builtins["react-router-dom"] = api;
  __builtins["react-router"] = api;
}

export const ROUTER_RUNTIME = `(${routerRuntime.toString()})();\n`;
