/**
 * A repository's architecture, read from its own files: which file requires or imports which,
 * and the layer each sits in (entry, routes, services, data, tests). Drawn as a diagram in a repo
 * round's brief, and walked to show the path one request takes through the code.
 */

export type Layer = "entry" | "routes" | "middleware" | "services" | "data" | "tests" | "other";

export type RepoNode = { path: string; layer: Layer; imports: string[] };

export type RepoGraph = { nodes: RepoNode[]; edges: { from: string; to: string }[] };

export const LAYER_ORDER: Layer[] = ["entry", "routes", "middleware", "services", "data", "other"];

export const LAYER_LABEL: Record<Layer, string> = {
  entry: "Entry",
  routes: "Routes",
  middleware: "Middleware",
  services: "Services",
  data: "Data",
  tests: "Tests",
  other: "Other",
};

const CODE = /\.(m?js|cjs|jsx|ts|tsx|py)$/;

export function layerOf(path: string): Layer {
  const lower = path.toLowerCase();
  if (/(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[a-z]+$/.test(lower)) return "tests";
  if (/(^|\/)(routes?|controllers?|handlers?|api|views?)\//.test(lower)) return "routes";
  if (/(^|\/)(middlewares?|auth)\//.test(lower)) return "middleware";
  if (/(^|\/)(services?|lib|utils?|helpers?|domain|logic)\//.test(lower)) return "services";
  if (/(^|\/)(data|db|models?|store|repositories|schema)\b/.test(lower)) return "data";
  if (/^(server|app|index|main)\.[a-z]+$/.test(lower)) return "entry";
  return "other";
}

/** Joins a relative import onto the importing file's folder. */
function resolve(from: string, spec: string): string {
  const parts = from.split("/").slice(0, -1);
  for (const piece of spec.split("/")) {
    if (piece === "" || piece === ".") continue;
    if (piece === "..") parts.pop();
    else parts.push(piece);
  }
  return parts.join("/");
}

/** The repository files a file brings in, by relative require, import or Python import. */
export function importsOf(path: string, source: string, files: readonly string[]): string[] {
  const specs: string[] = [];
  const js = /(?:require\(\s*|from\s+|import\s+)["'](\.{1,2}\/[^"']+)["']/g;
  for (const match of source.matchAll(js)) if (match[1]) specs.push(resolve(path, match[1]));
  if (path.endsWith(".py")) {
    const py = /^\s*(?:from\s+([\w.]+)\s+import|import\s+([\w.]+))/gm;
    for (const match of source.matchAll(py)) {
      const name = (match[1] ?? match[2] ?? "").replace(/\./g, "/");
      if (name) specs.push(name);
    }
  }
  const found = new Set<string>();
  for (const spec of specs) {
    const hit = [spec, `${spec}.js`, `${spec}.ts`, `${spec}.py`, `${spec}/index.js`].find((name) =>
      files.includes(name),
    );
    if (hit && hit !== path) found.add(hit);
  }
  return [...found];
}

/** The code files of a repository and what each imports. Tests are kept but drawn apart. */
export function repoGraph(files: Readonly<Record<string, string | undefined>>): RepoGraph {
  const paths = Object.keys(files)
    .filter((path) => CODE.test(path))
    .sort();
  const nodes = paths.map((path) => ({
    path,
    layer: layerOf(path),
    imports: importsOf(path, files[path] ?? "", paths),
  }));
  const edges = nodes.flatMap((node) => node.imports.map((to) => ({ from: node.path, to })));
  return { nodes, edges };
}

/**
 * The files one request passes through: the route file that mentions its path, then what that
 * file imports, deepest last. Starts from the entry file when there is one.
 */
export function requestPath(
  graph: RepoGraph,
  files: Readonly<Record<string, string | undefined>>,
  route: string,
): string[] {
  const base = route.split("?")[0]?.replace(/:id\b/g, "") ?? route;
  const segment = base.split("/").filter(Boolean)[0] ?? "";
  const byPath = new Map(graph.nodes.map((node) => [node.path, node]));
  const handler =
    graph.nodes.find(
      (node) => node.layer === "routes" && segment && node.path.toLowerCase().includes(segment),
    ) ??
    graph.nodes.find(
      (node) => node.layer === "routes" && (files[node.path] ?? "").includes(segment),
    );
  if (!handler) return [];
  const entry = graph.nodes.find(
    (node) => node.layer === "entry" && node.imports.includes(handler.path),
  );
  const chain = entry ? [entry.path, handler.path] : [handler.path];
  let current = handler;
  const seen = new Set(chain);
  // Follow one import per step, preferring services, then data.
  for (let depth = 0; depth < 4; depth++) {
    const next = current.imports
      .map((path) => byPath.get(path))
      .filter((node): node is RepoNode => Boolean(node) && !seen.has(node?.path ?? ""))
      .sort((a, b) => LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer))[0];
    if (!next) break;
    chain.push(next.path);
    seen.add(next.path);
    current = next;
  }
  return chain;
}
