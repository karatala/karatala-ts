import "monaco-editor/features/register.all";
import * as engine from "monaco-editor/editor";
import workerUrl from "./text-editor-worker.ts?worker&url";
globalThis.MonacoEnvironment ??= { getWorker: () => new Worker(workerUrl, { type: "module" }) };
export { engine };
