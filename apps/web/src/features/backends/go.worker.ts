/// <reference lib="webworker" />
import "./vendor/wasm_exec.js";

/** Go in a worker: an interpreter for it, compiled to WebAssembly by `tools/go-in-browser`. */
type GoRuntime = {
  importObject: WebAssembly.Imports;
  run(instance: WebAssembly.Instance): unknown;
};
const scope = self as unknown as DedicatedWorkerGlobalScope & {
  Go: new () => GoRuntime;
  witnessGo: (input: string, answer: (output: string) => void) => void;
  witnessGoReady: () => void;
};

async function start(bytes: ArrayBuffer) {
  const go = new scope.Go();
  const ready = new Promise<void>((resolve) => {
    scope.witnessGoReady = resolve;
  });
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject);
  void go.run(instance);
  await ready;
  // A student's program has no business on the network.
  Object.assign(scope, { fetch: undefined, XMLHttpRequest: undefined, WebSocket: undefined });
}

scope.addEventListener(
  "message",
  (event: MessageEvent<{ bytes?: ArrayBuffer; id?: number; input?: string }>) => {
    const { bytes, id, input } = event.data;
    if (bytes)
      start(bytes).then(
        () => scope.postMessage({ ready: true }),
        (error: unknown) => scope.postMessage({ failed: String(error) }),
      );
    else if (typeof input === "string")
      scope.witnessGo(input, (output) => scope.postMessage({ id, output }));
  },
);
