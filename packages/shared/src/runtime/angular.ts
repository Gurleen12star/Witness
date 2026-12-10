/* eslint-disable @typescript-eslint/no-explicit-any, prefer-rest-params */
declare const __builtins: Record<string, unknown>;
declare const __cache: Record<string, unknown>;
declare function __find(path: string): string | null;
declare function __load(path: string): any;

import { reactBaseSource } from "./react.js";

export { ANGULAR_ENTRY, angularPre } from "./angular-pre.js";

/**
 * A teaching version of Angular, on top of React 18 (already loaded as the globals `React` and
 * `ReactDOM`). The student writes real Angular: standalone components with `@Component`,
 * signals (`signal`, `computed`, `effect`, `input`, `output`, `model`), the built-in control flow
 * (`@if`, `@for`, `@switch`) and the older `*ngIf` and `*ngFor`, pipes, services with `inject()`,
 * `provideRouter`, `HttpClient`, template-driven and reactive forms, and a small `rxjs`.
 * Templates are compiled to React elements; every signal write, event and answer from the server
 * draws the page again, much as zone.js does. It is not Angular: no NgModules, no `@Directive`,
 * no real change detection, and styles are not encapsulated. Written as a function so it is
 * type-checked, then sent as its own source text, after React and the student's files.
 */
