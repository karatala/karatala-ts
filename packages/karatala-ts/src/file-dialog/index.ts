import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { runProcess, ProcessError } from "../process/index.ts";

export interface FileDialogFilter { name: string; extensions: readonly string[] }

/** One request for the system file chooser. A "file" request may ask for several files. */
export interface FileDialogRequest { kind: "folder" | "file"; title: string; initialPath?: string; filters?: readonly FileDialogFilter[]; multiple?: boolean }

const messageLimit = 128 * 1024;
const failureMessage = "Could not open the system file chooser. Close other file choosers and try again.";

export function validateFileDialogRequest(value: unknown): FileDialogRequest {
  if (!value || typeof value !== "object" || !("kind" in value) || value.kind !== "folder" && value.kind !== "file") throw new Error("The requested chooser is invalid. Choose a folder or a file, then try again.");
  const request = value as Record<string, unknown>;
  if (typeof request.title !== "string" || request.title.length > 1024 || request.title.includes("\0")) throw new Error("The chooser title is invalid. Use at most 1024 text characters without invisible zero characters, then try again.");
  if (request.initialPath !== undefined && (typeof request.initialPath !== "string" || request.initialPath.length > 32767 || request.initialPath.includes("\0"))) throw new Error("The initial path is invalid. Enter a file or folder path, such as C:\\Files, and try again.");
  const filters = request.filters ?? [];
  if (!Array.isArray(filters) || filters.length > 64 || filters.some(filter => !filter || typeof filter.name !== "string" || filter.name.length > 256 || !Array.isArray(filter.extensions) || filter.extensions.length > 256 || filter.extensions.some((extension: unknown) => typeof extension !== "string" || !/^(\*|[\w.+-]{1,32})$/.test(extension)))) throw new Error("A file type filter is invalid. Use extensions without dots or wildcards, for example mp3 or sf2, then try again.");
  if (request.multiple !== undefined && typeof request.multiple !== "boolean") throw new Error("The chooser request is invalid. Open the chooser from the application again.");
  return { kind: value.kind, title: request.title, initialPath: request.initialPath as string | undefined, filters: filters as FileDialogFilter[], multiple: value.kind === "file" && request.multiple === true };
}

/** Checks the paths that a chooser returned: a list of absolute paths without zero characters. */
export function checkedDialogPaths(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 4096 || value.some(path => typeof path !== "string" || !path || path.length > 32767 || path.includes("\0") || !isAbsolute(path))) throw new Error(failureMessage);
  return value as string[];
}

async function readText(stream: AsyncIterable<Uint8Array>, limit: number): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.byteLength;
    if (size > limit) throw new Error(failureMessage);
    chunks.push(chunk);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks, size));
}

/** Reads one JSON message of a chooser helper, for example the request on standard input. */
export async function readFileDialogJson(stream: AsyncIterable<Uint8Array>): Promise<unknown> {
  const text = await readText(stream, messageLimit);
  try { return JSON.parse(text); }
  catch { throw new Error("The file chooser request or response is invalid. Close the chooser and try again."); }
}

let activeDialogs = 0;

/**
 * Windows: runs the chooser in a helper process, because the modal dialog blocks its thread. `helperCommand` starts the application in helper mode,
 * and that entry calls `runFileDialogHelper` from `@karatala/karatala-ts/file-dialog/windows`. The console window stays hidden. `signal` closes the chooser, and the call then fails.
 */
export async function chooseWithHelper(helperCommand: readonly string[], input: FileDialogRequest, env: NodeJS.ProcessEnv = process.env, signal?: AbortSignal): Promise<string[]> {
  const request = validateFileDialogRequest(input);
  if (signal?.aborted) throw new Error(failureMessage);
  if (activeDialogs >= 2) throw new Error("Two file choosers are already open. Close one and try again.");
  const [command, ...args] = helperCommand;
  if (!command) throw new Error(failureMessage);
  const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"], env, windowsHide: true });
  activeDialogs++;
  const stop = (): void => { if (child.exitCode === null) child.kill(); };
  process.once("exit", stop);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    let response: unknown;
    let status: number | null;
    try {
      child.stdin.end(JSON.stringify(request));
      [response, , status] = await Promise.all([readFileDialogJson(child.stdout), readText(child.stderr, 16384), new Promise<number | null>((resolve, reject) => { child.once("error", reject); child.once("close", resolve); })]);
    } catch { throw new Error(failureMessage); }
    if (!response || typeof response !== "object") throw new Error(failureMessage);
    if ("error" in response && typeof response.error === "string") throw new Error(response.error);
    if (status !== 0 || !("paths" in response)) throw new Error(failureMessage);
    return checkedDialogPaths(response.paths);
  } finally {
    process.removeListener("exit", stop);
    signal?.removeEventListener("abort", stop);
    stop();
    activeDialogs--;
  }
}

function appleScriptText(value: string): string { return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`; }
const lines = (output: string): string[] => output.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

async function picker(command: string, args: string[], signal?: AbortSignal): Promise<string[]> {
  // The chooser waits for the person, so it has no short time limit.
  const result = await runProcess(command, args, { timeoutMs: 24 * 60 * 60 * 1000, signal });
  if (result.exitCode === 0) return lines(result.stdout);
  if ((command === "zenity" || command === "kdialog") && (result.exitCode === 1 || result.exitCode === 130) || command === "osascript" && result.stderr.includes("(-128)")) return [];
  throw new Error(`${failureMessage} ${result.stderr.trim().slice(0, 500)}`.trim());
}

/** macOS and Linux: osascript, then zenity or kdialog. Returns an empty list when the person cancels. `signal` closes the chooser, and the call then fails. */
export async function chooseWithSystemTool(input: FileDialogRequest, platform: string = process.platform, signal?: AbortSignal): Promise<string[]> {
  const request = validateFileDialogRequest(input);
  const filters = request.filters ?? [];
  const folder = request.kind === "folder";
  if (platform === "darwin") {
    const prompt = appleScriptText(request.title);
    if (folder) return picker("osascript", ["-e", `POSIX path of (choose folder with prompt ${prompt})`], signal);
    const types = filters.flatMap(filter => filter.extensions).filter(extension => extension !== "*");
    const script = `set chosen to choose file with prompt ${prompt}${types.length ? ` of type {${types.map(appleScriptText).join(", ")}}` : ""}${request.multiple ? " with multiple selections allowed" : ""}\nset output to ""\nif class of chosen is list then\nrepeat with item_ref in chosen\nset output to output & POSIX path of item_ref & linefeed\nend repeat\nelse\nset output to POSIX path of chosen\nend if\nreturn output`;
    return picker("osascript", ["-e", script], signal);
  }
  const patterns = filters.map(filter => filter.extensions.map(extension => extension === "*" ? "*" : `*.${extension}`).join(" ")).join(" ");
  try { return await picker("zenity", ["--file-selection", ...(folder ? ["--directory"] : patterns ? [`--file-filter=${patterns}`] : []), ...(request.multiple ? ["--multiple", "--separator=\n"] : []), `--title=${request.title}`], signal); }
  catch (error) {
    if (!(error instanceof ProcessError) || error.code !== "spawn-failed") throw error;
    return picker("kdialog", folder ? ["--getexistingdirectory", request.initialPath || ".", "--title", request.title] : ["--getopenfilename", request.initialPath || ".", patterns, ...(request.multiple ? ["--multiple", "--separate-output"] : []), "--title", request.title], signal);
  }
}
