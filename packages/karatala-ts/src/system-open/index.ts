import { posix } from "node:path";
import { launchDetached } from "../process/index.ts";

export interface SystemCommand { command: string; args: string[]; windowsVerbatimArguments?: boolean }

/** The system openers also start links and shell addresses such as ms-settings:, so only full paths are accepted. */
function checkPath(path: string, platform: string): void {
  const windows = platform === "win32";
  const full = windows ? /^(?:[a-z]:[\\/]|\\\\[^\\/]+[\\/][^\\/]+)/i : /^\//;
  if (!full.test(path) || path.includes("\0")) throw new Error(`The path ${JSON.stringify(path)} is not a full path. Use a full file or folder path, for example ${windows ? "C:\\Music or \\\\server\\Music" : "/home/user/Music"}.`);
}

/** Opens a file or folder with its system association: Explorer association on Windows, open on macOS, xdg-open on Linux. Never uses cmd /c start. */
export function openPathCommand(path: string, platform: string = process.platform): SystemCommand {
  checkPath(path, platform);
  if (platform === "win32") return { command: "rundll32.exe", args: ["url.dll,FileProtocolHandler", path] };
  return { command: platform === "darwin" ? "open" : "xdg-open", args: [path] };
}

/** Shows the contents of a folder in the system file manager. */
export function openFolderCommand(path: string, platform: string = process.platform): SystemCommand {
  checkPath(path, platform);
  if (platform === "win32") return { command: "explorer.exe", args: [path] };
  return { command: platform === "darwin" ? "open" : "xdg-open", args: [path] };
}

/** Shows the parent folder with the item selected. Linux file managers have no common select option, so Linux opens the parent folder. */
export function revealPathCommand(path: string, platform: string = process.platform): SystemCommand {
  checkPath(path, platform);
  // Explorer reads /select,"C:\path" literally; a fully quoted "/select,C:\path" argument opens Documents instead.
  if (platform === "win32") return { command: "explorer.exe", args: [`/select,"${path.replace(/"/g, "")}"`], windowsVerbatimArguments: true };
  if (platform === "darwin") return { command: "open", args: ["-R", path] };
  return { command: "xdg-open", args: [posix.dirname(path)] };
}

/** Opens a web or mail link in the default application. Only http, https and mailto links are accepted. */
export function openUrlCommand(url: string, platform: string = process.platform): SystemCommand {
  let parsed: URL;
  try { parsed = new URL(url); }
  catch { throw new Error(`The link ${JSON.stringify(url)} is invalid. Use a full link, for example https://example.com.`); }
  if (!["http:", "https:", "mailto:"].includes(parsed.protocol)) throw new Error(`The link ${JSON.stringify(url)} cannot be opened. Use an http, https or mailto link, for example https://example.com.`);
  if (platform === "win32") return { command: "rundll32.exe", args: ["url.dll,FileProtocolHandler", parsed.href] };
  return { command: platform === "darwin" ? "open" : "xdg-open", args: [parsed.href] };
}

function run(command: SystemCommand): Promise<void> {
  return launchDetached(command.command, command.args, { windowsVerbatimArguments: command.windowsVerbatimArguments });
}

export function openPath(path: string): Promise<void> { return run(openPathCommand(path)); }
export function openFolder(path: string): Promise<void> { return run(openFolderCommand(path)); }
export function revealPath(path: string): Promise<void> { return run(revealPathCommand(path)); }
export function openUrl(url: string): Promise<void> { return run(openUrlCommand(url)); }
