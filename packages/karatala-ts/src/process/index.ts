import { spawn, type ChildProcess } from "node:child_process";

export type ProcessErrorCode = "spawn-failed" | "timeout" | "output-limit" | "aborted";

export class ProcessError extends Error {
  public constructor(public readonly code: ProcessErrorCode, message: string, options?: { cause?: unknown }) { super(message, options); }
}

export interface RunProcessOptions {
  cwd?: string;
  /** Full environment. The default is the current process environment. */
  env?: NodeJS.ProcessEnv;
  /** Text or bytes written to standard input, which is then closed. */
  input?: string | Uint8Array;
  /** Time limit in milliseconds. Default 60000. The process tree is stopped when it ends. */
  timeoutMs?: number;
  /** Limit for standard output and, separately, standard error. Default 1 MiB. */
  maxOutputBytes?: number;
  signal?: AbortSignal;
}

export interface ProcessResult { exitCode: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string }

export interface LaunchOptions { cwd?: string; env?: NodeJS.ProcessEnv; windowsVerbatimArguments?: boolean }

const quoted = (value: string): string => JSON.stringify(value);

/** Stops a process and all its children. Windows uses taskkill /T; other systems stop the process group that runProcess creates. */
export async function killProcessTree(pid: number, platform: string = process.platform): Promise<void> {
  if (!Number.isSafeInteger(pid) || pid <= 0) return;
  if (platform === "win32") {
    await new Promise<void>(resolve => {
      const killer = spawn("taskkill.exe", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
      killer.once("error", () => resolve());
      killer.once("exit", () => resolve());
    });
    return;
  }
  try { process.kill(-pid, "SIGKILL"); }
  catch { try { process.kill(pid, "SIGKILL"); } catch { /* The process already stopped. */ } }
}

/**
 * Runs a helper program and collects its output. The console window is always hidden. Only an explicit "Open terminal" command in an application may show a console, with its own code.
 * Rejects with ProcessError when the program cannot start, runs too long, writes too much or is cancelled. A non-zero exit code is a normal result.
 */
export function runProcess(command: string, args: readonly string[], options: RunProcessOptions = {}): Promise<ProcessResult> {
  const timeoutMs = options.timeoutMs ?? 60_000;
  const limit = options.maxOutputBytes ?? 1024 * 1024;
  return new Promise<ProcessResult>((resolve, reject) => {
    if (options.signal?.aborted) { reject(new ProcessError("aborted", `The program ${quoted(command)} was cancelled before it started.`)); return; }
    let child: ChildProcess;
    try { child = spawn(command, [...args], { cwd: options.cwd, env: options.env ?? process.env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true, detached: process.platform !== "win32" }); }
    catch (error) { reject(new ProcessError("spawn-failed", `Could not start ${quoted(command)}. Check that the program is installed and the path is correct.`, { cause: error })); return; }
    const output: Buffer[] = [];
    const errors: Buffer[] = [];
    let outputSize = 0;
    let errorSize = 0;
    let failure: ProcessError | null = null;
    const stop = (reason: ProcessError): void => { if (failure) return; failure = reason; if (child.pid) void killProcessTree(child.pid); else child.kill("SIGKILL"); };
    const timer = setTimeout(() => stop(new ProcessError("timeout", `The program ${quoted(command)} did not finish in ${Math.round(timeoutMs / 1000)} seconds and was stopped. Try again with a smaller task.`)), timeoutMs);
    const abort = (): void => stop(new ProcessError("aborted", `The program ${quoted(command)} was cancelled.`));
    options.signal?.addEventListener("abort", abort, { once: true });
    const collect = (target: Buffer[], add: (size: number) => number) => (chunk: Buffer): void => {
      if (failure) return;
      if (add(chunk.byteLength) > limit) { stop(new ProcessError("output-limit", `The program ${quoted(command)} wrote more than ${limit} bytes and was stopped. Ask for a smaller result.`)); return; }
      target.push(chunk);
    };
    child.stdout?.on("data", collect(output, size => outputSize += size));
    child.stderr?.on("data", collect(errors, size => errorSize += size));
    const finish = (): void => { clearTimeout(timer); options.signal?.removeEventListener("abort", abort); };
    child.once("error", error => { finish(); reject(failure ?? new ProcessError("spawn-failed", `Could not start ${quoted(command)}. Check that the program is installed and the path is correct.`, { cause: error })); });
    child.once("close", (exitCode, signal) => {
      finish();
      if (failure) { reject(failure); return; }
      resolve({ exitCode, signal, stdout: Buffer.concat(output).toString("utf8"), stderr: Buffer.concat(errors).toString("utf8") });
    });
    child.stdin?.on("error", () => undefined);
    if (options.input !== undefined) child.stdin?.end(options.input);
    else child.stdin?.end();
  });
}

/** Starts a program that keeps running after this call, such as Explorer or a file viewer. Resolves when the program has started. The console window is hidden. */
export function launchDetached(command: string, args: readonly string[], options: LaunchOptions = {}): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let child: ChildProcess;
    const failed = (error: unknown) => new ProcessError("spawn-failed", `Could not start ${quoted(command)}. Check that the program is installed and the path is correct.`, { cause: error });
    try { child = spawn(command, [...args], { cwd: options.cwd, env: options.env ?? process.env, stdio: "ignore", detached: true, windowsHide: true, windowsVerbatimArguments: options.windowsVerbatimArguments }); }
    catch (error) { reject(failed(error)); return; }
    child.once("error", error => reject(failed(error)));
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}