function angularRuntime() {
  const g = globalThis as any;
  const React = g.React;
  const ReactDOM = g.ReactDOM;
  const h = React.createElement;
  const { useState, useEffect, useRef, useContext, createContext, Fragment, Component } = React;

  const nativeTimeout = g.setTimeout;
  const nativeInterval = g.setInterval;

  /* ---------------------------------------------------------------- drawing the page again */

  let forceRender: (() => void) | null = null;
  let renderQueued = false;
  const requestRender = () => {
    if (renderQueued) return;
    renderQueued = true;
    Promise.resolve().then(() => {
      renderQueued = false;
      if (forceRender) forceRender();
    });
  };
  // What zone.js does: after a timer or an answer from the server, the page is drawn again.
  const requestRenderLater = () => {
    nativeTimeout(requestRender, 0);
  };
  g.setTimeout = (fn: any, ms?: number, ...rest: any[]) =>
    nativeTimeout(
      typeof fn === "function"
        ? (...a: any[]) => {
            try {
              return fn(...a);
            } finally {
              requestRender();
            }
          }
        : fn,
      ms,
      ...rest,
    );
  g.setInterval = (fn: any, ms?: number, ...rest: any[]) =>
    nativeInterval(
      typeof fn === "function"
        ? (...a: any[]) => {
            try {
              return fn(...a);
            } finally {
              requestRender();
            }
          }
        : fn,
      ms,
      ...rest,
    );
  if (typeof g.fetch === "function" && !g.fetch.__ng) {
    const original = g.fetch;
    g.fetch = (...a: any[]) => {
      const p = original(...a);
      p.then(requestRenderLater, requestRenderLater);
      return p;
    };
    g.fetch.__ng = true;
  }

  /* --------------------------------------------------------------------------- signals */

  let activeNode: any = null;
  const link = (dep: any) => {
    if (activeNode && activeNode !== dep) {
      dep.subs.add(activeNode);
      activeNode.deps.add(dep);
    }
  };
  const unlink = (node: any) => {
    for (const dep of node.deps) dep.subs.delete(node);
    node.deps.clear();
  };
  const propagate = (node: any) => {
    for (const sub of Array.from(node.subs) as any[]) sub.invalidate();
  };
  const effectQueue = new Set<any>();
  let effectsQueued = false;
  const flushEffects = () => {
    effectsQueued = false;
    const list = Array.from(effectQueue);
    effectQueue.clear();
    for (const node of list) if (!node.destroyed) node.run();
  };
  const queueEffect = (node: any) => {
    effectQueue.add(node);
    if (!effectsQueued) {
      effectsQueued = true;
      Promise.resolve().then(flushEffects);
    }
  };

  const signal = (initial?: any, options?: any) => {
    const node: any = { subs: new Set(), value: initial };
    const equal = (options && options.equal) || Object.is;
    const read: any = () => {
      link(node);
      return node.value;
    };
    read.set = (value: any) => {
      if (equal(node.value, value)) return;
      node.value = value;
      propagate(node);
      requestRender();
    };
    read.update = (fn: (value: any) => any) => read.set(fn(node.value));
    read.asReadonly = () => {
      const view: any = () => read();
      view.__signal = true;
      return view;
    };
    read.__signal = true;
    return read;
  };

  const computed = (fn: () => any, options?: any) => {
    const equal = (options && options.equal) || Object.is;
    const node: any = {
      subs: new Set(),
      deps: new Set(),
      dirty: true,
      value: undefined,
      invalidate() {
        if (!node.dirty) {
          node.dirty = true;
          propagate(node);
        }
      },
    };
    const read: any = () => {
      if (node.dirty) {
        unlink(node);
        const before = activeNode;
        activeNode = node;
        try {
          const next = fn();
          if (node.value === undefined || !equal(node.value, next)) node.value = next;
        } finally {
          activeNode = before;
        }
        node.dirty = false;
      }
      link(node);
      return node.value;
    };
    read.__signal = true;
    return read;
  };

  const untracked = (fn: () => any) => {
    const before = activeNode;
    activeNode = null;
    try {
      return fn();
    } finally {
      activeNode = before;
    }
  };

  const linkedSignal = (arg: any) => {
    const compute = typeof arg === "function" ? arg : arg.computation;
    const source = computed(compute);
    const version = signal(0);
    let has = false;
    let value: any;
    let last: any;
    const read: any = () => {
      version();
      const now = source();
      if (!has || !Object.is(now, last)) {
        last = now;
        value = now;
        has = true;
      }
      return value;
    };
    read.set = (next: any) => {
      value = next;
      has = true;
      last = untracked(source);
      version.set(version() + 1);
    };
    read.update = (fn: any) => read.set(fn(untracked(read)));
    read.__signal = true;
    return read;
  };

  const isSignal = (value: any) => typeof value === "function" && value.__signal === true;

  /* ------------------------------------------------------------------ a small rxjs */

  class Subscription {
    closed = false;
    private teardowns: any[] = [];
    add(teardown: any) {
      if (!teardown) return;
      if (this.closed) run(teardown);
      else this.teardowns.push(teardown);
    }
    unsubscribe() {
      if (this.closed) return;
      this.closed = true;
      const list = this.teardowns;
      this.teardowns = [];
      for (const t of list) run(t);
    }
  }
  const run = (teardown: any) => {
    if (typeof teardown === "function") teardown();
    else if (teardown && typeof teardown.unsubscribe === "function") teardown.unsubscribe();
  };

  class Subscriber extends Subscription {
    constructor(public observer: any) {
      super();
    }
    next(value: any) {
      if (!this.closed && this.observer.next) this.observer.next(value);
    }
    error(error: any) {
      if (this.closed) return;
      try {
        if (this.observer.error) this.observer.error(error);
        else
          nativeTimeout(() => {
            throw error;
          }, 0);
      } finally {
        this.unsubscribe();
      }
    }
    complete() {
      if (this.closed) return;
      try {
        if (this.observer.complete) this.observer.complete();
      } finally {
        this.unsubscribe();
      }
    }
  }

  class Observable {
    constructor(public _subscribe?: (subscriber: any) => any) {}
    subscribe(a?: any, b?: any, c?: any) {
      const observer =
        typeof a === "function" || a === undefined || a === null
          ? { next: a, error: b, complete: c }
          : a;
      const subscriber = new Subscriber(observer);
      if (this._subscribe) {
        try {
          subscriber.add(this._subscribe(subscriber));
        } catch (error) {
          subscriber.error(error);
        }
      }
      return subscriber;
    }
    pipe(...operators: any[]) {
      return operators.reduce((source: any, op: any) => op(source), this);
    }
    forEach(fn: any) {
      return new Promise<void>((resolve, reject) => {
        this.subscribe({ next: fn, error: reject, complete: resolve });
      });
    }
    toPromise() {
      return lastValueFrom(this);
    }
  }
  const observable = (fn: (s: any) => any) => new Observable(fn);

  class Subject extends Observable {
    observers: any[] = [];
    closedSubject = false;
    constructor() {
      super();
      this._subscribe = (subscriber: any) => {
        this.observers.push(subscriber);
        return () => {
          this.observers = this.observers.filter((o) => o !== subscriber);
        };
      };
    }
    next(value: any) {
      for (const o of this.observers.slice()) o.next(value);
    }
    error(error: any) {
      for (const o of this.observers.slice()) o.error(error);
      this.observers = [];
    }
    complete() {
      this.closedSubject = true;
      for (const o of this.observers.slice()) o.complete();
      this.observers = [];
    }
    asObservable() {
      return new Observable((s) => this.subscribe(s));
    }
  }
  class BehaviorSubject extends Subject {
    constructor(public _value: any) {
      super();
      const base = this._subscribe as any;
      this._subscribe = (subscriber: any) => {
        const teardown = base(subscriber);
        subscriber.next(this._value);
        return teardown;
      };
    }
    get value() {
      return this._value;
    }
    getValue() {
      return this._value;
    }
    next(value: any) {
      this._value = value;
      super.next(value);
    }
  }
  class ReplaySubject extends Subject {
    buffer: any[] = [];
    constructor(public size: number = Infinity) {
      super();
      const base = this._subscribe as any;
      this._subscribe = (subscriber: any) => {
        for (const value of this.buffer) subscriber.next(value);
        return base(subscriber);
      };
    }
    next(value: any) {
      this.buffer.push(value);
      if (this.buffer.length > this.size) this.buffer.shift();
      super.next(value);
    }
  }
  class EventEmitter extends Subject {
    __output = true;
    handler: ((value: any) => void) | null = null;
    emit(value?: any) {
      if (this.handler) this.handler(value);
      super.next(value);
      requestRender();
    }
  }

  const of = (...values: any[]) =>
    observable((s) => {
      for (const v of values) s.next(v);
      s.complete();
    });
  const from = (input: any): any => {
    if (input instanceof Observable) return input;
    if (input && typeof input.then === "function")
      return observable((s) => {
        input.then(
          (v: any) => {
            s.next(v);
            s.complete();
          },
          (e: any) => s.error(e),
        );
      });
    return observable((s) => {
      for (const v of Array.from(input)) s.next(v);
      s.complete();
    });
  };
  const throwError = (factory: any) =>
    observable((s) => s.error(typeof factory === "function" ? factory() : factory));
  const EMPTY = observable((s) => s.complete());
  const timer = (due: number, period?: number) =>
    observable((s) => {
      let n = 0;
      let interval: any = null;
      const first = nativeTimeout(() => {
        s.next(n++);
        if (period === undefined) s.complete();
        else interval = nativeInterval(() => s.next(n++), period);
        requestRender();
      }, due);
      return () => {
        g.clearTimeout(first);
        if (interval !== null) g.clearInterval(interval);
      };
    });
  const interval = (period: number) => timer(period, period);
  const combineLatest = (sources: any) => {
    const list = Array.isArray(sources) ? sources : Object.values(sources);
    const keys = Array.isArray(sources) ? null : Object.keys(sources);
    return observable((s) => {
      const values: any[] = new Array(list.length);
      const seen = new Array(list.length).fill(false);
      let done = 0;
      const subs = list.map((src: any, i: number) =>
        from(src).subscribe({
          next: (v: any) => {
            values[i] = v;
            seen[i] = true;
            if (seen.every(Boolean)) {
              if (keys) {
                const out: any = {};
                keys.forEach((k, j) => (out[k] = values[j]));
                s.next(out);
              } else s.next(values.slice());
            }
          },
          error: (e: any) => s.error(e),
          complete: () => {
            done += 1;
            if (done === list.length) s.complete();
          },
        }),
      );
      return () => subs.forEach((x: any) => x.unsubscribe());
    });
  };
  const forkJoin = (sources: any) => {
    const list = Array.isArray(sources) ? sources : Object.values(sources);
    const keys = Array.isArray(sources) ? null : Object.keys(sources);
    return observable((s) => {
      const values: any[] = new Array(list.length);
      let done = 0;
      const subs = list.map((src: any, i: number) => {
        let last: any;
        let any = false;
        return from(src).subscribe({
          next: (v: any) => {
            last = v;
            any = true;
          },
          error: (e: any) => s.error(e),
          complete: () => {
            if (!any) return s.complete();
            values[i] = last;
            done += 1;
            if (done === list.length) {
              if (keys) {
                const out: any = {};
                keys.forEach((k, j) => (out[k] = values[j]));
                s.next(out);
              } else s.next(values);
              s.complete();
            }
          },
        });
      });
      return () => subs.forEach((x: any) => x.unsubscribe());
    });
  };
  const merge = (...sources: any[]) =>
    observable((s) => {
      let done = 0;
      const subs = sources.map((src) =>
        from(src).subscribe({
          next: (v: any) => s.next(v),
          error: (e: any) => s.error(e),
          complete: () => {
            done += 1;
            if (done === sources.length) s.complete();
          },
        }),
      );
      return () => subs.forEach((x: any) => x.unsubscribe());
    });
  const firstValueFrom = (source: any) =>
    new Promise<any>((resolve, reject) => {
      let got = false;
      const sub = source.subscribe({
        next: (v: any) => {
          got = true;
          resolve(v);
          if (sub) sub.unsubscribe();
        },
        error: reject,
        complete: () => {
          if (!got) reject(new Error("no elements in sequence"));
        },
      });
      if (got) sub.unsubscribe();
    });
  const lastValueFrom = (source: any) =>
    new Promise<any>((resolve, reject) => {
      let last: any;
      let got = false;
      source.subscribe({
        next: (v: any) => {
          last = v;
          got = true;
        },
        error: reject,
        complete: () => (got ? resolve(last) : reject(new Error("no elements in sequence"))),
      });
    });

  const operator = (body: (subscriber: any, source: any) => any) => (source: any) =>
    new Observable((subscriber) => body(subscriber, source));
  const map = (fn: any) =>
    operator((s, source) => {
      let i = 0;
      return source.subscribe({
        next: (v: any) => s.next(fn(v, i++)),
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
    });
  const filter = (fn: any) =>
    operator((s, source) => {
      let i = 0;
      return source.subscribe({
        next: (v: any) => fn(v, i++) && s.next(v),
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
    });
  const tap = (arg: any) =>
    operator((s, source) => {
      const next = typeof arg === "function" ? arg : arg && arg.next;
      return source.subscribe({
        next: (v: any) => {
          if (next) next(v);
          s.next(v);
        },
        error: (e: any) => {
          if (arg && arg.error) arg.error(e);
          s.error(e);
        },
        complete: () => {
          if (arg && arg.complete) arg.complete();
          s.complete();
        },
      });
    });
  const take = (n: number) =>
    operator((s, source) => {
      let count = 0;
      if (n <= 0) {
        s.complete();
        return undefined;
      }
      const sub = source.subscribe({
        next: (v: any) => {
          count += 1;
          s.next(v);
          if (count >= n) {
            s.complete();
            if (sub) sub.unsubscribe();
          }
        },
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
      if (count >= n) sub.unsubscribe();
      return sub;
    });
  const first = () => take(1);
  const skip = (n: number) =>
    operator((s, source) => {
      let count = 0;
      return source.subscribe({
        next: (v: any) => {
          count += 1;
          if (count > n) s.next(v);
        },
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
    });
  const startWith = (...values: any[]) =>
    operator((s, source) => {
      for (const v of values) s.next(v);
      return source.subscribe(s);
    });
  const distinctUntilChanged = (compare?: any) =>
    operator((s, source) => {
      let has = false;
      let last: any;
      return source.subscribe({
        next: (v: any) => {
          if (!has || !(compare ? compare(last, v) : Object.is(last, v))) {
            has = true;
            last = v;
            s.next(v);
          }
        },
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
    });
  const debounceTime = (ms: number) =>
    operator((s, source) => {
      let timer: any = null;
      let pending: any;
      let has = false;
      const sub = source.subscribe({
        next: (v: any) => {
          pending = v;
          has = true;
          if (timer !== null) g.clearTimeout(timer);
          timer = g.setTimeout(() => {
            timer = null;
            has = false;
            s.next(pending);
          }, ms);
        },
        error: (e: any) => s.error(e),
        complete: () => {
          if (timer !== null) g.clearTimeout(timer);
          if (has) s.next(pending);
          s.complete();
        },
      });
      return () => {
        if (timer !== null) g.clearTimeout(timer);
        sub.unsubscribe();
      };
    });
  const delay = (ms: number) =>
    operator((s, source) => {
      const sub = source.subscribe({
        next: (v: any) => g.setTimeout(() => s.next(v), ms),
        error: (e: any) => s.error(e),
        complete: () => g.setTimeout(() => s.complete(), ms),
      });
      return sub;
    });
  const catchError = (handler: any) =>
    operator((s, source) => {
      let inner: any = null;
      const sub = source.subscribe({
        next: (v: any) => s.next(v),
        error: (e: any) => {
          try {
            inner = from(handler(e, source)).subscribe(s);
          } catch (failure) {
            s.error(failure);
          }
        },
        complete: () => s.complete(),
      });
      return () => {
        sub.unsubscribe();
        if (inner) inner.unsubscribe();
      };
    });
  const finalize = (fn: any) =>
    operator((s, source) => {
      const sub = source.subscribe(s);
      return () => {
        sub.unsubscribe();
        fn();
      };
    });
  const flatten = (project: any, mode: "switch" | "merge" | "concat") =>
    operator((s, source) => {
      let index = 0;
      let inner: any[] = [];
      let outerDone = false;
      const queue: any[] = [];
      let active = 0;
      const start = (v: any) => {
        active += 1;
        const sub = from(project(v, index++)).subscribe({
          next: (x: any) => s.next(x),
          error: (e: any) => s.error(e),
          complete: () => {
            active -= 1;
            if (queue.length) start(queue.shift());
            else if (outerDone && active === 0) s.complete();
          },
        });
        inner.push(sub);
      };
      const sub = source.subscribe({
        next: (v: any) => {
          if (mode === "switch") {
            inner.forEach((x) => x.unsubscribe());
            inner = [];
            active = 0;
            start(v);
          } else if (mode === "concat" && active > 0) queue.push(v);
          else start(v);
        },
        error: (e: any) => s.error(e),
        complete: () => {
          outerDone = true;
          if (active === 0) s.complete();
        },
      });
      return () => {
        sub.unsubscribe();
        inner.forEach((x) => x.unsubscribe());
      };
    });
  const switchMap = (project: any) => flatten(project, "switch");
  const mergeMap = (project: any) => flatten(project, "merge");
  const concatMap = (project: any) => flatten(project, "concat");
  const exhaustMap = mergeMap;
  const scan = (fn: any, seed?: any) =>
    operator((s, source) => {
      let acc = seed;
      let i = 0;
      return source.subscribe({
        next: (v: any) => {
          acc = fn(acc, v, i++);
          s.next(acc);
        },
        error: (e: any) => s.error(e),
        complete: () => s.complete(),
      });
    });
  const retry = (count: number) =>
    operator((s, source) => {
      let left = count;
      let sub: any = null;
      const attempt = () => {
        sub = source.subscribe({
          next: (v: any) => s.next(v),
          error: (e: any) => {
            if (left-- > 0) attempt();
            else s.error(e);
          },
          complete: () => s.complete(),
        });
      };
      attempt();
      return () => sub && sub.unsubscribe();
    });
  const takeUntil = (notifier: any) =>
    operator((s, source) => {
      const stop = from(notifier).subscribe({
        next: () => {
          s.complete();
          main.unsubscribe();
        },
      });
      const main: any = source.subscribe(s);
      return () => {
        stop.unsubscribe();
        main.unsubscribe();
      };
    });
  const share = () => (source: any) => source;
  const shareReplay = () => (source: any) => source;
  const toArray = () =>
    operator((s, source) => {
      const all: any[] = [];
      return source.subscribe({
        next: (v: any) => all.push(v),
        error: (e: any) => s.error(e),
        complete: () => {
          s.next(all);
          s.complete();
        },
      });
    });

  __builtins["rxjs"] = {
    Observable,
    Subject,
    BehaviorSubject,
    ReplaySubject,
    Subscription,
    of,
    from,
    throwError,
    EMPTY,
    timer,
    interval,
    combineLatest,
    forkJoin,
    merge,
    firstValueFrom,
    lastValueFrom,
    map,
    filter,
    tap,
    take,
    first,
    skip,
    startWith,
    distinctUntilChanged,
    debounceTime,
    delay,
    catchError,
    finalize,
    switchMap,
    mergeMap,
    concatMap,
    exhaustMap,
    scan,
    retry,
    takeUntil,
    share,
    shareReplay,
    toArray,
  };
  __builtins["rxjs/operators"] = __builtins["rxjs"];

  /* ------------------------------------------------------------------ injection */

  class InjectionToken {
    __ng: any;
    constructor(
      public description: string,
      options?: any,
    ) {
      if (options && options.factory)
        this.__ng = { kind: "Injectable", meta: { providedIn: "root" }, factory: options.factory };
    }
    toString() {
      return `InjectionToken ${this.description}`;
    }
  }

  let currentInjector: any = null;
  let currentState: any = null;
  const runIn = (injector: any, state: any, fn: () => any) => {
    const before = [currentInjector, currentState];
    currentInjector = injector;
    currentState = state;
    try {
      return fn();
    } finally {
      currentInjector = before[0];
      currentState = before[1];
    }
  };

  const nameOf = (token: any) =>
    token && token.name
      ? token.name
      : token && token.description
        ? token.description
        : String(token);

  const HINTS: Record<string, string> = {
    HttpClient: " Add provideHttpClient() to the providers in app.config.ts.",
    Router: " Add provideRouter(routes) to the providers in app.config.ts.",
    ActivatedRoute: " Add provideRouter(routes) to the providers in app.config.ts.",
  };

  const flat = (list: any): any[] => {
    const out: any[] = [];
    const walk = (item: any) => {
      if (Array.isArray(item)) item.forEach(walk);
      else if (item) out.push(item);
    };
    walk(list);
    return out;
  };

  class Injector {
    cache = new Map<any, any>();
    providers = new Map<any, any>();
    constructor(
      public parent: Injector | null,
      providers: any[] = [],
      public name = "",
    ) {
      for (const p of flat(providers)) {
        if (typeof p === "function") this.providers.set(p, { useClass: p });
        else if (p.provide) {
          if (p.multi) {
            const list = this.providers.get(p.provide);
            if (list && list.multi) list.items.push(p);
            else this.providers.set(p.provide, { multi: true, items: [p] });
          } else this.providers.set(p.provide, p);
        }
      }
    }
    root(): Injector {
      return this.parent ? this.parent.root() : this;
    }
    has(token: any): boolean {
      return this.providers.has(token) || (this.parent ? this.parent.has(token) : false);
    }
    get(token: any, options?: any): any {
      if (this.cache.has(token)) return this.cache.get(token);
      const provider = this.providers.get(token);
      if (provider) {
        const value = this.make(provider, token);
        this.cache.set(token, value);
        return value;
      }
      if (this.parent && !(options && options.self)) return this.parent.get(token, options);
      const auto = token && token.__ng;
      if (auto && auto.meta && auto.meta.providedIn === "root") {
        const root = this.root();
        if (root.cache.has(token)) return root.cache.get(token);
        const value = root.make({ useClass: token, factory: auto.factory }, token);
        root.cache.set(token, value);
        return value;
      }
      if (options && (options.optional || options === "optional")) return null;
      throw new Error(
        `NullInjectorError: R3InjectorError: No provider for ${nameOf(token)}!${HINTS[nameOf(token)] ?? ""}`,
      );
    }
    make(provider: any, token: any): any {
      if (provider.multi) return provider.items.map((item: any) => this.make(item, token));
      return runIn(this, currentState, () => {
        if ("useValue" in provider) return provider.useValue;
        if (provider.useFactory)
          return provider.useFactory(...(provider.deps || []).map((d: any) => this.get(d)));
        if (provider.useExisting) return this.get(provider.useExisting);
        if (provider.factory) return provider.factory();
        return construct(provider.useClass || token, this);
      });
    }
  }

  const construct = (cls: any, injector: Injector) => {
    const info = cls.__ng;
    const params = info && info.params ? info.params() : [];
    const args = params.map((token: any) =>
      token === undefined ? undefined : injector.get(token),
    );
    return new cls(...args);
  };

  const inject = (token: any, options?: any) => {
    if (!currentInjector)
      throw new Error(
        "NG0203: inject() must be called from an injection context such as a constructor, a factory function, a field initializer, or a function used with `runInInjectionContext`.",
      );
    return currentInjector.get(token, options);
  };
  const runInInjectionContext = (injector: any, fn: () => any) => runIn(injector, null, fn);

  const effect = (fn: (onCleanup: (cleanup: () => void) => void) => void) => {
    let cleanup: (() => void) | null = null;
    const node: any = {
      subs: new Set(),
      deps: new Set(),
      destroyed: false,
      invalidate() {
        queueEffect(node);
      },
      run() {
        if (cleanup) {
          cleanup();
          cleanup = null;
        }
        unlink(node);
        const before = activeNode;
        activeNode = node;
        try {
          fn((c) => {
            cleanup = c;
          });
        } finally {
          activeNode = before;
        }
      },
      destroy() {
        node.destroyed = true;
        unlink(node);
        if (cleanup) cleanup();
      },
    };
    queueEffect(node);
    if (currentState) currentState.destroy.push(() => node.destroy());
    const ref: any = { destroy: () => node.destroy() };
    return ref;
  };

  /* ---- signal based inputs, outputs and models */

  const makeInput = (initial: any, options: any, required: boolean) => {
    const inner = signal(initial);
    const read: any = () => inner();
    read.__signal = true;
    read.__input = inner;
    read.__alias = options && options.alias;
    read.__required = required;
    read.__transform = options && options.transform;
    return read;
  };
  const input: any = (initial?: any, options?: any) => makeInput(initial, options, false);
  input.required = (options?: any) => makeInput(undefined, options, true);
  const model: any = (initial?: any, options?: any) => {
    const inner = signal(initial);
    const read: any = () => inner();
    read.set = (value: any) => {
      inner.set(value);
      if (read.__emit) read.__emit(value);
    };
    read.update = (fn: any) => read.set(fn(untracked(inner)));
    read.__signal = true;
    read.__input = inner;
    read.__model = true;
    read.__alias = options && options.alias;
    return read;
  };
  model.required = (options?: any) => model(undefined, options);
  const output = (options?: any) => {
    const emitter: any = new EventEmitter();
    emitter.__alias = options && options.alias;
    return emitter;
  };
  const viewChild: any = (ref: any) => {
    const state = currentState;
    const read: any = () => {
      if (!state) return undefined;
      const el = state.refs[ref];
      return el === undefined ? undefined : el;
    };
    read.__signal = true;
    return read;
  };
  viewChild.required = viewChild;

  class ElementRef {
    constructor(public nativeElement: any) {}
  }
  class ChangeDetectorRef {
    detectChanges() {
      requestRender();
    }
    markForCheck() {
      requestRender();
    }
    detach() {}
    reattach() {}
  }
  class NgZone {
    run(fn: any) {
      try {
        return fn();
      } finally {
        requestRender();
      }
    }
    runOutsideAngular(fn: any) {
      return fn();
    }
  }
  class DestroyRef {
    constructor(public state: any) {}
    onDestroy(fn: () => void) {
      if (this.state) this.state.destroy.push(fn);
      return () => {};
    }
  }
  class TemplateRef {
    constructor(public node: any) {}
  }
  const ChangeDetectionStrategy = { OnPush: 0, Default: 1 };
  const ViewEncapsulation = { Emulated: 0, None: 2, ShadowDom: 3 };
  const APP_INITIALIZER = new InjectionToken("APP_INITIALIZER");

  const markInjectable = (cls: any) => {
    cls.__ng = { kind: "Injectable", meta: { providedIn: "root" }, params: () => [] };
  };

  __builtins["@angular/core"] = {
    __esModule: true,
    signal,
    computed,
    effect,
    untracked,
    linkedSignal,
    input,
    output,
    model,
    viewChild,
    viewChildren: () => () => [],
    inject,
    runInInjectionContext,
    InjectionToken,
    EventEmitter,
    ElementRef,
    ChangeDetectorRef,
    NgZone,
    DestroyRef,
    TemplateRef,
    Injector,
    ChangeDetectionStrategy,
    ViewEncapsulation,
    APP_INITIALIZER,
    isSignal,
    provideZoneChangeDetection: () => [],
    provideExperimentalZonelessChangeDetection: () => [],
    provideZonelessChangeDetection: () => [],
    provideBrowserGlobalErrorListeners: () => [],
    importProvidersFrom: () => [],
    enableProdMode: () => {},
    // Decorators are removed before the code runs; these names are only for the imports.
    Component: () => {},
    Injectable: () => {},
    Input: () => {},
    Output: () => {},
    Pipe: () => {},
    Directive: () => {},
    NgModule: () => {},
    Inject: () => {},
    Optional: () => {},
    ViewChild: () => {},
    HostListener: () => {},
    HostBinding: () => {},
  };

  const rxInterop = {
    __esModule: true,
    toSignal: (source: any, options?: any) => {
      const value = signal(options && "initialValue" in options ? options.initialValue : undefined);
      const sub = source.subscribe({ next: (v: any) => value.set(v) });
      if (currentState) currentState.destroy.push(() => sub.unsubscribe());
      const read: any = () => value();
      read.__signal = true;
      return read;
    },
    toObservable: (source: any) =>
      observable((s) => {
        const ref = effect(() => s.next(source()));
        return () => ref.destroy();
      }),
    takeUntilDestroyed: (ref?: any) => {
      const state = currentState;
      const done = new Subject();
      if (ref && ref.state) ref.state.destroy.push(() => done.next(undefined));
      else if (state) state.destroy.push(() => done.next(undefined));
      return takeUntil(done);
    },
  };
  __builtins["@angular/core/rxjs-interop"] = rxInterop;

  /* ---------------------------------------------------------------------- pipes */

  const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const pad = (n: number, size = 2) => String(n).padStart(size, "0");
  const toDate = (value: any): Date | null => {
    if (value === null || value === undefined || value === "") return null;
    if (value instanceof Date) return value;
    if (typeof value === "number") return new Date(value);
    const text = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const [y, m, d] = text.split("-").map(Number);
      return new Date(y as number, (m as number) - 1, d as number);
    }
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const NAMED_DATES: Record<string, string> = {
    short: "M/d/yy, h:mm a",
    medium: "MMM d, y, h:mm:ss a",
    long: "MMMM d, y, h:mm:ss a",
    full: "EEEE, MMMM d, y, h:mm:ss a",
    shortDate: "M/d/yy",
    mediumDate: "MMM d, y",
    longDate: "MMMM d, y",
    fullDate: "EEEE, MMMM d, y",
    shortTime: "h:mm a",
    mediumTime: "h:mm:ss a",
  };
  const formatDate = (value: any, format = "mediumDate") => {
    const date = toDate(value);
    if (!date) return null;
    const pattern = NAMED_DATES[format] ?? format;
    const hours12 = date.getHours() % 12 === 0 ? 12 : date.getHours() % 12;
    return pattern.replace(
      /'([^']*)'|yyyy|yy|y|MMMM|MMM|MM|M|dd|d|EEEE|EEE|HH|H|hh|h|mm|ss|a/g,
      (token: string, quoted?: string) => {
        if (quoted !== undefined) return quoted;
        switch (token) {
          case "yyyy":
            return pad(date.getFullYear(), 4);
          case "yy":
            return pad(date.getFullYear() % 100);
          case "y":
            return String(date.getFullYear());
          case "MMMM":
            return MONTHS[date.getMonth()] as string;
          case "MMM":
            return (MONTHS[date.getMonth()] as string).slice(0, 3);
          case "MM":
            return pad(date.getMonth() + 1);
          case "M":
            return String(date.getMonth() + 1);
          case "dd":
            return pad(date.getDate());
          case "d":
            return String(date.getDate());
          case "EEEE":
            return DAYS[date.getDay()] as string;
          case "EEE":
            return (DAYS[date.getDay()] as string).slice(0, 3);
          case "HH":
            return pad(date.getHours());
          case "H":
            return String(date.getHours());
          case "hh":
            return pad(hours12);
          case "h":
            return String(hours12);
          case "mm":
            return pad(date.getMinutes());
          case "ss":
            return pad(date.getSeconds());
          default:
            return date.getHours() < 12 ? "AM" : "PM";
        }
      },
    );
  };
  const formatNumber = (value: any, digits = "1.0-3") => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    if (Number.isNaN(n)) return null;
    const m = /^(\d+)(?:\.(\d+)-(\d+))?$/.exec(digits) || ["", "1", "0", "3"];
    const minInt = Number(m[1] ?? 1);
    const minFrac = Number(m[2] ?? 0);
    const maxFrac = Number(m[3] ?? 3);
    const fixed = Math.abs(n).toFixed(maxFrac);
    let [int = "0", frac = ""] = fixed.split(".");
    while (frac.length > minFrac && frac.endsWith("0")) frac = frac.slice(0, -1);
    int = int.padStart(minInt, "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (n < 0 ? "-" : "") + int + (frac ? `.${frac}` : "");
  };
  const SYMBOLS: Record<string, string> = { USD: "$", INR: "₹", EUR: "€", GBP: "£", JPY: "¥" };
  const PIPES: Record<string, (...args: any[]) => any> = {
    uppercase: (v) => (v === null || v === undefined ? v : String(v).toUpperCase()),
    lowercase: (v) => (v === null || v === undefined ? v : String(v).toLowerCase()),
    titlecase: (v) =>
      v === null || v === undefined
        ? v
        : String(v).replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
    json: (v) => JSON.stringify(v, null, 2),
    slice: (v, start, end) => (v === null || v === undefined ? v : v.slice(start, end)),
    date: (v, format) => formatDate(v, format),
    number: (v, digits) => formatNumber(v, digits),
    percent: (v, digits) => {
      const text = formatNumber(Number(v) * 100, digits ?? "1.0-0");
      return text === null ? null : `${text}%`;
    },
    currency: (v, code = "USD", display = "symbol", digits = "1.2-2") => {
      const text = formatNumber(Math.abs(Number(v)), digits);
      if (text === null) return null;
      const symbol = display === "code" ? `${code} ` : (SYMBOLS[code] ?? `${code} `);
      return (Number(v) < 0 ? "-" : "") + symbol + text;
    },
    keyvalue: (v) =>
      v === null || v === undefined
        ? []
        : (v instanceof Map ? Array.from(v.entries()) : Object.entries(v))
            .map(([key, value]: any) => ({ key, value }))
            .sort((a: any, b: any) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)),
  };
  const PIPE_CLASSES: Record<string, any> = {};
  for (const [name, className] of [
    ["uppercase", "UpperCasePipe"],
    ["lowercase", "LowerCasePipe"],
    ["titlecase", "TitleCasePipe"],
    ["json", "JsonPipe"],
    ["slice", "SlicePipe"],
    ["date", "DatePipe"],
    ["number", "DecimalPipe"],
    ["percent", "PercentPipe"],
    ["currency", "CurrencyPipe"],
    ["keyvalue", "KeyValuePipe"],
    ["async", "AsyncPipe"],
  ] as const) {
    const cls: any = { [className]: class {} }[className];
    cls.__pipeName = name;
    PIPE_CLASSES[className] = cls;
  }

  /* --------------------------------------------------------------- HttpClient */

  class HttpHeaders {
    map: Record<string, string> = {};
    constructor(init?: any) {
      if (init) for (const k of Object.keys(init)) this.map[k.toLowerCase()] = String(init[k]);
    }
    set(name: string, value: string) {
      const next = new HttpHeaders(this.map);
      next.map[name.toLowerCase()] = value;
      return next;
    }
    get(name: string) {
      return this.map[name.toLowerCase()] ?? null;
    }
    has(name: string) {
      return name.toLowerCase() in this.map;
    }
  }
  class HttpParams {
    map: Record<string, string> = {};
    constructor(options?: any) {
      const from = options && options.fromObject;
      if (from) for (const k of Object.keys(from)) this.map[k] = String(from[k]);
    }
    set(name: string, value: any) {
      const next = new HttpParams();
      next.map = { ...this.map, [name]: String(value) };
      return next;
    }
    get(name: string) {
      return this.map[name] ?? null;
    }
    toString() {
      return Object.keys(this.map)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(this.map[k] as string)}`)
        .join("&");
    }
  }
  class HttpErrorResponse {
    name = "HttpErrorResponse";
    ok = false;
    message: string;
    constructor(public init: { status: number; statusText: string; error: any; url: string }) {
      this.message = `Http failure response for ${init.url}: ${init.status} ${init.statusText}`;
    }
    get status() {
      return this.init.status;
    }
    get statusText() {
      return this.init.statusText;
    }
    get error() {
      return this.init.error;
    }
    get url() {
      return this.init.url;
    }
  }
  class HttpRequest {
    constructor(
      public method: string,
      public url: string,
      public body: any,
      public headers: any,
      public params: any,
    ) {}
    clone(update: any = {}) {
      let headers = update.headers ?? this.headers;
      if (update.setHeaders)
        for (const k of Object.keys(update.setHeaders))
          headers = headers.set(k, update.setHeaders[k]);
      return new HttpRequest(
        update.method ?? this.method,
        update.url ?? this.url,
        "body" in update ? update.body : this.body,
        headers,
        update.params ?? this.params,
      );
    }
  }
  class HttpClient {
    constructor(public interceptors: any[] = []) {}
    request(method: string, url: string, options: any = {}) {
      const params =
        options.params instanceof HttpParams
          ? options.params
          : new HttpParams({ fromObject: options.params });
      const headers =
        options.headers instanceof HttpHeaders ? options.headers : new HttpHeaders(options.headers);
      const request = new HttpRequest(method.toUpperCase(), url, options.body, headers, params);
      const handler = (req: any): any => {
        const query = req.params.toString();
        const target = query ? `${req.url}${req.url.includes("?") ? "&" : "?"}${query}` : req.url;
        return observable((s) => {
          const init: any = { method: req.method, headers: { ...req.headers.map } };
          if (req.body !== undefined && req.body !== null) {
            init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
            if (!req.headers.has("content-type") && typeof req.body !== "string")
              init.headers["Content-Type"] = "application/json";
          }
          g.fetch(target, init).then(
            async (res: any) => {
              const raw = await res.text();
              let body: any = raw;
              if (options.responseType !== "text") {
                try {
                  body = raw === "" ? null : JSON.parse(raw);
                } catch {
                  body = raw;
                }
              }
              if (!res.ok) {
                s.error(
                  new HttpErrorResponse({
                    status: res.status,
                    statusText: res.statusText || "",
                    error: body,
                    url: target,
                  }),
                );
                return;
              }
              s.next(
                options.observe === "response"
                  ? { body, status: res.status, ok: true, headers: new HttpHeaders() }
                  : body,
              );
              s.complete();
            },
            () => {
              s.error(
                new HttpErrorResponse({
                  status: 0,
                  statusText: "Unknown Error",
                  error: null,
                  url: target,
                }),
              );
            },
          );
        });
      };
      const chain = this.interceptors.reduceRight(
        (next: any, interceptor: any) => (req: any) => interceptor(req, next),
        handler,
      );
      return chain(request);
    }
    get(url: string, options?: any) {
      return this.request("GET", url, options);
    }
    post(url: string, body?: any, options?: any) {
      return this.request("POST", url, { ...options, body });
    }
    put(url: string, body?: any, options?: any) {
      return this.request("PUT", url, { ...options, body });
    }
    patch(url: string, body?: any, options?: any) {
      return this.request("PATCH", url, { ...options, body });
    }
    delete(url: string, options?: any) {
      return this.request("DELETE", url, options);
    }
  }
  __builtins["@angular/common/http"] = {
    __esModule: true,
    HttpClient,
    HttpHeaders,
    HttpParams,
    HttpErrorResponse,
    HttpRequest,
    provideHttpClient: (...features: any[]) => {
      const interceptors = features.flatMap((f: any) => (f && f.__interceptors) || []);
      return [{ provide: HttpClient, useFactory: () => new HttpClient(interceptors) }];
    },
    withInterceptors: (list: any[]) => ({ __interceptors: list }),
    withFetch: () => ({}),
  };

  /* ---------------------------------------------------------------------- forms */

  const REQUIRED_MESSAGE = "required";
  const Validators: any = {
    required: (c: any) =>
      c.value === null ||
      c.value === undefined ||
      c.value === "" ||
      (Array.isArray(c.value) && c.value.length === 0)
        ? { required: true }
        : null,
    requiredTrue: (c: any) => (c.value === true ? null : { required: true }),
    email: (c: any) =>
      c.value === null ||
      c.value === "" ||
      c.value === undefined ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.value))
        ? null
        : { email: true },
    minLength: (n: number) => (c: any) =>
      c.value === null || c.value === undefined || c.value === "" || String(c.value).length >= n
        ? null
        : { minlength: { requiredLength: n, actualLength: String(c.value).length } },
    maxLength: (n: number) => (c: any) =>
      c.value !== null && c.value !== undefined && String(c.value).length > n
        ? { maxlength: { requiredLength: n, actualLength: String(c.value).length } }
        : null,
    min: (n: number) => (c: any) =>
      c.value === null || c.value === "" || c.value === undefined || Number(c.value) >= n
        ? null
        : { min: { min: n, actual: c.value } },
    max: (n: number) => (c: any) =>
      c.value === null || c.value === "" || c.value === undefined || Number(c.value) <= n
        ? null
        : { max: { max: n, actual: c.value } },
    pattern: (re: any) => (c: any) => {
      if (c.value === null || c.value === "" || c.value === undefined) return null;
      const regex = typeof re === "string" ? new RegExp(`^${re}$`) : re;
      return regex.test(String(c.value))
        ? null
        : { pattern: { requiredPattern: String(re), actualValue: c.value } };
    },
    compose: (list: any[]) => (c: any) => {
      let out: any = null;
      for (const v of list) {
        const e = v && v(c);
        if (e) out = { ...(out || {}), ...e };
      }
      return out;
    },
  };
  void REQUIRED_MESSAGE;
  const toValidator = (v: any) => (Array.isArray(v) ? Validators.compose(v) : v);

  class AbstractControl {
    parent: any = null;
    validator: any = null;
    errorsValue: any = null;
    touchedFlag = false;
    dirtyFlag = false;
    disabledFlag = false;
    valueChanges = new Subject();
    statusChanges = new Subject();
    value: any = null;
    get errors() {
      return this.errorsValue;
    }
    get status() {
      if (this.disabledFlag) return "DISABLED";
      return this.valid ? "VALID" : "INVALID";
    }
    get valid() {
      return !this.disabledFlag && this.errorsValue === null && this.childrenValid();
    }
    get invalid() {
      return !this.disabledFlag && !this.valid;
    }
    get disabled() {
      return this.disabledFlag;
    }
    get enabled() {
      return !this.disabledFlag;
    }
    get touched() {
      return this.touchedFlag;
    }
    get untouched() {
      return !this.touchedFlag;
    }
    get dirty() {
      return this.dirtyFlag;
    }
    get pristine() {
      return !this.dirtyFlag;
    }
    childrenValid() {
      return true;
    }
    markAsTouched() {
      this.touchedFlag = true;
      requestRender();
    }
    markAsUntouched() {
      this.touchedFlag = false;
    }
    markAsDirty() {
      this.dirtyFlag = true;
      if (this.parent) this.parent.markAsDirty();
    }
    markAsPristine() {
      this.dirtyFlag = false;
    }
    markAllAsTouched() {
      this.touchedFlag = true;
      for (const c of this.children()) c.markAllAsTouched();
      requestRender();
    }
    children(): any[] {
      return [];
    }
    setValidators(v: any) {
      this.validator = v ? toValidator(v) : null;
      this.updateValueAndValidity();
    }
    addValidators(v: any) {
      const old = this.validator;
      this.validator = Validators.compose([old, ...flat(v)].filter(Boolean));
      this.updateValueAndValidity();
    }
    clearValidators() {
      this.validator = null;
      this.updateValueAndValidity();
    }
    setErrors(errors: any) {
      this.errorsValue = errors;
    }
    updateValueAndValidity(options?: any) {
      this.recalc();
      this.errorsValue = this.validator ? this.validator(this) : null;
      if (!(options && options.emitEvent === false)) {
        this.valueChanges.next(this.value);
        this.statusChanges.next(this.status);
      }
      if (this.parent) this.parent.updateValueAndValidity(options);
      requestRender();
    }
    recalc() {}
    get(path: any): any {
      const parts = Array.isArray(path) ? path : String(path).split(".");
      let node: any = this;
      for (const part of parts) {
        if (!node || !node.childAt) return null;
        node = node.childAt(part);
      }
      return node || null;
    }
    hasError(code: string, path?: any) {
      const target = path ? this.get(path) : this;
      return !!(target && target.errors && code in target.errors);
    }
    getError(code: string, path?: any) {
      const target = path ? this.get(path) : this;
      return target && target.errors ? target.errors[code] : null;
    }
    disable() {
      this.disabledFlag = true;
      if (this.parent) this.parent.updateValueAndValidity();
      requestRender();
    }
    enable() {
      this.disabledFlag = false;
      this.updateValueAndValidity();
    }
  }
  class FormControl extends AbstractControl {
    initial: any;
    nonNullable = false;
    constructor(formState: any = null, validators?: any, _async?: any) {
      super();
      let value = formState;
      if (
        formState &&
        typeof formState === "object" &&
        "value" in formState &&
        ("disabled" in formState || Object.keys(formState).length <= 2)
      ) {
        value = formState.value;
        if (formState.disabled) this.disabledFlag = true;
      }
      if (validators && !Array.isArray(validators) && typeof validators === "object") {
        this.nonNullable = !!validators.nonNullable;
        validators = validators.validators;
      }
      this.initial = value;
      this.value = value;
      this.validator = validators ? toValidator(validators) : null;
      this.errorsValue = this.validator ? this.validator(this) : null;
    }
    setValue(value: any, options?: any) {
      this.value = value;
      this.updateValueAndValidity(options);
    }
    patchValue(value: any, options?: any) {
      this.setValue(value, options);
    }
    reset(value?: any) {
      this.value = value === undefined ? (this.nonNullable ? this.initial : null) : value;
      this.touchedFlag = false;
      this.dirtyFlag = false;
      this.updateValueAndValidity();
    }
  }
  class FormGroup extends AbstractControl {
    constructor(
      public controls: any,
      validators?: any,
    ) {
      super();
      for (const k of Object.keys(controls)) controls[k].parent = this;
      this.validator = validators ? toValidator(validators) : null;
      this.recalc();
      this.errorsValue = this.validator ? this.validator(this) : null;
    }
    childAt(name: string) {
      return this.controls[name];
    }
    children() {
      return Object.values(this.controls);
    }
    recalc() {
      const out: any = {};
      for (const k of Object.keys(this.controls))
        if (!this.controls[k].disabledFlag) out[k] = this.controls[k].value;
      this.value = out;
    }
    childrenValid() {
      return Object.values(this.controls).every((c: any) => c.disabledFlag || c.valid);
    }
    getRawValue() {
      const out: any = {};
      for (const k of Object.keys(this.controls))
        out[k] = this.controls[k].getRawValue
          ? this.controls[k].getRawValue()
          : this.controls[k].value;
      return out;
    }
    get touched() {
      return this.touchedFlag || Object.values(this.controls).some((c: any) => c.touched);
    }
    get dirty() {
      return this.dirtyFlag || Object.values(this.controls).some((c: any) => c.dirty);
    }
    addControl(name: string, control: any) {
      this.controls[name] = control;
      control.parent = this;
      this.updateValueAndValidity();
    }
    removeControl(name: string) {
      delete this.controls[name];
      this.updateValueAndValidity();
    }
    setControl(name: string, control: any) {
      this.addControl(name, control);
    }
    contains(name: string) {
      return name in this.controls;
    }
    setValue(value: any, options?: any) {
      for (const k of Object.keys(this.controls))
        this.controls[k].setValue(value[k], { emitEvent: false });
      this.updateValueAndValidity(options);
    }
    patchValue(value: any, options?: any) {
      for (const k of Object.keys(value || {}))
        if (this.controls[k]) this.controls[k].patchValue(value[k], { emitEvent: false });
      this.updateValueAndValidity(options);
    }
    reset(value: any = {}) {
      for (const k of Object.keys(this.controls)) this.controls[k].reset(value[k]);
      this.touchedFlag = false;
      this.dirtyFlag = false;
      this.updateValueAndValidity();
    }
  }
  class FormArray extends AbstractControl {
    constructor(
      public controls: any[],
      validators?: any,
    ) {
      super();
      for (const c of controls) c.parent = this;
      this.validator = validators ? toValidator(validators) : null;
      this.recalc();
      this.errorsValue = this.validator ? this.validator(this) : null;
    }
    childAt(index: any) {
      return this.controls[Number(index)];
    }
    children() {
      return this.controls;
    }
    get length() {
      return this.controls.length;
    }
    at(index: number) {
      return this.controls[index];
    }
    recalc() {
      this.value = this.controls.filter((c: any) => !c.disabledFlag).map((c: any) => c.value);
    }
    childrenValid() {
      return this.controls.every((c: any) => c.disabledFlag || c.valid);
    }
    push(control: any) {
      control.parent = this;
      this.controls.push(control);
      this.updateValueAndValidity();
    }
    insert(index: number, control: any) {
      control.parent = this;
      this.controls.splice(index, 0, control);
      this.updateValueAndValidity();
    }
    removeAt(index: number) {
      this.controls.splice(index, 1);
      this.updateValueAndValidity();
    }
    clear() {
      this.controls.length = 0;
      this.updateValueAndValidity();
    }
    setValue(value: any[], options?: any) {
      value.forEach(
        (v, i) => this.controls[i] && this.controls[i].setValue(v, { emitEvent: false }),
      );
      this.updateValueAndValidity(options);
    }
    patchValue(value: any[], options?: any) {
      this.setValue(value, options);
    }
    reset(value: any[] = []) {
      this.controls.forEach((c: any, i: number) => c.reset(value[i]));
      this.updateValueAndValidity();
    }
  }
  class FormBuilder {
    nonNullable = this;
    control(value: any, validators?: any) {
      return new FormControl(value, validators);
    }
    group(config: any, options?: any) {
      const controls: any = {};
      for (const k of Object.keys(config)) controls[k] = this.coerce(config[k]);
      return new FormGroup(
        controls,
        options && (options.validators || (typeof options === "function" ? options : undefined)),
      );
    }
    array(list: any[], validators?: any) {
      return new FormArray(
        list.map((x) => this.coerce(x)),
        validators,
      );
    }
    coerce(config: any): any {
      if (config instanceof AbstractControl) return config;
      if (Array.isArray(config)) return new FormControl(config[0], config[1]);
      return new FormControl(config);
    }
  }
  markInjectable(FormBuilder);
  class NgForm {}
  class NgModel {}
  const FormsModule: any = { __provides: [NgForm, NgModel], __module: true, name: "FormsModule" };
  const ReactiveFormsModule: any = {
    __provides: ["formGroup", "formControl", "formControlName", "formArrayName"],
    __module: true,
    name: "ReactiveFormsModule",
  };
  __builtins["@angular/forms"] = {
    __esModule: true,
    FormControl,
    FormGroup,
    FormArray,
    FormBuilder,
    AbstractControl,
    Validators,
    FormsModule,
    ReactiveFormsModule,
    NgForm,
    NgModel,
    NonNullableFormBuilder: FormBuilder,
  };

  /* ------------------------------------------------------------ common and platform */

  const directive = (name: string, provides: string[]) => {
    const cls: any = { [name]: class {} }[name];
    cls.__provides = provides;
    return cls;
  };
  const NgIf = directive("NgIf", ["ngIf"]);
  const NgFor = directive("NgFor", ["ngFor"]);
  const NgForOf = NgFor;
  const NgClass = directive("NgClass", ["ngClass"]);
  const NgStyle = directive("NgStyle", ["ngStyle"]);
  const NgSwitch = directive("NgSwitch", ["ngSwitch", "ngSwitchCase", "ngSwitchDefault"]);
  const NgSwitchCase = NgSwitch;
  const NgSwitchDefault = NgSwitch;
  const NgTemplateOutlet = directive("NgTemplateOutlet", ["ngTemplateOutlet"]);
  const NgContainer = directive("NgContainer", []);
  void NgContainer;
  const CommonModule: any = {
    name: "CommonModule",
    __provides: [
      "ngIf",
      "ngFor",
      "ngClass",
      "ngStyle",
      "ngSwitch",
      "ngSwitchCase",
      "ngSwitchDefault",
      "ngTemplateOutlet",
      ...Object.values(PIPE_CLASSES).map((c: any) => `pipe:${c.__pipeName}`),
    ],
  };
  for (const cls of Object.values(PIPE_CLASSES))
    (cls as any).__provides = [`pipe:${(cls as any).__pipeName}`];
  NgForm.prototype.constructor = NgForm;
  (FormsModule as any).__provides = ["ngModel", "ngForm", "ngModelChange"];
  (ReactiveFormsModule as any).__provides = [
    "formGroup",
    "formControl",
    "formControlName",
    "formArrayName",
    "ngSubmit",
  ];
  (NgForm as any).__provides = ["ngForm", "ngSubmit"];
  (NgModel as any).__provides = ["ngModel"];

  __builtins["@angular/common"] = {
    __esModule: true,
    CommonModule,
    NgIf,
    NgFor,
    NgForOf,
    NgClass,
    NgStyle,
    NgSwitch,
    NgSwitchCase,
    NgSwitchDefault,
    NgTemplateOutlet,
    ...PIPE_CLASSES,
    formatDate,
    formatNumber: (v: any, _l: string, d: string) => formatNumber(v, d),
    isPlatformBrowser: () => true,
    PLATFORM_ID: new InjectionToken("PLATFORM_ID"),
    DOCUMENT: new InjectionToken("DOCUMENT"),
  };

  class Title {
    getTitle() {
      return g.document.title;
    }
    setTitle(value: string) {
      g.document.title = value;
    }
  }
  markInjectable(Title);
  markInjectable(NgZone);
  const bootstrap: any = { root: null, config: null };
  __builtins["@angular/platform-browser"] = {
    __esModule: true,
    Title,
    bootstrapApplication: (root: any, config?: any) => {
      bootstrap.root = root;
      bootstrap.config = config || {};
      return Promise.resolve({});
    },
    BrowserModule: { name: "BrowserModule", __provides: [] },
    provideClientHydration: () => [],
  };
  __builtins["@angular/platform-browser/animations"] = {
    __esModule: true,
    provideAnimations: () => [],
    provideAnimationsAsync: () => [],
  };

  /* ---------------------------------------------------------------------- router */

  class UrlTree {
    constructor(public url: string) {}
    toString() {
      return this.url;
    }
  }
  class NavigationEnd {
    type = 1;
    constructor(
      public id: number,
      public url: string,
      public urlAfterRedirects: string,
    ) {}
  }
  class NavigationStart {
    type = 0;
    constructor(
      public id: number,
      public url: string,
    ) {}
  }
  const parseUrl = (raw: string) => {
    let rest = raw;
    let fragment: string | null = null;
    const hash = rest.indexOf("#");
    if (hash >= 0) {
      fragment = rest.slice(hash + 1);
      rest = rest.slice(0, hash);
    }
    const q = rest.indexOf("?");
    const query: Record<string, string> = {};
    if (q >= 0) {
      for (const pair of rest.slice(q + 1).split("&")) {
        if (!pair) continue;
        const eq = pair.indexOf("=");
        const key = decodeURIComponent((eq < 0 ? pair : pair.slice(0, eq)).replace(/\+/g, " "));
        query[key] = eq < 0 ? "" : decodeURIComponent(pair.slice(eq + 1).replace(/\+/g, " "));
      }
      rest = rest.slice(0, q);
    }
    const path = "/" + rest.split("/").filter(Boolean).join("/");
    return { path, segments: rest.split("/").filter(Boolean), query, fragment };
  };
  const paramMapOf = (obj: Record<string, any>) => ({
    get: (k: string) => (k in obj ? obj[k] : null),
    getAll: (k: string) => (k in obj ? [obj[k]] : []),
    has: (k: string) => k in obj,
    keys: Object.keys(obj),
  });
  const joinUrl = (base: string, segs: string[]) =>
    "/" + [...base.split("/").filter(Boolean), ...segs].join("/");

  const matchPath = (routes: any[], segs: string[], base: string): any => {
    for (const route of routes) {
      const path: string = route.path ?? "";
      if (path === "**") return [{ route, params: {}, url: joinUrl(base, segs) }];
      const rsegs = path.split("/").filter(Boolean);
      if (rsegs.length > segs.length) continue;
      const params: Record<string, string> = {};
      let ok = true;
      for (let i = 0; i < rsegs.length; i += 1) {
        const want = rsegs[i] as string;
        if (want.startsWith(":")) params[want.slice(1)] = decodeURIComponent(segs[i] as string);
        else if (want !== segs[i]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const rest = segs.slice(rsegs.length);
      const here = joinUrl(base, segs.slice(0, rsegs.length));
      if (route.redirectTo !== undefined) {
        if (route.pathMatch === "full" && rest.length) continue;
        if (route.pathMatch !== "full" && path === "" && rest.length === 0 && false) continue;
        const target: string = route.redirectTo;
        return {
          redirect: target.startsWith("/")
            ? target
            : joinUrl(base, [target]) + (rest.length ? "/" + rest.join("/") : ""),
        };
      }
      if (route.children) {
        const sub = matchPath(route.children, rest, here);
        if (sub) return sub.redirect ? sub : [{ route, params, url: here }, ...sub];
        continue;
      }
      if (rest.length === 0) return [{ route, params, url: here }];
    }
    return null;
  };

  class ActivatedRoute {
    paramsSubject = new BehaviorSubject({});
    querySubject = new BehaviorSubject({});
    dataSubject = new BehaviorSubject({});
    fragmentSubject = new BehaviorSubject(null);
    urlSubject = new BehaviorSubject([]);
    routeConfig: any = null;
    parent: any = null;
    fullUrl = "/";
    get params() {
      return this.paramsSubject;
    }
    get paramMap() {
      return this.paramsSubject.pipe(map(paramMapOf));
    }
    get queryParams() {
      return this.querySubject;
    }
    get queryParamMap() {
      return this.querySubject.pipe(map(paramMapOf));
    }
    get data() {
      return this.dataSubject;
    }
    get fragment() {
      return this.fragmentSubject;
    }
    get url() {
      return this.urlSubject;
    }
    get snapshot() {
      const params = this.paramsSubject.value as any;
      const queryParams = this.querySubject.value as any;
      return {
        params,
        paramMap: paramMapOf(params),
        queryParams,
        queryParamMap: paramMapOf(queryParams),
        data: this.dataSubject.value,
        fragment: this.fragmentSubject.value,
        url: this.urlSubject.value,
        routeConfig: this.routeConfig,
      };
    }
    update(entry: any, parsed: any) {
      const set = (subject: any, value: any) => {
        if (JSON.stringify(subject.value) !== JSON.stringify(value)) subject.next(value);
      };
      set(this.paramsSubject, entry.params);
      set(this.querySubject, parsed.query);
      set(this.dataSubject, { ...(entry.route.data || {}), ...(entry.resolved || {}) });
      set(this.fragmentSubject, parsed.fragment);
      this.fullUrl = entry.url;
      this.routeConfig = entry.route;
    }
  }

  class Router {
    routes: any[];
    state: any = { url: "", chain: [], parsed: parseUrl("/") };
    events = new Subject();
    injector: any;
    ids = 0;
    bind = false;
    cache = new Map<any, any>();
    navigating = 0;
    constructor(routes: any[], features: any[]) {
      this.routes = routes;
      this.injector = currentInjector;
      this.bind = features.some((f) => f && f.__bind);
    }
    get url() {
      return this.state.url;
    }
    parseUrl(url: string) {
      return new UrlTree(url);
    }
    createUrlTree(commands: any[], extras: any = {}) {
      return new UrlTree(this.build(commands, extras));
    }
    serializeUrl(tree: any) {
      return tree.url;
    }
    isActive(url: any, options: any = true) {
      const target = parseUrl(typeof url === "string" ? url : url.url).path;
      const exact = typeof options === "boolean" ? options : options.paths === "exact";
      const current = this.state.parsed.path;
      return exact
        ? current === target
        : current === target || current.startsWith(target === "/" ? "/" : target + "/");
    }
    build(commands: any[], extras: any = {}) {
      const list = flat(commands);
      let base = "/";
      const first = list[0];
      if (typeof first === "string" && first.startsWith("/")) base = "/";
      else if (extras.relativeTo && extras.relativeTo.fullUrl) base = extras.relativeTo.fullUrl;
      const segs = base.split("/").filter(Boolean);
      for (const part of list) {
        for (const piece of String(part).split("/")) {
          if (piece === "" || piece === ".") continue;
          if (piece === "..") segs.pop();
          else segs.push(piece);
        }
      }
      let url = "/" + segs.join("/");
      if (extras.queryParams) {
        const pairs = Object.keys(extras.queryParams)
          .filter((k) => extras.queryParams[k] !== null && extras.queryParams[k] !== undefined)
          .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(extras.queryParams[k])}`);
        if (pairs.length) url += "?" + pairs.join("&");
      }
      if (extras.fragment) url += "#" + extras.fragment;
      return url;
    }
    navigate(commands: any[], extras: any = {}) {
      return this.navigateByUrl(this.build(commands, extras));
    }
    async navigateByUrl(target: any): Promise<boolean> {
      let url: string = typeof target === "string" ? target : target.url;
      if (!url.startsWith("/")) url = "/" + url;
      const id = (this.ids += 1);
      this.navigating += 1;
      try {
        this.events.next(new NavigationStart(id, url));
        for (let hop = 0; hop < 20; hop += 1) {
          const parsed = parseUrl(url);
          const found = matchPath(this.routes, parsed.segments, "");
          if (!found)
            throw new Error(
              `NG04002: Cannot match any routes. URL Segment: '${parsed.segments.join("/")}'. Add a route for it, or a { path: '**' } route.`,
            );
          if (found.redirect) {
            const q = url.indexOf("?");
            url = found.redirect + (q >= 0 && !found.redirect.includes("?") ? url.slice(q) : "");
            continue;
          }
          let again = false;
          for (const entry of found) {
            const route = entry.route;
            const guards = [...(route.canActivate || []), ...(route.canMatch || [])];
            for (const guard of guards) {
              const snapshot = {
                params: entry.params,
                paramMap: paramMapOf(entry.params),
                queryParams: parsed.query,
                queryParamMap: paramMapOf(parsed.query),
                data: route.data || {},
                url: [],
                routeConfig: route,
              };
              const result = await this.settleGuard(
                runIn(this.injector, null, () => guard(snapshot, { url })),
              );
              if (result === false) {
                this.events.next(new NavigationEnd(id, url, url));
                return false;
              }
              if (result instanceof UrlTree) {
                url = result.url;
                again = true;
                break;
              }
            }
            if (again) break;
            if (route.resolve) {
              entry.resolved = {};
              for (const key of Object.keys(route.resolve)) {
                const value = runIn(this.injector, null, () => route.resolve[key](entry, { url }));
                entry.resolved[key] = await this.settleGuard(value);
              }
            }
            if (route.loadComponent && !route.__component) {
              const loaded = await route.loadComponent();
              route.__component = loaded && loaded.default ? loaded.default : loaded;
            }
            if (route.component) route.__component = route.component;
          }
          if (again) continue;
          for (const entry of found) {
            let act = this.cache.get(entry.route);
            if (!act) {
              act = new ActivatedRoute();
              this.cache.set(entry.route, act);
            }
            act.update(entry, parsed);
            entry.activated = act;
          }
          for (let i = 0; i < found.length; i += 1)
            found[i].activated.parent = i > 0 ? found[i - 1].activated : null;
          this.state = { url, chain: found, parsed };
          const leaf = found[found.length - 1];
          const title = leaf && leaf.route.title;
          if (typeof title === "string") g.document.title = title;
          try {
            if (g.history && g.history.pushState && id > 1) g.history.pushState({}, "", url);
          } catch {
            // A sandboxed preview can't change its address; nothing else depends on it.
          }
          this.events.next(
            new NavigationEnd(id, target && typeof target === "string" ? target : url, url),
          );
          requestRender();
          return true;
        }
        throw new Error("NG04002: Too many redirects.");
      } catch (error) {
        g.__appError = g.__appError || (error as any);
        throw error;
      } finally {
        this.navigating -= 1;
      }
    }
    async settleGuard(value: any) {
      if (value instanceof Observable) return firstValueFrom(value);
      return await value;
    }
  }

  const RouterOutlet = directive("RouterOutlet", ["router-outlet"]);
  const RouterLink = directive("RouterLink", ["routerLink"]);
  const RouterLinkActive = directive("RouterLinkActive", ["routerLinkActive"]);
  const RouterModule: any = {
    name: "RouterModule",
    __provides: ["router-outlet", "routerLink", "routerLinkActive"],
    forRoot: (routes: any[]) => provideRouter(routes),
  };
  function provideRouter(routes: any[], ...features: any[]) {
    return [
      { provide: Router, useFactory: () => new Router(routes, features) },
      { provide: ActivatedRoute, useFactory: () => new ActivatedRoute() },
    ];
  }
  __builtins["@angular/router"] = {
    __esModule: true,
    Router,
    ActivatedRoute,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    RouterModule,
    UrlTree,
    NavigationEnd,
    NavigationStart,
    provideRouter,
    withComponentInputBinding: () => ({ __bind: true }),
    withHashLocation: () => ({}),
    withRouterConfig: () => ({}),
    withViewTransitions: () => ({}),
    withInMemoryScrolling: () => ({}),
    CanActivateFn: undefined,
  };

  /* ----------------------------------------------------------- the template language */

  const VOID_TAGS = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
  ]);
  const ENTITIES: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    copy: "©",
    reg: "®",
    hellip: "…",
    mdash: "—",
    ndash: "–",
    rarr: "→",
    larr: "←",
    times: "×",
    euro: "€",
    pound: "£",
    rupee: "₹",
  };
  const decodeEntities = (text: string) =>
    text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
      if (name[0] === "#")
        return String.fromCodePoint(
          name[1] === "x" || name[1] === "X"
            ? parseInt(name.slice(2), 16)
            : parseInt(name.slice(1), 10),
        );
      return ENTITIES[name] ?? whole;
    });

  /** Where a quoted string that starts at `i` ends. */
  const endOfString = (code: string, i: number) => {
    const q = code[i];
    let j = i + 1;
    while (j < code.length && code[j] !== q) {
      if (code[j] === "\\") j += 1;
      else if (q === "`" && code[j] === "$" && code[j + 1] === "{") j = closeOf(code, j + 1) - 1;
      j += 1;
    }
    return j + 1;
  };
  /** The index just past the bracket that closes the one at `i`. */
  const closeOf = (code: string, i: number): number => {
    const pairs: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
    const open = code[i] as string;
    const close = pairs[open] as string;
    let depth = 0;
    let j = i;
    while (j < code.length) {
      const c = code[j] as string;
      if (c === '"' || c === "'" || c === "`") {
        j = endOfString(code, j);
        continue;
      }
      if (c === open) depth += 1;
      else if (c === close) {
        depth -= 1;
        if (depth === 0) return j + 1;
      }
      j += 1;
    }
    return code.length;
  };
  /** Splits at a separator that is not inside brackets or a string. */
  const splitTop = (code: string, sep: string, single = false): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let last = 0;
    let j = 0;
    while (j < code.length) {
      const c = code[j] as string;
      if (c === '"' || c === "'" || c === "`") {
        j = endOfString(code, j);
        continue;
      }
      if ("([{".includes(c)) depth += 1;
      else if (")]}".includes(c)) depth -= 1;
      else if (c === sep && depth === 0) {
        const doubled = code[j + 1] === sep || code[j - 1] === sep;
        if (!(single && doubled)) {
          parts.push(code.slice(last, j));
          last = j + 1;
        }
        if (single && code[j + 1] === sep) j += 1;
      }
      j += 1;
    }
    parts.push(code.slice(last));
    return parts;
  };

  let siteCounter = 0;
  /** Rewrites `value | pipe:arg` into a call; pipes may also be inside parentheses. */
  const transformPipes = (code: string, split = true): string => {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const c = code[i] as string;
      if (c === '"' || c === "'" || c === "`") {
        const end = endOfString(code, i);
        out += code.slice(i, end);
        i = end;
        continue;
      }
      if (c === "(" || c === "[" || c === "{") {
        const end = closeOf(code, i);
        const inner = transformPipes(code.slice(i + 1, end - 1), c !== "{");
        out += c + inner + code.slice(end - 1, end);
        i = end;
        continue;
      }
      out += c;
      i += 1;
    }
    if (!split) return out;
    const pieces = splitTop(out, "|", true);
    if (pieces.length === 1) return out;
    let result = `(${pieces[0]})`;
    for (const piece of pieces.slice(1)) {
      const [name, ...args] = splitTop(piece, ":").map((x) => x.trim());
      siteCounter += 1;
      result = `__pipe(__s,${JSON.stringify(`${name}#${siteCounter}`)},${result}${args.map((a) => `,(${a})`).join("")})`;
    }
    return result;
  };
  const stripNonNull = (code: string) => {
    let out = "";
    let i = 0;
    while (i < code.length) {
      const c = code[i] as string;
      if (c === '"' || c === "'" || c === "`") {
        const end = endOfString(code, i);
        out += code.slice(i, end);
        i = end;
        continue;
      }
      if (
        c === "!" &&
        /[\w)\]]/.test(code[i - 1] ?? "") &&
        /[.[),;\s]|$/.test(code[i + 1] ?? "") &&
        code[i + 1] !== "="
      ) {
        i += 1;
        continue;
      }
      out += c;
      i += 1;
    }
    return out.replace(/\$any\(/g, "(");
  };

  const fnCache = new Map<string, (scope: any, event: any) => any>();
  const compile = (code: string, statement: boolean) => {
    const key = (statement ? "s:" : "e:") + code;
    let fn = fnCache.get(key);
    if (!fn) {
      const source = stripNonNull(transformPipes(code));
      try {
        fn = new Function(
          "__s",
          "$event",
          statement ? `with(__s){${source}\n}` : `with(__s){return (${source}\n)}`,
        ) as any;
      } catch (error: any) {
        throw new Error(
          `Template parse error in "${code.trim()}": ${error && error.message ? error.message : error}`,
        );
      }
      fnCache.set(key, fn as any);
    }
    return fn as (scope: any, event: any) => any;
  };

  let nodeCounter = 0;
  const parseTemplate = (src: string): any[] => {
    let i = 0;
    const len = src.length;
    const fail = (message: string): never => {
      const line = src.slice(0, i).split("\n").length;
      throw new Error(`Template parse error (line ${line}): ${message}`);
    };
    const skipSpace = () => {
      while (i < len && /\s/.test(src[i] as string)) i += 1;
    };

    const textNode = (raw: string) => {
      if (/^\s*$/.test(raw)) return null;
      const collapsed = raw.replace(/\s+/g, " ");
      const parts: any[] = [];
      let last = 0;
      for (const m of collapsed.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
        if ((m.index as number) > last) parts.push(decodeEntities(collapsed.slice(last, m.index)));
        parts.push({ expr: m[1] });
        last = (m.index as number) + m[0].length;
      }
      if (last < collapsed.length) parts.push(decodeEntities(collapsed.slice(last)));
      return { k: "text", parts };
    };

    const parseElement = (): any => {
      i += 1;
      const tagMatch = /^[A-Za-z][\w:.-]*/.exec(src.slice(i, i + 80)) as RegExpExecArray;
      const tag = tagMatch[0];
      i += tag.length;
      const attrs: { n: string; v: string | null }[] = [];
      let selfClose = false;
      for (;;) {
        skipSpace();
        if (i >= len) fail(`The <${tag}> tag is not closed.`);
        if (src[i] === ">") {
          i += 1;
          break;
        }
        if (src[i] === "/" && src[i + 1] === ">") {
          selfClose = true;
          i += 2;
          break;
        }
        const nameMatch = /^[^\s=>/]+/.exec(src.slice(i, i + 200));
        if (!nameMatch) fail("Could not read an attribute.");
        const name = (nameMatch as RegExpExecArray)[0];
        i += name.length;
        skipSpace();
        let value: string | null = null;
        if (src[i] === "=") {
          i += 1;
          skipSpace();
          const q = src[i];
          if (q === '"' || q === "'") {
            const end = src.indexOf(q, i + 1);
            if (end < 0) fail("An attribute value is not closed.");
            value = src.slice(i + 1, end);
            i = end + 1;
          } else {
            const bare = /^[^\s>]+/.exec(src.slice(i)) as RegExpExecArray;
            value = bare[0];
            i += bare[0].length;
          }
        }
        attrs.push({ n: name, v: value === null ? null : decodeEntities(value) });
      }
      const lower = tag.toLowerCase();
      let kids: any[] = [];
      if (!selfClose && !VOID_TAGS.has(lower)) {
        if (lower === "script" || lower === "style") {
          const end = src.toLowerCase().indexOf(`</${lower}`, i);
          i = end < 0 ? len : src.indexOf(">", end) + 1;
        } else kids = parseNodes(`<${lower}`);
      }
      let node: any = { k: "el", id: (nodeCounter += 1), tag, attrs, kids };
      const star = attrs.find((a) => a.n.startsWith("*"));
      if (star) {
        node.attrs = attrs.filter((a) => a !== star);
        node = {
          k: "star",
          id: (nodeCounter += 1),
          dir: star.n.slice(1),
          expr: star.v ?? "",
          el: node,
        };
      }
      return node;
    };

    // `i` is just past the name: "@if" then " (cond) { ... }".
    const blockBody = (name: string, start: number): any => {
      if (name === "let") {
        const m = /^\s+(\w+)\s*=\s*([^;]*);/.exec(src.slice(i)) as RegExpExecArray | null;
        if (!m) fail("@let needs a name and a value: @let total = price * count;");
        i += (m as RegExpExecArray)[0].length;
        return { k: "let", name: (m as RegExpExecArray)[1], expr: (m as RegExpExecArray)[2] };
      }
      skipSpace();
      let header = "";
      if (src[i] === "(") {
        const end = closeOf(src, i);
        header = src.slice(i + 1, end - 1);
        i = end;
        skipSpace();
      }
      if (src[i] !== "{") {
        i = start;
        fail(`@${name} needs a block: @${name} (...) { ... }`);
      }
      i += 1;
      const kids = parseNodes("}");
      if (src[i] !== "}") fail(`The @${name} block is not closed.`);
      i += 1;
      return { k: "block", name, header, kids };
    };
    const parseBlock = (name: string): any => {
      const start = i;
      i += 1 + name.length;
      return blockBody(name, start);
    };

    const peekBlock = (names: string[]): string | null => {
      let j = i;
      while (j < len && /\s/.test(src[j] as string)) j += 1;
      const m = /^@(\w+)(?:\s+if\b)?/.exec(src.slice(j, j + 20));
      if (m && names.includes(m[1] as string)) return m[1] as string;
      return null;
    };

    const parseControl = (name: string): any => {
      if (name === "if") {
        const branches: any[] = [];
        const first = parseBlock("if");
        branches.push({ header: first.header, kids: first.kids });
        for (;;) {
          const save = i;
          skipSpace();
          if (!src.startsWith("@else", i)) {
            i = save;
            break;
          }
          const at = i;
          i += 5;
          skipSpace();
          if (src.startsWith("if", i) && !/\w/.test(src[i + 2] ?? " ")) {
            i += 2;
            const inner = blockBody("if", at);
            branches.push({ header: inner.header, kids: inner.kids });
          } else {
            const inner = blockBody("else", at);
            branches.push({ header: null, kids: inner.kids });
            break;
          }
        }
        return { k: "if", id: (nodeCounter += 1), branches };
      }
      if (name === "for") {
        const b = parseBlock("for");
        let empty: any[] | null = null;
        if (peekBlock(["empty"])) {
          skipSpace();
          empty = parseBlock("empty").kids;
        }
        return { k: "for", id: (nodeCounter += 1), header: b.header, kids: b.kids, empty };
      }
      if (name === "switch") {
        const b = parseBlock("switch");
        const cases = b.kids.filter((x: any) => x && x.k === "case");
        return { k: "switch", id: (nodeCounter += 1), expr: b.header, cases };
      }
      if (name === "defer") {
        const b = parseBlock("defer");
        while (peekBlock(["placeholder", "loading", "error"])) {
          skipSpace();
          const n = /^@(\w+)/.exec(src.slice(i, i + 20)) as RegExpExecArray;
          parseBlock(n[1] as string);
        }
        return { k: "defer", kids: b.kids };
      }
      const b = parseBlock(name);
      return {
        k: name === "case" || name === "default" ? "case" : "block",
        header: b.header,
        kids: b.kids,
        isDefault: name === "default",
      };
    };

    function parseNodes(stop: string | null): any[] {
      const nodes: any[] = [];
      let text = "";
      const flush = () => {
        if (text) {
          const node = textNode(text);
          if (node) nodes.push(node);
          text = "";
        }
      };
      while (i < len) {
        const c = src[i] as string;
        if (stop === "}" && c === "}") break;
        if (c === "{" && src[i + 1] === "{") {
          const end = src.indexOf("}}", i + 2);
          if (end < 0) fail("An interpolation {{ ... }} is not closed.");
          text += src.slice(i, end + 2);
          i = end + 2;
          continue;
        }
        if (c === "<") {
          if (src.startsWith("<!--", i)) {
            const end = src.indexOf("-->", i);
            i = end < 0 ? len : end + 3;
            continue;
          }
          if (src[i + 1] === "/") {
            const end = src.indexOf(">", i);
            const name = src
              .slice(i + 2, end)
              .trim()
              .toLowerCase();
            if (stop && stop === `<${name}`) {
              flush();
              i = end + 1;
              return nodes;
            }
            fail(`The closing tag </${name}> has no matching opening tag.`);
          }
          if (/[A-Za-z]/.test(src[i + 1] ?? "")) {
            flush();
            nodes.push(parseElement());
            continue;
          }
        }
        if (c === "@" && !/\w/.test(src[i - 1] ?? " ")) {
          const m =
            /^@(if|else|for|empty|switch|case|default|defer|placeholder|loading|error|let)\b/.exec(
              src.slice(i, i + 16),
            );
          if (m) {
            flush();
            nodes.push(parseControl(m[1] as string));
            continue;
          }
        }
        text += c;
        i += 1;
      }
      flush();
      if (stop && stop.startsWith("<")) fail(`The <${stop.slice(1)}> tag is never closed.`);
      return nodes;
    }
    return parseNodes(null);
  };

  /* ------------------------------------------------------------------ components */

  const InjCtx = createContext(null);
  const OutletCtx = createContext({ depth: 0 });

  const REACT_NAMES: Record<string, string> = {
    class: "className",
    for: "htmlFor",
    tabindex: "tabIndex",
    readonly: "readOnly",
    maxlength: "maxLength",
    minlength: "minLength",
    colspan: "colSpan",
    rowspan: "rowSpan",
    autocomplete: "autoComplete",
    autofocus: "autoFocus",
    contenteditable: "contentEditable",
    novalidate: "noValidate",
    srcset: "srcSet",
    datetime: "dateTime",
    crossorigin: "crossOrigin",
    innerhtml: "dangerouslySetInnerHTML",
    enctype: "encType",
    accesskey: "accessKey",
    cellpadding: "cellPadding",
    cellspacing: "cellSpacing",
    frameborder: "frameBorder",
    hreflang: "hrefLang",
    inputmode: "inputMode",
    spellcheck: "spellCheck",
    usemap: "useMap",
    formaction: "formAction",
    textContent: "textContent",
  };
  const reactName = (name: string) => REACT_NAMES[name.toLowerCase()] ?? REACT_NAMES[name] ?? name;
  const NG_PROPS: Record<string, string> = { ngValue: "value" };
  const parseStyle = (text: string) => {
    const out: any = {};
    for (const rule of text.split(";")) {
      const at = rule.indexOf(":");
      if (at < 0) continue;
      const key = rule.slice(0, at).trim();
      const value = rule.slice(at + 1).trim();
      if (key)
        out[
          key.startsWith("--") ? key : key.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase())
        ] = value;
    }
    return out;
  };
  const camel = (css: string) =>
    css.startsWith("--") ? css : css.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase());
  const NG0303: Record<string, string> = {
    ngIf: "NgIf",
    ngFor: "NgFor",
    ngSwitch: "NgSwitch",
    ngSwitchCase: "NgSwitch",
    ngSwitchDefault: "NgSwitch",
    ngClass: "NgClass",
    ngStyle: "NgStyle",
    ngTemplateOutlet: "NgTemplateOutlet",
    routerLink: "RouterLink",
    routerLinkActive: "RouterLinkActive",
    ngModel: "FormsModule",
    ngForm: "FormsModule",
    formGroup: "ReactiveFormsModule",
    formControl: "ReactiveFormsModule",
    formControlName: "ReactiveFormsModule",
    formGroupName: "ReactiveFormsModule",
    formArrayName: "ReactiveFormsModule",
  };
  const needs = (st: any, name: string, tag: string) => {
    if (st.known.provides.has(name)) return;
    const wanted = NG0303[name] ?? name;
    const kind =
      name.startsWith("ng") && !["ngModel", "ngForm"].includes(name) ? "directive" : "directive";
    void kind;
    throw new Error(
      `NG8002: Can't bind to '${name}' since it isn't a known property of '${tag}' (used in the '${st.cls.name}' component template). Add '${wanted}' to the 'imports' of ${st.cls.name}.`,
    );
  };

  const knownFor = (cls: any) => {
    if (cls.__known) return cls.__known;
    const provides = new Set<string>();
    const components = new Map<string, any>();
    const pipes = new Map<string, any>();
    const add = (item: any) => {
      if (!item) return;
      if (Array.isArray(item)) {
        item.forEach(add);
        return;
      }
      if (item.__provides) {
        for (const p of item.__provides) provides.add(p);
        return;
      }
      const info = item.__ng;
      if (!info) return;
      if (info.kind === "Component") {
        const selector = String((info.meta && info.meta.selector) || "").trim();
        if (selector) components.set(selector.toLowerCase(), item);
      } else if (info.kind === "Pipe") pipes.set(info.meta.name, item);
      else if (info.kind === "NgModule") {
        add(info.meta.exports);
        add(info.meta.imports);
      }
    };
    add(cls.__ng.meta.imports || []);
    add(cls);
    cls.__known = { provides, components, pipes };
    return cls.__known;
  };

  const collect = (
    nodes: any[],
    out: { selects: string[]; refs: Set<string>; templates: any[] },
  ) => {
    for (const node of nodes) {
      if (!node) continue;
      if (node.k === "el") {
        if (node.tag.toLowerCase() === "ng-content") {
          const sel = node.attrs.find((a: any) => a.n === "select");
          out.selects.push(sel && sel.v ? sel.v : "");
        }
        for (const a of node.attrs) if (a.n[0] === "#") out.refs.add(a.n.slice(1));
        if (node.tag.toLowerCase() === "ng-template") out.templates.push(node);
        collect(node.kids, out);
      } else if (node.k === "star") collect([node.el], out);
      else if (node.k === "if") for (const b of node.branches) collect(b.kids, out);
      else if (node.k === "for") {
        collect(node.kids, out);
        if (node.empty) collect(node.empty, out);
      } else if (node.k === "switch") for (const c of node.cases) collect(c.kids, out);
      else if (node.kids) collect(node.kids, out);
    }
  };
  const templateOf = (cls: any) => {
    if (cls.__tpl) return cls.__tpl;
    const meta = cls.__ng.meta;
    let nodes: any[];
    try {
      nodes = parseTemplate(String(meta.template ?? ""));
    } catch (error: any) {
      throw new Error(`${cls.name}: ${error.message}`);
    }
    const out = { selects: [] as string[], refs: new Set<string>(), templates: [] as any[] };
    collect(nodes, out);
    cls.__tpl = { nodes, ...out };
    return cls.__tpl;
  };

  const injectedStyles = new Set<string>();
  const addStyles = (cls: any) => {
    const meta = cls.__ng.meta;
    const list = flat(meta.styles ?? []);
    if (!list.length || injectedStyles.has(cls)) return;
    injectedStyles.add(cls);
    const selector = String(meta.selector || "").trim();
    try {
      const style = g.document.createElement("style");
      style.setAttribute("data-ng", cls.name);
      style.textContent = list
        .map((css: string) => String(css).replace(/:host\b/g, selector || "*"))
        .join("\n");
      (g.document.head || g.document.body).appendChild(style);
    } catch {
      // A page without a head can do without styles.
    }
  };

  /* ---- the scope a template expression is evaluated in */

  const makeScope = (st: any, locals: any, path: string, slots: any): any => ({
    st,
    locals,
    path,
    slots,
    proxy: null,
  });
  const childScope = (sc: any, locals?: any, suffix = ""): any => ({
    st: sc.st,
    locals: locals ?? Object.create(sc.locals),
    path: sc.path + suffix,
    slots: sc.slots,
    proxy: null,
  });
  const proxyOf = (sc: any) => {
    if (sc.proxy) return sc.proxy;
    const st = sc.st;
    const locals = sc.locals;
    sc.proxy = new Proxy(
      {},
      {
        has: (_t, key) =>
          typeof key === "string" &&
          (key in locals ||
            key in st.inst ||
            key === "__pipe" ||
            key in st.refs ||
            st.tpl.refs.has(key)),
        get: (_t, key) => {
          if (key === Symbol.unscopables) return undefined;
          if (key === "__st") return st;
          if (key === "__path") return sc.path;
          if (key === "__pipe") return pipeCall;
          if ((key as string) in locals) return locals[key as string];
          if ((key as string) in st.inst) {
            const value = st.inst[key as string];
            return typeof value === "function" &&
              !Object.prototype.hasOwnProperty.call(st.inst, key)
              ? value.bind(st.inst)
              : value;
          }
          return st.refs[key as string];
        },
        set: (_t, key, value) => {
          if ((key as string) in locals && !((key as string) in st.inst))
            locals[key as string] = value;
          else st.inst[key as string] = value;
          return true;
        },
      },
    );
    return sc.proxy;
  };
  const evaluate = (sc: any, code: string) => {
    try {
      return compile(code, false)(proxyOf(sc), undefined);
    } catch (error: any) {
      if (error instanceof TypeError && sc.st.tpl.refs.size) {
        for (const name of sc.st.tpl.refs)
          if (new RegExp(`\\b${name}\\b`).test(code)) return undefined;
      }
      if (error && typeof error.message === "string" && !error.__ng) {
        error.message = `${error.message} (in "${code.trim()}" of ${sc.st.cls.name})`;
        error.__ng = true;
      }
      throw error;
    }
  };
  const execute = (sc: any, code: string, event?: any) => {
    try {
      const result = compile(code, true)(proxyOf(sc), event);
      requestRender();
      return result;
    } catch (error: any) {
      g.__appError = g.__appError || error;
      throw error;
    }
  };

  function pipeCall(scope: any, nameAndSite: string, value: any, ...args: any[]) {
    const st = scope.__st;
    const [name, site] = nameAndSite.split("#") as [string, string];
    const custom = st.known.pipes.get(name);
    if (name === "async") {
      if (!st.known.provides.has("pipe:async"))
        throw new Error(
          `NG8004: No pipe found with name 'async'. Add AsyncPipe (or CommonModule) to the 'imports' of ${st.cls.name}.`,
        );
      const key = `${site}@${scope.__path}`;
      let entry = st.async.get(key);
      if (!entry || entry.source !== value) {
        if (entry && entry.sub) entry.sub.unsubscribe();
        entry = { source: value, value: entry ? null : null, sub: null };
        st.async.set(key, entry);
        if (value && typeof value.subscribe === "function")
          entry.sub = value.subscribe({
            next: (v: any) => {
              entry.value = v;
              requestRender();
            },
            error: (e: any) => {
              g.__appError = g.__appError || e;
            },
          });
        else if (value && typeof value.then === "function")
          value.then((v: any) => {
            entry.value = v;
            requestRender();
          });
      }
      return entry.value;
    }
    if (custom) {
      let inst = st.pipeInstances.get(custom);
      if (!inst) {
        inst = runIn(st.inj, st, () => construct(custom, st.inj));
        st.pipeInstances.set(custom, inst);
      }
      return inst.transform(value, ...args);
    }
    const builtin = PIPES[name];
    if (!builtin)
      throw new Error(
        `NG8004: No pipe found with name '${name}'. Check the spelling, or make the pipe and add it to 'imports'.`,
      );
    if (!st.known.provides.has(`pipe:${name}`)) {
      const entry = Object.values(PIPE_CLASSES).find((c: any) => c.__pipeName === name) as any;
      throw new Error(
        `NG8004: No pipe found with name '${name}'. Add ${entry ? entry.name : "the pipe"} (or CommonModule) to the 'imports' of ${st.cls.name}.`,
      );
    }
    return builtin(value, ...args);
  }

  /* ---- drawing a template */

  function renderNodes(nodes: any[], sc: any): any[] {
    const out: any[] = [];
    for (const node of nodes) {
      const r = renderNode(node, sc);
      if (r !== null && r !== undefined) out.push(r);
    }
    return out;
  }
  const show = (value: any) =>
    value === null || value === undefined
      ? ""
      : Array.isArray(value)
        ? value.join(",")
        : typeof value === "object"
          ? String(value) === "[object Object]"
            ? "[object Object]"
            : String(value)
          : String(value);

  function renderNode(node: any, sc: any): any {
    switch (node.k) {
      case "text": {
        let text = "";
        for (const part of node.parts)
          text += typeof part === "string" ? part : show(evaluate(sc, part.expr));
        return text;
      }
      case "el":
        return renderElement(node, sc);
      case "star":
        return renderStar(node, sc);
      case "let":
        sc.locals[node.name] = evaluate(sc, node.expr);
        return null;
      case "defer":
        return h(Fragment, null, ...renderNodes(node.kids, sc));
      case "if": {
        for (let b = 0; b < node.branches.length; b += 1) {
          const branch = node.branches[b];
          if (branch.header === null)
            return h(
              Fragment,
              { key: `${node.id}:${b}` },
              ...renderNodes(branch.kids, childScope(sc)),
            );
          const parts = splitTop(branch.header, ";");
          const value = evaluate(sc, parts[0] as string);
          if (value) {
            const inner = childScope(sc);
            for (const p of parts.slice(1)) {
              const m = /^\s*as\s+(\w+)\s*$/.exec(p);
              if (m) inner.locals[m[1] as string] = value;
            }
            return h(Fragment, { key: `${node.id}:${b}` }, ...renderNodes(branch.kids, inner));
          }
        }
        return null;
      }
      case "for":
        return renderFor(node, sc);
      case "switch": {
        const value = evaluate(sc, node.expr);
        let chosen: any = null;
        for (const c of node.cases) {
          if (c.isDefault) continue;
          if (evaluate(sc, c.header) === value) {
            chosen = c;
            break;
          }
        }
        if (!chosen) chosen = node.cases.find((c: any) => c.isDefault) ?? null;
        return chosen
          ? h(
              Fragment,
              { key: `${node.id}:${node.cases.indexOf(chosen)}` },
              ...renderNodes(chosen.kids, childScope(sc)),
            )
          : null;
      }
      default:
        return null;
    }
  }

  function renderFor(node: any, sc: any): any {
    const parts = splitTop(node.header, ";");
    const head = /^\s*(\w+)\s+of\s+([\s\S]+)$/.exec(parts[0] as string);
    if (!head)
      throw new Error("NG5002: @for needs the form: @for (item of items; track item.id) { ... }");
    const itemName = head[1] as string;
    let trackCode: string | null = null;
    const aliases: [string, string][] = [];
    for (const part of parts.slice(1)) {
      const t = /^\s*track\s+([\s\S]+)$/.exec(part);
      if (t) trackCode = t[1] as string;
      const l = /^\s*let\s+([\s\S]+)$/.exec(part);
      if (l)
        for (const piece of splitTop(l[1] as string, ",")) {
          const pair = /^\s*(\w+)\s*=\s*(\$\w+)\s*$/.exec(piece);
          if (pair) aliases.push([pair[1] as string, pair[2] as string]);
        }
    }
    if (trackCode === null)
      throw new Error(
        'NG5002: @for loop must have a "track" expression, for example: @for (item of items; track item.id) { ... }',
      );
    const list = evaluate(sc, head[2] as string);
    const items: any[] =
      list === null || list === undefined ? [] : Array.isArray(list) ? list : Array.from(list);
    if (items.length === 0 && node.empty)
      return h(Fragment, { key: `${node.id}:empty` }, ...renderNodes(node.empty, childScope(sc)));
    const seen = new Map<string, number>();
    const out: any[] = [];
    items.forEach((item, index) => {
      const locals = Object.create(sc.locals);
      locals[itemName] = item;
      locals.$index = index;
      locals.$count = items.length;
      locals.$first = index === 0;
      locals.$last = index === items.length - 1;
      locals.$even = index % 2 === 0;
      locals.$odd = index % 2 === 1;
      for (const [name, source] of aliases) locals[name] = locals[source];
      const inner = childScope(sc, locals);
      let key = String(evaluate(inner, trackCode as string));
      const times = seen.get(key) ?? 0;
      seen.set(key, times + 1);
      if (times) key = `${key}#${times}`;
      inner.path = `${sc.path}/${node.id}:${key}`;
      out.push(h(Fragment, { key }, ...renderNodes(node.kids, inner)));
    });
    return out;
  }

  const parseMicro = (code: string) =>
    splitTop(code, ";")
      .map((p) => p.trim())
      .filter(Boolean);

  function renderTemplate(ref: any, context: any, sc?: any): any {
    if (!ref || !ref.node) return null;
    const base = ref.sc || sc;
    const locals = Object.create(base.locals);
    for (const a of ref.node.attrs) {
      if (a.n.startsWith("let-")) {
        const name = a.n.slice(4);
        locals[name] = a.v
          ? context
            ? context[a.v]
            : undefined
          : context
            ? context.$implicit
            : undefined;
      }
    }
    return h(Fragment, null, ...renderNodes(ref.node.kids, childScope(base, locals)));
  }

  function renderStar(node: any, sc: any): any {
    const st = sc.st;
    const dir: string = node.dir;
    const tag = node.el.tag;
    needs(st, dir, tag);
    const parts = parseMicro(node.expr);
    if (dir === "ngIf") {
      let cond = parts[0] as string;
      let alias: string | null = null;
      const asMatch = /^([\s\S]+?)\s+as\s+(\w+)$/.exec(cond);
      if (asMatch) {
        cond = asMatch[1] as string;
        alias = asMatch[2] as string;
      }
      const value = evaluate(sc, cond);
      let elseRef: string | null = null;
      let thenRef: string | null = null;
      for (const p of parts.slice(1)) {
        const e = /^else\s+(\w+)$/.exec(p);
        if (e) elseRef = e[1] as string;
        const t = /^then\s+(\w+)$/.exec(p);
        if (t) thenRef = t[1] as string;
      }
      if (value) {
        const inner = childScope(sc);
        if (alias) inner.locals[alias] = value;
        if (thenRef)
          return h(
            Fragment,
            { key: `${node.id}:then` },
            renderTemplate(st.refs[thenRef], { $implicit: value }, sc),
          );
        return h(Fragment, { key: `${node.id}:t` }, renderElement(node.el, inner));
      }
      if (elseRef)
        return h(Fragment, { key: `${node.id}:else` }, renderTemplate(st.refs[elseRef], {}, sc));
      return null;
    }
    if (dir === "ngFor") {
      const head = /^let\s+(\w+)\s+of\s+([\s\S]+)$/.exec(parts[0] as string);
      if (!head) throw new Error('NG0303: *ngFor needs the form: *ngFor="let item of items"');
      const itemName = head[1] as string;
      let trackBy: any = null;
      const vars: [string, string][] = [];
      for (const p of parts.slice(1)) {
        const t = /^trackBy\s*:\s*([\s\S]+)$/.exec(p);
        if (t) trackBy = evaluate(sc, t[1] as string);
        const l = /^let\s+(\w+)\s*=\s*(\w+)$/.exec(p);
        if (l) vars.push([l[1] as string, l[2] as string]);
        const a = /^(\w+)\s+as\s+(\w+)$/.exec(p);
        if (a) vars.push([a[2] as string, a[1] as string]);
      }
      const list = evaluate(sc, head[2] as string);
      const items: any[] =
        list === null || list === undefined ? [] : Array.isArray(list) ? list : Array.from(list);
      return items.map((item, index) => {
        const locals = Object.create(sc.locals);
        locals[itemName] = item;
        const info: any = {
          index,
          count: items.length,
          first: index === 0,
          last: index === items.length - 1,
          even: index % 2 === 0,
          odd: index % 2 === 1,
        };
        for (const [name, source] of vars) locals[name] = info[source];
        locals.$implicit = item;
        const key = trackBy ? String(trackBy(index, item)) : String(index);
        const inner = childScope(sc, locals, `/${node.id}:${key}`);
        return h(Fragment, { key }, renderElement(node.el, inner));
      });
    }
    if (dir === "ngSwitchCase" || dir === "ngSwitchDefault") {
      const current = sc.locals.__ngSwitch;
      if (dir === "ngSwitchCase" && current !== evaluate(sc, node.expr)) return null;
      if (dir === "ngSwitchDefault" && sc.locals.__ngSwitchMatched) return null;
      return renderElement(node.el, sc);
    }
    if (dir === "ngTemplateOutlet") {
      const ref = evaluate(sc, parts[0] as string);
      let context: any = {};
      for (const p of parts.slice(1)) {
        const c = /^context\s*:\s*([\s\S]+)$/.exec(p);
        if (c) context = evaluate(sc, c[1] as string);
      }
      return renderTemplate(ref, context, sc);
    }
    throw new Error(`NG0303: Unknown structural directive *${dir}.`);
  }

  /* ---- forms in templates */

  const getModel = (st: any, key: string) => {
    let model = st.models.get(key);
    if (!model) {
      model = {
        value: "",
        touchedFlag: false,
        dirtyFlag: false,
        rules: {} as any,
        get touched() {
          return model.touchedFlag;
        },
        get untouched() {
          return !model.touchedFlag;
        },
        get dirty() {
          return model.dirtyFlag;
        },
        get pristine() {
          return !model.dirtyFlag;
        },
        get errors() {
          const r = model.rules;
          const v = model.value;
          const empty = v === null || v === undefined || v === "";
          const out: any = {};
          if (r.required && (empty || v === false)) out.required = true;
          if (!empty) {
            if (r.minlength !== undefined && String(v).length < Number(r.minlength))
              out.minlength = {
                requiredLength: Number(r.minlength),
                actualLength: String(v).length,
              };
            if (r.maxlength !== undefined && String(v).length > Number(r.maxlength))
              out.maxlength = {
                requiredLength: Number(r.maxlength),
                actualLength: String(v).length,
              };
            if (r.pattern && !new RegExp(`^(?:${r.pattern})$`).test(String(v)))
              out.pattern = { requiredPattern: r.pattern, actualValue: v };
            if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) out.email = true;
            if (r.min !== undefined && Number(v) < Number(r.min))
              out.min = { min: Number(r.min), actual: v };
            if (r.max !== undefined && Number(v) > Number(r.max))
              out.max = { max: Number(r.max), actual: v };
          }
          return Object.keys(out).length ? out : null;
        },
        get valid() {
          return model.errors === null;
        },
        get invalid() {
          return model.errors !== null;
        },
        get status() {
          return model.valid ? "VALID" : "INVALID";
        },
        control: null as any,
      };
      model.control = model;
      st.models.set(key, model);
    }
    return model;
  };
  const makeNgForm = () => {
    const form: any = {
      models: new Map<string, any>(),
      submitted: false,
      get value() {
        const out: any = {};
        for (const [name, m] of form.models) out[name] = m.value;
        return out;
      },
      get valid() {
        return Array.from(form.models.values()).every((m: any) => m.valid);
      },
      get invalid() {
        return !form.valid;
      },
      get dirty() {
        return Array.from(form.models.values()).some((m: any) => m.dirty);
      },
      get touched() {
        return Array.from(form.models.values()).some((m: any) => m.touched);
      },
      get pristine() {
        return !form.dirty;
      },
      get controls() {
        const out: any = {};
        for (const [name, m] of form.models) out[name] = m;
        return out;
      },
      get errors() {
        return null;
      },
      reset() {
        form.submitted = false;
        for (const m of form.models.values()) {
          m.touchedFlag = false;
          m.dirtyFlag = false;
        }
        requestRender();
      },
      resetForm() {
        form.reset();
      },
    };
    form.form = form;
    return form;
  };

  const eventProp = (name: string) => {
    const base = name.split(".")[0] as string;
    const map: Record<string, string> = {
      dblclick: "onDoubleClick",
      mouseenter: "onMouseEnter",
      mouseleave: "onMouseLeave",
      mouseover: "onMouseOver",
      mouseout: "onMouseOut",
      mousedown: "onMouseDown",
      mouseup: "onMouseUp",
      keyup: "onKeyUp",
      keydown: "onKeyDown",
      keypress: "onKeyPress",
      change: "onChange",
      input: "onInput",
      focusin: "onFocus",
      focusout: "onBlur",
    };
    return map[base] ?? `on${base.charAt(0).toUpperCase()}${base.slice(1)}`;
  };
  const KEYS: Record<string, string> = {
    enter: "enter",
    escape: "escape",
    esc: "escape",
    space: " ",
    tab: "tab",
    arrowup: "arrowup",
    arrowdown: "arrowdown",
    arrowleft: "arrowleft",
    arrowright: "arrowright",
  };

  /** Does this element (or a link inside it) point at the page that is shown? */
  const linkTargets = (node: any, sc: any, out: string[]) => {
    for (const a of node.attrs || []) {
      if (a.n === "routerLink" && a.v) out.push(a.v);
      else if (a.n === "[routerLink]" && a.v) {
        const router = sc.st.inj.get(Router);
        try {
          out.push(router.build(flat([evaluate(sc, a.v)]), { relativeTo: sc.st.route }));
        } catch {
          // A link that cannot be worked out is not active.
        }
      }
    }
    for (const kid of node.kids || []) linkTargets(kid.k === "star" ? kid.el : kid, sc, out);
  };

  function renderElement(node: any, sc: any): any {
    const st = sc.st;
    const tag: string = node.tag;
    const lower = tag.toLowerCase();

    if (lower === "ng-container") {
      const outlet = node.attrs.find((a: any) => a.n === "[ngTemplateOutlet]");
      if (outlet) {
        needs(st, "ngTemplateOutlet", "ng-container");
        const ctx = node.attrs.find((a: any) => a.n === "[ngTemplateOutletContext]");
        return renderTemplate(evaluate(sc, outlet.v), ctx ? evaluate(sc, ctx.v) : {}, sc);
      }
      return h(Fragment, null, ...renderNodes(node.kids, sc));
    }
    if (lower === "ng-template") return null;
    if (lower === "ng-content") {
      const sel = node.attrs.find((a: any) => a.n === "select");
      const slot = sc.slots ? sc.slots[sel && sel.v ? sel.v : ""] : null;
      return slot ? h(Fragment, null, ...slot) : null;
    }
    if (lower === "router-outlet") {
      if (!st.known.provides.has("router-outlet"))
        throw new Error(
          `NG8001: 'router-outlet' is not a known element: add RouterOutlet to the 'imports' of ${st.cls.name}.`,
        );
      return h(OutletView, null);
    }

    const Cmp = st.known.components.get(lower);
    if (!Cmp && lower.includes("-") && !/^(?:svg|math)-/.test(lower))
      throw new Error(
        `NG8001: '${tag}' is not a known element: 1. If '${tag}' is an Angular component, then verify that it is included in the 'imports' of ${st.cls.name}. 2. If '${tag}' is a Web Component then add 'CUSTOM_ELEMENTS_SCHEMA'.`,
      );

    const props: any = {};
    const classes: string[] = [];
    let style: any = null;
    const inputs: any = {};
    const events: Record<string, (value: any, e?: any) => any> = {};
    const staticAttrs: Record<string, string> = {};
    const exportsFor: { name: string; as: string }[] = [];
    let model: any = null;
    let control: any = null;
    let link: any = null;
    let linkActive: any = null;
    let linkOptions: any = null;
    let ngClass: any = null;
    let ngStyle: any = null;
    let groupBinding: any = null;
    let switchValue: any = undefined;
    let hasSwitch = false;
    const validators: any = {};
    const boundProps: any = {};
    let scope = sc;

    // 1. attributes that provide something to the elements inside (forms, switch)
    for (const a of node.attrs) {
      const n = a.n;
      const v = a.v;
      if (n === "[formGroup]" || n === "formGroup") {
        needs(st, "formGroup", tag);
        const group = evaluate(sc, v as string);
        if (!group)
          throw new Error("NG01052: formGroup expects a FormGroup instance. Please pass one in.");
        if (scope === sc) scope = childScope(sc);
        scope.locals.__group = group;
        groupBinding = group;
      } else if (
        n === "formGroupName" ||
        n === "[formGroupName]" ||
        n === "formArrayName" ||
        n === "[formArrayName]"
      ) {
        needs(st, n.replace(/[[\]]/g, ""), tag);
        const parent = sc.locals.__group;
        const key = n[0] === "[" ? evaluate(sc, v as string) : v;
        const found = parent ? parent.get([key]) : null;
        if (!found) throw new Error(`NG01051: Cannot find control with name: '${key}'`);
        if (scope === sc) scope = childScope(sc);
        scope.locals.__group = found;
      } else if (n === "[ngSwitch]") {
        needs(st, "ngSwitch", tag);
        switchValue = evaluate(sc, v as string);
        hasSwitch = true;
      }
    }
    if (hasSwitch) {
      if (scope === sc) scope = childScope(sc);
      scope.locals.__ngSwitch = switchValue;
      scope.locals.__ngSwitchMatched = node.kids.some(
        (k: any) =>
          k.k === "star" && k.dir === "ngSwitchCase" && evaluate(scope, k.expr) === switchValue,
      );
    }
    if (lower === "form" && st.known.provides.has("ngForm") && !groupBinding) {
      const key = `${sc.path}/${node.id}:form`;
      let form = st.models.get(key);
      if (!form) {
        form = makeNgForm();
        st.models.set(key, form);
      }
      if (scope === sc) scope = childScope(sc);
      scope.locals.__ngForm = form;
    }

    // 2. the attributes themselves
    for (const a of node.attrs) {
      const n = a.n;
      const v = a.v;
      if (n[0] === "#") {
        exportsFor.push({ name: n.slice(1), as: v || "" });
        continue;
      }
      if (
        n === "[formGroup]" ||
        n === "formGroup" ||
        n === "[formGroupName]" ||
        n === "formGroupName" ||
        n === "[formArrayName]" ||
        n === "formArrayName" ||
        n === "[ngSwitch]"
      )
        continue;
      if (n.startsWith("[(") && n.endsWith(")]")) {
        const base = n.slice(2, -2);
        if (base === "ngModel" && !Cmp) {
          needs(st, "ngModel", tag);
          model = { expr: v, two: true };
        } else {
          inputs[base] = evaluate(scope, v as string);
          events[`${base}Change`] = (value: any) => execute(scope, `${v} = $event`, value);
        }
        continue;
      }
      if (n[0] === "[") {
        const base = n.slice(1, -1);
        if (base === "ngModel") {
          needs(st, "ngModel", tag);
          model = { expr: v, two: false };
        } else if (base === "ngClass") {
          needs(st, "ngClass", tag);
          ngClass = evaluate(scope, v as string);
        } else if (base === "ngStyle") {
          needs(st, "ngStyle", tag);
          ngStyle = evaluate(scope, v as string);
        } else if (base === "routerLink") {
          needs(st, "routerLink", tag);
          link = evaluate(scope, v as string);
        } else if (base === "routerLinkActiveOptions") linkOptions = evaluate(scope, v as string);
        else if (base === "formControl" && !Cmp) {
          needs(st, "formControl", tag);
          control = evaluate(scope, v as string);
        } else if (base === "formControlName" && !Cmp) {
          needs(st, "formControlName", tag);
          const group = scope.locals.__group;
          const key = evaluate(scope, v as string);
          control = group ? group.get([key]) : null;
          if (!control) throw new Error(`NG01001: Cannot find control with name: '${key}'`);
        } else if (base.startsWith("attr.")) {
          const value = evaluate(scope, v as string);
          if (value !== null && value !== undefined && value !== false)
            props[base.slice(5)] = value === true ? "" : String(value);
        } else if (base.startsWith("class.")) {
          if (evaluate(scope, v as string)) classes.push(base.slice(6));
        } else if (base.startsWith("style.")) {
          const [prop, unit] = base.slice(6).split(".") as [string, string | undefined];
          const value = evaluate(scope, v as string);
          if (value !== null && value !== undefined && value !== false) {
            style = style || {};
            style[camel(prop)] = unit ? `${value}${unit}` : value;
          }
        } else if (
          base === "required" ||
          base === "minlength" ||
          base === "maxlength" ||
          base === "pattern" ||
          base === "min" ||
          base === "max" ||
          base === "email"
        ) {
          validators[base] = evaluate(scope, v as string);
          props[reactName(base)] = validators[base];
        } else if (Cmp) {
          inputs[base] = evaluate(scope, v as string);
        } else if (base === "ngTemplateOutlet" || base === "ngTemplateOutletContext") {
          // handled on <ng-container>
        } else if (base === "innerHTML") {
          props.dangerouslySetInnerHTML = { __html: String(evaluate(scope, v as string) ?? "") };
        } else if (
          (base === "value" || base === "checked") &&
          (lower === "input" || lower === "textarea" || lower === "select")
        ) {
          boundProps[base] = evaluate(scope, v as string);
        } else {
          const value = evaluate(scope, v as string);
          props[NG_PROPS[base] ?? reactName(base)] = value === null ? undefined : value;
        }
        continue;
      }
      if (n[0] === "(") {
        const name = n.slice(1, -1);
        const code = v as string;
        events[name] = (value: any) => execute(scope, code, value);
        continue;
      }
      // a plain attribute
      const lowerName = n.toLowerCase();
      if (lowerName === "class") {
        classes.push(
          ...String(v ?? "")
            .split(/\s+/)
            .filter(Boolean),
        );
        continue;
      }
      if (lowerName === "style") {
        style = { ...(style || {}), ...parseStyle(String(v ?? "")) };
        continue;
      }
      if (n === "ngModel") {
        needs(st, "ngModel", tag);
        model = { expr: null, two: false };
        continue;
      }
      if (n === "routerLink") {
        needs(st, "routerLink", tag);
        link = v;
        continue;
      }
      if (n === "routerLinkActive") {
        needs(st, "routerLinkActive", tag);
        linkActive = v || "";
        continue;
      }
      if (n === "formControlName" && !Cmp) {
        needs(st, "formControlName", tag);
        const group = scope.locals.__group;
        control = group ? group.get([v]) : null;
        if (!control) throw new Error(`NG01001: Cannot find control with name: '${v}'`);
        continue;
      }
      if (n === "ngNativeValidate" || n === "ngSubmit") continue;
      if (
        lowerName === "required" ||
        lowerName === "minlength" ||
        lowerName === "maxlength" ||
        lowerName === "pattern" ||
        lowerName === "min" ||
        lowerName === "max" ||
        lowerName === "email"
      ) {
        validators[lowerName] = lowerName === "required" || lowerName === "email" ? true : v;
      }
      staticAttrs[n] = v ?? "";
      props[reactName(n)] = v === null ? true : v;
      if (lowerName === "value" && !Cmp && (lower === "input" || lower === "textarea")) {
        props.defaultValue = v ?? "";
        delete props.value;
      }
    }

    // 3. directives that change the element
    if (ngClass) {
      if (typeof ngClass === "string") classes.push(...ngClass.split(/\s+/).filter(Boolean));
      else if (Array.isArray(ngClass)) classes.push(...ngClass.filter(Boolean));
      else
        for (const k of Object.keys(ngClass))
          if (ngClass[k]) classes.push(...k.split(/\s+/).filter(Boolean));
    }
    if (ngStyle) {
      style = style || {};
      for (const k of Object.keys(ngStyle)) style[camel(k)] = ngStyle[k];
    }
    if (link !== null) {
      const router = st.inj.get(Router);
      const url = router.build(typeof link === "string" ? [link] : flat([link]), {
        relativeTo: st.route,
      });
      props.href = url;
      const original = props.onClick;
      props.onClick = (e: any) => {
        if (original) original(e);
        if (e && (e.ctrlKey || e.metaKey || e.shiftKey)) return;
        if (props.target && props.target !== "_self") return;
        if (e && e.preventDefault) e.preventDefault();
        router.navigateByUrl(url);
      };
      if (linkActive !== null) {
        const targets: string[] = [url];
        for (const kid of node.kids) linkTargets(kid.k === "star" ? kid.el : kid, sc, targets);
        const exact = !!(linkOptions && linkOptions.exact);
        if (targets.some((t) => router.isActive(t, exact)))
          classes.push(...String(linkActive).split(/\s+/).filter(Boolean));
      }
    }
    if (classes.length) props.className = classes.join(" ");
    if (style) props.style = style;

    // 4. forms
    if (!Cmp) {
      const type = String(staticAttrs.type ?? props.type ?? "text").toLowerCase();
      const bind = (read: () => any, write: (v: any) => void, touch: () => void) => {
        const value = read();
        if (lower === "input" && type === "checkbox") {
          props.checked = !!value;
          const was = props.onChange;
          props.onChange = (e: any) => {
            write(!!e.target.checked);
            if (was) was(e);
          };
        } else if (lower === "input" && type === "radio") {
          props.checked = value === props.value;
          props.onChange = (e: any) => {
            if (e.target.checked) write(props.value);
          };
        } else if (lower === "input" && (type === "number" || type === "range")) {
          props.value = value === null || value === undefined ? "" : value;
          props.onChange = (e: any) => write(e.target.value === "" ? null : Number(e.target.value));
        } else {
          props.value = value === null || value === undefined ? "" : value;
          props.onChange = (e: any) => write(e.target.value);
        }
        const blur = props.onBlur;
        props.onBlur = (e: any) => {
          touch();
          if (blur) blur(e);
          requestRender();
        };
      };
      if (model) {
        const form = scope.locals.__ngForm;
        const name = staticAttrs.name ?? (props.name as string | undefined);
        const key = `${scope.path}/${node.id}:${name ?? ""}`;
        const state = getModel(st, key);
        state.rules = validators;
        if (form) {
          if (!name)
            throw new Error(
              "NG01352: If ngModel is used within a form tag, either the name attribute must be set or the form control must be defined as 'standalone' in ngModelOptions.",
            );
          form.models.set(name, state);
        }
        const read = () => (model.expr ? evaluate(scope, model.expr) : state.value);
        state.value = read();
        bind(
          read,
          (v) => {
            state.value = v;
            state.dirtyFlag = true;
            if (model.expr && (model.two || true)) {
              if (model.two) execute(scope, `${model.expr} = $event`, v);
            }
            if (!model.two && !model.expr) state.value = v;
            if (events.ngModelChange) events.ngModelChange(v);
            requestRender();
          },
          () => {
            state.touchedFlag = true;
          },
        );
        delete events.ngModelChange;
        for (const ex of exportsFor) if (ex.as === "ngModel") st.refs[ex.name] = state;
      }
      if (control) {
        if (control.disabledFlag) props.disabled = true;
        bind(
          () => control.value,
          (v) => {
            control.value = v;
            control.markAsDirty();
            control.updateValueAndValidity();
          },
          () => control.markAsTouched(),
        );
      }
      if (lower === "form") {
        const ngForm = scope.locals.__ngForm;
        for (const ex of exportsFor) if (ex.as === "ngForm" && ngForm) st.refs[ex.name] = ngForm;
        const onNgSubmit = events.ngSubmit;
        const onSubmitEvent = events.submit;
        const intercept = !!(ngForm || groupBinding || onNgSubmit || onSubmitEvent);
        if (intercept) {
          props.onSubmit = (e: any) => {
            if (e && e.preventDefault) e.preventDefault();
            if (ngForm) ngForm.submitted = true;
            if (groupBinding) groupBinding.markAllAsTouched();
            if (onNgSubmit) onNgSubmit(e);
            if (onSubmitEvent) onSubmitEvent(e);
            requestRender();
          };
          delete events.ngSubmit;
          delete events.submit;
        }
      }
    }

    // 5. events
    const eventFor = (name: string, fn: any) => {
      const [base, ...modifiers] = name.split(".") as [string, ...string[]];
      const wanted = modifiers.map((m) => KEYS[m.toLowerCase()] ?? m.toLowerCase());
      return (e: any) => {
        if (wanted.length && e && e.key !== undefined) {
          const key = String(e.key).toLowerCase();
          if (!wanted.includes(key)) return undefined;
        }
        const result = fn(e);
        if (result === false && e && e.preventDefault) e.preventDefault();
        return result;
      };
      void base;
    };

    if (Cmp) {
      const mine = [...exportsFor];
      const slots = slotsFor(node, Cmp, sc);
      const hostProps = { ...props };
      for (const key of Object.keys(staticAttrs)) void key;
      return h(hostFor(Cmp), {
        __inputs: inputs,
        __events: events,
        __static: staticAttrs,
        __hostProps: hostProps,
        __slots: slots,
        __ref: (inst: any) => {
          for (const ex of mine) if (!ex.as) st.refs[ex.name] = inst;
        },
      });
    }

    for (const name of Object.keys(events)) {
      const prop = eventProp(name);
      const fn = eventFor(name, events[name]);
      const was = props[prop];
      props[prop] = was
        ? (e: any) => {
            was(e);
            return fn(e);
          }
        : fn;
      if (name === "input" || name === "change") {
        // (change) fires after the page's own handler, as in a browser
      }
    }
    if (lower === "input" || lower === "textarea" || lower === "select") {
      if (("value" in props || "checked" in props) && !props.onChange && !props.onInput)
        props.onChange = () => {};
    }
    const named = exportsFor.filter((x) => !x.as);
    const bound = Object.keys(boundProps).length && !model && !control ? boundProps : null;
    if (named.length || bound) {
      const boundKey = `${scope.path}/${node.id}`;
      props.ref = (el: any) => {
        for (const ex of named) st.refs[ex.name] = el;
        if (el && bound)
          for (const k of Object.keys(bound)) {
            const key = `${boundKey}:${k}`;
            if (!st.bound.has(key) || st.bound.get(key) !== bound[k]) {
              st.bound.set(key, bound[k]);
              el[k] =
                k === "checked"
                  ? !!bound[k]
                  : bound[k] === null || bound[k] === undefined
                    ? ""
                    : bound[k];
            }
          }
      };
    }
    if (VOID_TAGS.has(lower)) return h(tag, props);
    if (props.dangerouslySetInnerHTML) return h(tag, props);
    return h(tag, props, ...renderNodes(node.kids, scope));
  }

  /** The content between a component's tags, sorted into the places its `<ng-content>` asks for. */
  function slotsFor(node: any, Cmp: any, sc: any) {
    const tpl = templateOf(Cmp);
    const groups: Record<string, any[]> = { "": [] };
    for (const sel of tpl.selects) groups[sel] = groups[sel] || [];
    const fits = (kid: any, sel: string) => {
      if (kid.k !== "el") return false;
      const el = kid.tag.toLowerCase();
      const bracket = /\[([\w-]+)\]/.exec(sel);
      const dot = /\.([\w-]+)/.exec(sel);
      const name = /^([\w-]+)/.exec(sel);
      if (name && name[1] !== el) return false;
      if (bracket && !kid.attrs.some((a: any) => a.n === bracket[1])) return false;
      if (dot) {
        const cls = kid.attrs.find((a: any) => a.n === "class");
        if (
          !cls ||
          !String(cls.v)
            .split(/\s+/)
            .includes(dot[1] as string)
        )
          return false;
      }
      return true;
    };
    for (const kid of node.kids) {
      const target = tpl.selects.find(
        (sel: string) => sel && fits(kid.k === "star" ? kid.el : kid, sel),
      );
      (groups[target ?? ""] as any[]).push(kid);
    }
    const out: Record<string, any[]> = {};
    for (const key of Object.keys(groups)) out[key] = renderNodes(groups[key] as any[], sc);
    return out;
  }

  /* ------------------------------------------------------------------ the host of a component */

  const createInstance = (cls: any, parentInj: any, props: any) => {
    const info = cls.__ng;
    const meta = info.meta || {};
    if (meta.standalone === false)
      throw new Error(
        `${cls.name}: this version of Angular only runs standalone components. Remove 'standalone: false'.`,
      );
    const st: any = {
      cls,
      refs: Object.create(null),
      destroy: [] as (() => void)[],
      models: new Map(),
      async: new Map(),
      bound: new Map(),
      pipeInstances: new Map(),
      inst: null,
      inj: null,
      host: null,
      route: props.__route || null,
      known: knownFor(cls),
      tpl: templateOf(cls),
      inited: false,
    };
    const providers = [
      ...flat(meta.providers || []),
      ...flat(meta.viewProviders || []),
      {
        provide: ElementRef,
        useFactory: () => ({
          get nativeElement() {
            return st.host;
          },
        }),
      },
      { provide: ChangeDetectorRef, useValue: new ChangeDetectorRef() },
      { provide: DestroyRef, useFactory: () => new DestroyRef(st) },
    ];
    if (props.__route) providers.push({ provide: ActivatedRoute, useValue: props.__route });
    st.inj = new Injector(parentInj, providers, cls.name);
    runIn(st.inj, st, () => {
      st.inst = construct(cls, st.inj);
    });
    // The component's inputs and outputs: the decorated ones, and the ones made with input(), model() and output().
    const inputs: Record<string, any> = {};
    const outputs: Record<string, any> = {};
    for (const [member, field, args] of info.members || []) {
      const alias = typeof args === "string" ? args : args && args.alias;
      if (member === "Input")
        inputs[alias || field] = {
          field,
          signal: false,
          required: !!(args && args.required),
          transform: args && args.transform,
        };
      if (member === "Output") outputs[alias || field] = st.inst[field];
    }
    for (const field of Object.keys(st.inst)) {
      const value = st.inst[field];
      if (value && value.__input)
        inputs[value.__alias || field] = {
          field,
          signal: true,
          required: !!value.__required,
          model: !!value.__model,
          transform: value.__transform,
        };
      else if (value && value.__output && !Object.values(outputs).includes(value))
        outputs[value.__alias || field] = value;
    }
    st.inputSpec = inputs;
    st.outputSpec = outputs;
    st.state = { changes: {} as any };
    addStyles(cls);
    return st;
  };

  const hostCache = new Map<any, any>();
  function hostFor(cls: any): any {
    let Host = hostCache.get(cls);
    if (Host) return Host;
    const info = cls.__ng;
    if (!info || info.kind !== "Component")
      throw new Error(
        `${cls && cls.name ? cls.name : String(cls)} is used as a component, but it has no @Component decorator.`,
      );
    const selector = String(info.meta.selector || "").trim();
    const hostTag = /^[a-z][\w-]*$/i.test(selector) ? selector : "ng-component";
    Host = function AngularHost(props: any) {
      const parentInj = useContext(InjCtx);
      const ref = useRef(null as any);
      if (ref.current === null) ref.current = createInstance(cls, parentInj, props);
      const st = ref.current;
      st.route = props.__route || st.route;
      const first = !st.inited;
      const changes: any = {};
      const tag = hostTag;
      // Give the inputs their values, as Angular does before the template is drawn.
      const given: Record<string, any> = { ...(props.__static || {}), ...(props.__inputs || {}) };
      for (const key of Object.keys(props.__static || {}))
        if (!(key in st.inputSpec)) delete given[key];
      if (props.__routeInputs)
        for (const key of Object.keys(props.__routeInputs))
          if (key in st.inputSpec) given[key] = props.__routeInputs[key];
      for (const key of Object.keys(given)) {
        const spec = st.inputSpec[key];
        if (!spec)
          throw new Error(
            `NG8002: Can't bind to '${key}' since it isn't a known property of '${tag}'. If it should be an input of ${cls.name}, mark it with input() or @Input().`,
          );
        const value = spec.transform ? spec.transform(given[key]) : given[key];
        if (spec.signal) {
          const inner = st.inst[spec.field].__input;
          const before = untracked(inner);
          if (!Object.is(before, value)) {
            changes[spec.field] = {
              previousValue: before,
              currentValue: value,
              firstChange: first,
            };
            inner.set(value);
          }
        } else if (!Object.is(st.inst[spec.field], value)) {
          changes[spec.field] = {
            previousValue: st.inst[spec.field],
            currentValue: value,
            firstChange: first,
          };
          st.inst[spec.field] = value;
        }
      }
      for (const key of Object.keys(st.inputSpec)) {
        const spec = st.inputSpec[key];
        if (spec.required && !(key in given))
          throw new Error(
            `NG8008: Required input '${key}' from component ${cls.name} must be specified.`,
          );
      }
      // Outputs: a handler in the parent for each, and the rest are events on the host element.
      const hostProps: any = { ...(props.__hostProps || {}) };
      for (const key of Object.keys(props.__static || {}))
        if (key in st.inputSpec) delete hostProps[reactName(key)];
      for (const name of Object.keys(props.__events || {})) {
        const emitter = st.outputSpec[name];
        if (emitter) emitter.handler = props.__events[name];
        else if (
          name.endsWith("Change") &&
          st.inputSpec[name.slice(0, -6)] &&
          st.inst[st.inputSpec[name.slice(0, -6)].field].__model
        )
          st.inst[st.inputSpec[name.slice(0, -6)].field].__emit = props.__events[name];
        else {
          const prop = eventProp(name);
          const fn = props.__events[name];
          hostProps[prop] = (e: any) => fn(e);
        }
      }
      for (const name of Object.keys(st.outputSpec))
        if (!(props.__events && name in props.__events)) st.outputSpec[name].handler = null;
      for (const key of Object.keys(st.inputSpec)) {
        const spec = st.inputSpec[key];
        if (spec.model && props.__events && `${key}Change` in props.__events)
          st.inst[spec.field].__emit = props.__events[`${key}Change`];
      }
      if (first) {
        st.inited = true;
        runIn(st.inj, st, () => {
          if (typeof st.inst.ngOnChanges === "function" && Object.keys(changes).length)
            st.inst.ngOnChanges(changes);
          if (typeof st.inst.ngOnInit === "function") st.inst.ngOnInit();
        });
        if (props.__ref) props.__ref(st.inst);
      } else if (typeof st.inst.ngOnChanges === "function" && Object.keys(changes).length)
        st.inst.ngOnChanges(changes);

      useEffect(() => {
        if (typeof st.inst.ngAfterViewInit === "function") st.inst.ngAfterViewInit();
        if (typeof st.inst.ngAfterContentInit === "function") st.inst.ngAfterContentInit();
        return () => {
          for (const entry of st.async.values()) if (entry.sub) entry.sub.unsubscribe();
          for (const fn of st.destroy) fn();
          if (typeof st.inst.ngOnDestroy === "function") st.inst.ngOnDestroy();
        };
      }, []);
      useEffect(() => {
        for (const [member, field, args] of cls.__ng.members || []) {
          if (member === "ViewChild" && typeof args === "string") {
            const el = st.refs[args];
            st.inst[field] =
              el === undefined ? undefined : el && el.nodeType ? new ElementRef(el) : el;
          }
        }
        if (typeof st.inst.ngAfterViewChecked === "function") st.inst.ngAfterViewChecked();
      });

      // Templates may be used before they are written: make each reference to one now.
      const sc = makeScope(st, Object.create(null), "", props.__slots || {});
      for (const t of st.tpl.templates) {
        const a = t.attrs.find((x: any) => x.n[0] === "#");
        if (a) st.refs[a.n.slice(1)] = Object.assign(new TemplateRef(t), { sc });
      }
      const kids = renderNodes(st.tpl.nodes, sc);
      hostProps.ref = (el: any) => {
        st.host = el;
      };
      return h(InjCtx.Provider, { value: st.inj }, h(tag, hostProps, ...kids));
    };
    Object.defineProperty(Host, "name", { value: cls.name });
    hostCache.set(cls, Host);
    return Host;
  }

  /* ------------------------------------------------------------------- the outlet */

  function OutletView() {
    const ctx: any = useContext(OutletCtx);
    const inj: any = useContext(InjCtx);
    const router = inj.get(Router);
    const entry = router.state.chain[ctx.depth];
    if (!entry) return null;
    const route = entry.route;
    const Component = route.__component;
    if (!Component) return null;
    const bound = router.bind
      ? {
          ...entry.params,
          ...router.state.parsed.query,
          ...(route.data || {}),
          ...(entry.resolved || {}),
        }
      : undefined;
    if (!route.__id) route.__id = nodeCounter += 1;
    return h(
      OutletCtx.Provider,
      { value: { depth: ctx.depth + 1 } },
      h(hostFor(Component), {
        key: route.__id,
        __route: entry.activated,
        __routeInputs: bound,
        __inputs: {},
        __events: {},
        __static: {},
        __hostProps: {},
        __slots: {},
      }),
    );
  }

  /* ------------------------------------------------------------- starting the app */

  class AppBoundary extends Component {
    state = { error: null as any };
    static getDerivedStateFromError(error: any) {
      return { error };
    }
    componentDidCatch(error: any) {
      g.__appError = g.__appError || error;
    }
    render() {
      const { error } = this.state as any;
      if (!error) return (this.props as any).children;
      return h(
        "pre",
        { id: "ng-error", style: { color: "#b91c1c", whiteSpace: "pre-wrap", padding: "12px" } },
        String(error && error.message ? error.message : error),
      );
    }
  }

  let appRoot: any = null;
  g.__mountApp = () => {
    if (appRoot) {
      appRoot.unmount();
      appRoot = null;
    }
    forceRender = null;
    renderQueued = false;
    hostCache.clear();
    effectQueue.clear();
    g.__appError = null;
    for (const key of Object.keys(__cache)) delete __cache[key];
    g.document.body.innerHTML = '<div id="root"></div>';
    bootstrap.root = null;
    bootstrap.config = null;
    try {
      const mainFile = __find("main.ts");
      if (mainFile) __load(mainFile);
      if (!bootstrap.root) {
        const file = __find("app.component.ts");
        if (!file)
          throw new Error(
            "There is no app.component.ts. Make a file with that name: it is where the app starts (or call bootstrapApplication in main.ts).",
          );
        const mod = __load(file);
        const exported = Object.keys(mod)
          .map((k) => mod[k])
          .filter((v: any) => typeof v === "function" && v.__ng && v.__ng.kind === "Component");
        const root = exported.find((c: any) => /^App/.test(c.name)) || exported[0];
        if (!root)
          throw new Error(
            "app.component.ts must export your root component: export class AppComponent { ... } with @Component.",
          );
        bootstrap.root = root;
        const cfgFile = __find("app.config.ts");
        bootstrap.config = cfgFile ? (__load(cfgFile).appConfig ?? {}) : {};
      }
      const injector = new Injector(
        null,
        flat((bootstrap.config && bootstrap.config.providers) || []),
        "root",
      );
      const Root = bootstrap.root;
      const router = injector.has(Router) ? injector.get(Router) : null;
      const App = function AngularApp() {
        const [, set] = useState(0);
        forceRender = () => set((n: number) => n + 1);
        useEffect(
          () => () => {
            forceRender = null;
          },
          [],
        );
        return h(
          InjCtx.Provider,
          { value: injector },
          h(
            OutletCtx.Provider,
            { value: { depth: 0 } },
            h(hostFor(Root), {
              __inputs: {},
              __events: {},
              __static: {},
              __hostProps: {},
              __slots: {},
            }),
          ),
        );
      };
      appRoot = ReactDOM.createRoot(g.document.getElementById("root"));
      appRoot.render(h(AppBoundary, null, h(App, null)));
      if (router) {
        const start =
          typeof g.__startPath === "string" && g.__startPath
            ? g.__startPath
            : (g.location && g.location.pathname !== "srcdoc" && g.location.pathname) || "/";
        router
          .navigateByUrl(start + ((g.location && !g.__startPath && g.location.search) || ""))
          .catch((error: any) => {
            g.__appError = g.__appError || error;
          });
      }
    } catch (error: any) {
      g.__appError = error;
      throw error;
    }
  };
  if (!g.__grading) g.__mountApp();
}

export const angularRuntimeSource = () => `${reactBaseSource()}(${angularRuntime.toString()})();\n`;
