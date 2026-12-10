/* eslint-disable @typescript-eslint/no-explicit-any */
declare const __builtins: Record<string, unknown>;
declare const __cache: Record<string, unknown>;
declare function __find(path: string): string | null;
declare function __load(path: string): any;

import { ROUTER_RUNTIME } from "./router.js";

/** The file a React task starts from: it exports the component to show. */
export const REACT_ENTRY = "App.jsx";

/**
 * Connects the student's files to React, which has already been loaded as the globals `React` and
 * `ReactDOM` (version 18, in the browser and on the server alike). It provides `react`,
 * `react-dom` and the JSX runtime to `require`, and `__mountApp()`, which starts the app over
 * from nothing: the first thing a scenario does, so one scenario can't spoil the next.
 *
 * Written as a function so it's type-checked, then sent as its own source text.
 */
function reactRuntime(entry: string | null) {
  const g = globalThis as any;
  const React = g.React;
  const ReactDOM = g.ReactDOM;
  __builtins["react"] = React;
  __builtins["react-dom"] = ReactDOM;
  __builtins["react-dom/client"] = ReactDOM;

  const make = (type: unknown, props: any, key: unknown, spread: boolean) => {
    const { children, ...rest } = props ?? {};
    if (key !== undefined) rest.key = key;
    if (children === undefined) return React.createElement(type, rest);
    return spread && Array.isArray(children)
      ? React.createElement(type, rest, ...children)
      : React.createElement(type, rest, children);
  };
  __builtins["react/jsx-runtime"] = {
    Fragment: React.Fragment,
    jsx: (type: unknown, props: any, key: unknown) => make(type, props, key, false),
    jsxs: (type: unknown, props: any, key: unknown) => make(type, props, key, true),
  };
  __builtins["react/jsx-dev-runtime"] = {
    Fragment: React.Fragment,
    jsxDEV: (type: unknown, props: any, key: unknown) => make(type, props, key, false),
  };

  if (entry === null) return;
  let root: any = null;
  g.__mountApp = () => {
    if (root) {
      root.unmount();
      root = null;
    }
    for (const key of Object.keys(__cache)) delete __cache[key];
    g.document.body.innerHTML = '<div id="root"></div>';
    const found = __find(entry);
    if (!found)
      throw new Error(
        `There is no ${entry}. Make a file with that name: it is where the app starts.`,
      );
    const mod = __load(found);
    const App = mod && mod.default ? mod.default : mod;
    if (typeof App !== "function")
      throw new Error(`${entry} must export your component: export default function App() { ... }`);
    root = ReactDOM.createRoot(g.document.getElementById("root"));
    root.render(React.createElement(App));
  };
  g.__mountApp();
}

export const reactRuntimeSource = (entry: string = REACT_ENTRY) =>
  `${ROUTER_RUNTIME}(${reactRuntime.toString()})(${JSON.stringify(entry)});\n`;

/** The same, without starting an app: React, the router and the JSX runtime, for other engines. */
export const reactBaseSource = () => `${ROUTER_RUNTIME}(${reactRuntime.toString()})(null);\n`;
