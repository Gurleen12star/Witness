/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;

/**
 * A small Express for Node tasks. It's written as a function, so it's type-checked, then sent as
 * its own source text: the same code runs in the student's browser and on the server, so a route
 * behaves the same in both. It covers what the course teaches: routes and methods, route
 * parameters and query strings, JSON bodies, middleware and `next`, routers, status codes and
 * error handlers. `__http(method, url, body, headers)` sends a request through the app the
 * student made and answers `{ status, headers, body }`.
 *
 * It is not Node's `http` and doesn't listen on a port: `app.listen` only calls its callback.
 * It must not use anything from outside itself.
 */
function expressRuntime() {
  const STATUS: Record<number, string> = {
    200: "OK",
    201: "Created",
    204: "No Content",
    301: "Moved Permanently",
    302: "Found",
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    422: "Unprocessable Entity",
    429: "Too Many Requests",
    500: "Internal Server Error",
  };
  const METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];
  let instance: any = null;

  const compile = (path: unknown, end: boolean) => {
    if (path instanceof RegExp) return { regex: path, keys: [] as string[] };
    const keys: string[] = [];
    let source = String(path)
      .replace(/[.+^$()|{}\\]/g, "\\$&")
      .replace(/\/:(\w+)\?/g, (_m, key: string) => {
        keys.push(key);
        return "(?:/([^/]+))?";
      })
      .replace(/:(\w+)/g, (_m, key: string) => {
        keys.push(key);
        return "([^/]+)";
      })
      .replace(/\*/g, "(.*)");
    if (source.length > 1 && source.endsWith("/")) source = source.slice(0, -1);
    const body = source === "/" && !end ? "" : source;
    return { regex: new RegExp(`^${body}${end ? "/?$" : "(?=/|$)"}`, "i"), keys };
  };

  const decode = (text: string) => {
    try {
      return decodeURIComponent(text.replace(/\+/g, " "));
    } catch {
      return text;
    }
  };
  const parseQuery = (search: string) => {
    const query: Record<string, string | string[]> = {};
    for (const pair of search.split("&")) {
      if (!pair) continue;
      const at = pair.indexOf("=");
      const key = decode(at < 0 ? pair : pair.slice(0, at));
      const value = at < 0 ? "" : decode(pair.slice(at + 1));
      const before = query[key];
      query[key] = before === undefined ? value : ([] as string[]).concat(before, value);
    }
    return query;
  };

  const settle = (result: any, next: (error?: unknown) => void) => {
    if (result && typeof result.then === "function")
      result.then(undefined, (error: unknown) => next(error ?? new Error("Rejected")));
  };

  const dispatch = (router: any, req: any, res: any, out: (error?: unknown) => void) => {
    let index = 0;
    const parentBase = req.baseUrl;
    const parentUrl = req.url;
    const next = (err?: unknown): void => {
      if (err === "route") err = undefined;
      if (err === "router") {
        req.baseUrl = parentBase;
        req.url = parentUrl;
        return out();
      }
      const layer = router.stack[index++];
      if (!layer) {
        req.baseUrl = parentBase;
        req.url = parentUrl;
        return out(err);
      }
      const path = req.url.split("?")[0] || "/";
      const match = layer.matcher.regex.exec(path);
      const wrongMethod =
        layer.method &&
        layer.method !== "*" &&
        layer.method !== req.method &&
        !(layer.method === "GET" && req.method === "HEAD");
      if (!match || wrongMethod) return next(err);
      const params = Object.assign({}, req.params);
      layer.matcher.keys.forEach((key: string, i: number) => {
        if (match[i + 1] !== undefined) params[key] = decode(match[i + 1]);
      });
      const previousParams = req.params;
      if (layer.method === null) {
        const rest = path.slice(match[0].length);
        const search = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
        req.baseUrl = parentBase + (match[0] === "/" ? "" : match[0]);
        req.url = (rest.startsWith("/") ? rest : `/${rest}`) + search;
      }
      req.params = params;
      let h = 0;
      const inner = (error?: unknown): void => {
        if (error === "route") return next();
        const fn = layer.handlers[h++];
        if (!fn) {
          req.params = previousParams;
          if (layer.method === null) {
            req.baseUrl = parentBase;
            req.url = parentUrl;
          }
          return next(error);
        }
        try {
          if (error) {
            if (fn.length === 4) return settle(fn(error, req, res, inner), inner);
            return inner(error);
          }
          if (fn.length === 4) return inner();
          if (typeof fn.handle === "function") return fn.handle(req, res, inner);
          settle(fn(req, res, inner), inner);
        } catch (thrown) {
          inner(thrown);
        }
      };
      inner(err);
    };
    next();
  };

  const Router = () => {
    const router: any = () => undefined;
    router.stack = [];
    router.settings = {};
    router.locals = {};
    const add = (method: string, path: unknown, handlers: unknown[]) => {
      const fns = ([] as unknown[]).concat(...handlers);
      for (const fn of fns)
        if (typeof fn !== "function")
          throw new TypeError(`Route handlers must be functions, but got ${typeof fn}.`);
      router.stack.push({ method, matcher: compile(path, true), handlers: fns });
      return router;
    };
    for (const method of METHODS) {
      router[method] = (path: unknown, ...handlers: unknown[]) => {
        if (method === "get" && handlers.length === 0 && typeof path === "string")
          return router.settings[path];
        return add(method.toUpperCase(), path, handlers);
      };
    }
    router.all = (path: unknown, ...handlers: unknown[]) => add("*", path, handlers);
    router.route = (path: unknown) => {
      const chain: any = {};
      for (const method of [...METHODS, "all"]) {
        chain[method] = (...handlers: unknown[]) => {
          router[method](path, ...handlers);
          return chain;
        };
      }
      return chain;
    };
    router.use = (...args: unknown[]) => {
      let path: unknown = "/";
      if (typeof args[0] === "string" || args[0] instanceof RegExp) path = args.shift();
      const fns = ([] as unknown[]).concat(...args);
      for (const fn of fns)
        if (typeof fn !== "function")
          throw new TypeError(`app.use() needs a function, but got ${typeof fn}.`);
      router.stack.push({ method: null, matcher: compile(path, false), handlers: fns });
      return router;
    };
    router.set = (key: string, value: unknown) => {
      router.settings[key] = value;
      return router;
    };
    router.listen = (port: unknown, callback?: () => void) => {
      (globalThis as any).__listening = port;
      if (typeof callback === "function") callback();
      return { close: (done?: () => void) => done?.() };
    };
    router.handle = (req: any, res: any, done: (error?: unknown) => void) =>
      dispatch(router, req, res, done);
    return router;
  };

  const express: any = () => {
    const app = Router();
    instance = app;
    return app;
  };
  express.Router = Router;
  const passThrough = () => (_req: unknown, _res: unknown, next: () => void) => next();
  express.json = passThrough;
  express.urlencoded = passThrough;
  express.static = passThrough;

  type Reply = { status: number; headers: Record<string, string>; body: unknown };
  const makeRes = (finish: (reply: Reply) => void) => {
    const res: any = { statusCode: 200, headers: {}, locals: {}, headersSent: false };
    const end = (body: unknown) => {
      if (res.headersSent)
        throw new Error(
          "Cannot set headers after they are sent to the client (the response was already sent).",
        );
      res.headersSent = true;
      finish({ status: res.statusCode, headers: res.headers, body });
      return res;
    };
    res.status = (code: number) => {
      res.statusCode = code;
      return res;
    };
    res.header = res.set = (key: unknown, value?: unknown) => {
      if (key && typeof key === "object") {
        for (const name of Object.keys(key))
          res.headers[name.toLowerCase()] = String((key as any)[name]);
      } else res.headers[String(key).toLowerCase()] = String(value);
      return res;
    };
    res.get = (key: string) => res.headers[String(key).toLowerCase()];
    res.type = (type: string) => {
      const known: Record<string, string> = {
        json: "application/json",
        html: "text/html",
        text: "text/plain",
      };
      res.headers["content-type"] = known[type] ?? type;
      return res;
    };
    res.json = (value: unknown) => {
      if (res.headersSent) return end(undefined);
      if (!res.headers["content-type"])
        res.headers["content-type"] = "application/json; charset=utf-8";
      const text = JSON.stringify(value);
      return end(text === undefined ? undefined : JSON.parse(text));
    };
    res.send = (value: unknown) => {
      if (value !== null && typeof value === "object") return res.json(value);
      if (!res.headers["content-type"]) res.headers["content-type"] = "text/html; charset=utf-8";
      return end(value === undefined ? "" : String(value));
    };
    res.sendStatus = (code: number) => {
      res.statusCode = code;
      res.headers["content-type"] = "text/plain; charset=utf-8";
      return end(STATUS[code] ?? String(code));
    };
    res.end = (value?: unknown) => end(value === undefined ? "" : String(value));
    res.redirect = (a: unknown, b?: unknown) => {
      res.statusCode = typeof a === "number" ? a : 302;
      res.headers.location = String(typeof a === "number" ? b : a);
      return end("");
    };
    res.location = (value: unknown) => {
      res.headers.location = String(value);
      return res;
    };
    res.cookie = () => res;
    res.append = (key: string, value: string) => {
      const name = key.toLowerCase();
      res.headers[name] = res.headers[name] ? `${res.headers[name]}, ${value}` : String(value);
      return res;
    };
    return res;
  };

  /** Sends a request through the student's app, and answers `{ status, headers, body }`. */
  (globalThis as any).__http = (
    method: string,
    url: string,
    body?: unknown,
    headers?: Record<string, string>,
  ) =>
    new Promise<Reply>((resolve) => {
      const app = instance;
      if (!app) {
        resolve({
          status: 0,
          headers: {},
          body: "There is no app yet: call express() in server.js and make routes on it.",
        });
        return;
      }
      let done = false;
      const finish = (reply: Reply) => {
        if (done) return;
        done = true;
        resolve(reply);
      };
      const res = makeRes(finish);
      const lower: Record<string, string> = {};
      for (const key of Object.keys(headers ?? {}))
        lower[key.toLowerCase()] = String(headers?.[key]);
      const question = url.indexOf("?");
      const req: any = {
        method: String(method).toUpperCase(),
        url,
        originalUrl: url,
        baseUrl: "",
        params: {},
        path: question < 0 ? url : url.slice(0, question),
        query: parseQuery(question < 0 ? "" : url.slice(question + 1)),
        headers: lower,
        body: body === undefined || body === null ? {} : body,
        ip: "127.0.0.1",
        protocol: "http",
        hostname: "localhost",
        app,
      };
      req.get = req.header = (name: string) => lower[String(name).toLowerCase()];
      req.is = (type: string) =>
        (lower["content-type"] ?? "").includes(type === "json" ? "json" : type);
      res.req = req;
      dispatch(app, req, res, (error?: any) => {
        if (error) {
          let status = error.status ?? error.statusCode ?? 500;
          if (status < 400) status = 500;
          res.statusCode = status;
          finish({
            status,
            headers: { "content-type": "text/html; charset=utf-8" },
            body: `Error: ${error?.message ?? String(error)}`,
          });
          return;
        }
        finish({
          status: 404,
          headers: { "content-type": "text/html; charset=utf-8" },
          body: `Cannot ${req.method} ${req.path}`,
        });
      });
    });

  /** Waits for a reply, running the pretend timers, if there are any, to get it. */
  const settled = <T>(promise: Promise<T>): Promise<T> =>
    typeof (globalThis as any).__settle === "function"
      ? (globalThis as any).__settle(promise)
      : promise;

  /** Sends a request and answers the whole reply: `{ status, headers, body }`. */
  (globalThis as any).__send = (
    method: string,
    url: string,
    body?: unknown,
    headers?: Record<string, string>,
  ) => settled<Reply>((globalThis as any).__http(method, url, body, headers));

  /** The same, trimmed to what checks compare: `{ status, body }`. */
  (globalThis as any).__req = async (
    method: string,
    url: string,
    body?: unknown,
    headers?: Record<string, string>,
  ) => {
    const reply: Reply = await settled<Reply>(
      (globalThis as any).__http(method, url, body, headers),
    );
    return { status: reply.status, body: reply.body };
  };
  /** One response header, for checks on `Location` and the like. */
  (globalThis as any).__header = async (
    method: string,
    url: string,
    body: unknown,
    name: string,
    headers?: Record<string, string>,
  ) => {
    const reply: Reply = await settled<Reply>(
      (globalThis as any).__http(method, url, body, headers),
    );
    return reply.headers[String(name).toLowerCase()] ?? null;
  };

  __builtins.express = express;
}

export const EXPRESS_RUNTIME = `(${expressRuntime.toString()})();\n`;
