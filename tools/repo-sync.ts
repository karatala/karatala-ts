import { access, mkdir, open, readFile, realpath, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";

export type Mode = "check" | "start" | "handoff" | "update-deps";
export type Project = { name: string; path: string };
type Link = { path: string; pin: string; branch?: string; owned: boolean; initialized: boolean };
export type Repository = Project & { root: boolean; links: Link[]; origin: string; expectedBranch?: string };
type State = { branch: string; upstream: string; remoteBranch: string; head: string; ahead: number; behind: number; dirty: number; detachedLocal: boolean; otherOutgoing: string[] };
type Options = { fetch?: boolean; preview?: boolean; log?: (message: string) => void };

export async function git(path: string, args: string[]): Promise<{ code: number; text: string; error: string }> {
  const child = Bun.spawn(["git", "-c", "submodule.recurse=false", "-C", path, ...args], { env: process.env, stdin: "inherit", stdout: "pipe", stderr: "pipe" });
  const [code, text, error] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
  return { code, text: text.trim(), error: error.trim() };
}

async function readGit(path: string, args: string[]): Promise<string> {
  const result = await git(path, args);
  if (result.code) throw new Error(`Cannot read Git state in "${path}". Check repository access with git status.\n${result.error}`);
  return result.text;
}

async function exists(path: string): Promise<boolean> { try { await access(path); return true; } catch { return false; } }
function pathKey(path: string): string { return process.platform === "win32" ? path.toLowerCase() : path; }
export function karatalaRepository(url: string): string | undefined { return /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)karatala\/([^/\s]+?)(?:\.git)?\/?$/i.exec(url)?.[1]?.toLowerCase(); }

export async function discover(projects: Project[]): Promise<Repository[]> {
  const repositories: Repository[] = [];
  const visited = new Set<string>();
  async function visit(project: Project, root: boolean, expectedBranch?: string): Promise<void> {
    if (!await exists(project.path)) throw new Error(`Project folder "${project.path}" is missing. Correct its absolute path in repositories.json, then retry. Example: /Users/you/projects/Komprohit.`);
    const path = await realpath(project.path);
    if (visited.has(pathKey(path))) return;
    visited.add(pathKey(path));
    const origin = (await git(path, ["config", "--get", "remote.origin.url"])).text;
    const repository: Repository = { name: project.name, path, root, links: [], origin, expectedBranch };
    if (root || karatalaRepository(origin)) repositories.push(repository);
    if (!await exists(join(path, ".gitmodules"))) return;
    const entries = await git(path, ["config", "--null", "--file", ".gitmodules", "--get-regexp", "^submodule\\..*\\.path$"]);
    if (entries.code > 1) throw new Error(`Cannot read submodules in "${path}". Fix .gitmodules and try again.`);
    for (const entry of entries.text.split("\0").filter(Boolean)) {
      const split = entry.indexOf("\n");
      const key = entry.slice(0, split - 5);
      const childPath = resolve(path, entry.slice(split + 1));
      const childRelative = relative(path, childPath);
      if (!childRelative || childRelative === ".." || childRelative.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(childRelative)) throw new Error(`Submodule path "${childPath}" is outside "${path}". Use a directory inside the repository.`);
      const url = (await git(path, ["config", "--file", ".gitmodules", "--get", `${key}.url`])).text;
      const branch = (await git(path, ["config", "--file", ".gitmodules", "--get", `${key}.branch`])).text || undefined;
      const initialized = await exists(join(childPath, ".git"));
      const actualUrl = initialized ? (await git(childPath, ["config", "--get", "remote.origin.url"])).text : url;
      const recorded = await git(path, ["rev-parse", `HEAD:${entry.slice(split + 1).replaceAll("\\", "/")}`]);
      const pin = recorded.code ? "" : recorded.text;
      repository.links.push({ path: childPath, pin, branch, owned: !!karatalaRepository(actualUrl), initialized });
      if (initialized) await visit({ name: `${project.name}/${entry.slice(split + 1)}`, path: childPath }, false, branch);
    }
  }
  for (const project of projects) await visit(project, true);
  return repositories;
}

async function published(path: string, commit: string): Promise<boolean> {
  return !!(await git(path, ["for-each-ref", "--format=%(refname)", `--contains=${commit}`, "refs/remotes/origin/"])).text;
}

async function state(repository: Repository): Promise<State> {
  const branch = (await readGit(repository.path, ["branch", "--show-current"]));
  const head = await readGit(repository.path, ["rev-parse", "HEAD"]);
  const upstream = (await git(repository.path, ["rev-parse", "--abbrev-ref", "@{upstream}"])).text;
  const remoteBranch = branch ? (await git(repository.path, ["config", "--get", `branch.${branch}.merge`])).text : "";
  const remote = branch ? (await git(repository.path, ["config", "--get", `branch.${branch}.remote`])).text : "";
  const counts = upstream ? (await readGit(repository.path, ["rev-list", "--left-right", "--count", `HEAD...${upstream}`])).split(/\s+/).map(Number) : [0, 0];
  const dirty = (await readGit(repository.path, ["status", "--porcelain=v1", "-z", "--untracked-files=normal", "--ignore-submodules=dirty"])).split("\0").filter(Boolean).length;
  const branches = await readGit(repository.path, ["for-each-ref", "--format=%(refname:short)%09%(upstream:track)", "refs/heads/"]);
  const otherOutgoing = branches.split("\n").filter(line => !line.startsWith(`${branch}\t`) && /\[ahead \d+/.test(line));
  return { branch, upstream: remote === "origin" && remoteBranch === `refs/heads/${branch}` ? upstream : "", remoteBranch, head, ahead: counts[0]!, behind: counts[1]!, dirty, detachedLocal: !branch && !await published(repository.path, head), otherOutgoing };
}

async function ancestor(path: string, first: string, second: string): Promise<boolean> { return (await git(path, ["merge-base", "--is-ancestor", first, second])).code === 0; }

async function copyConflict(repositories: Repository[], states: Map<string, State>): Promise<string | undefined> {
  for (let idx = 0; idx < repositories.length; idx++) {
    const first = repositories[idx]!;
    const firstState = states.get(first.path)!;
    const firstOrigin = karatalaRepository(first.origin) ?? first.origin;
    for (const second of repositories.slice(idx + 1)) {
      const secondState = states.get(second.path)!;
      const secondOrigin = karatalaRepository(second.origin) ?? second.origin;
      if (firstOrigin !== secondOrigin || !firstState.upstream || firstState.upstream !== secondState.upstream || firstState.head === secondState.head) continue;
      const firstHasSecond = (await git(first.path, ["cat-file", "-e", `${secondState.head}^{commit}`])).code === 0;
      const secondHasFirst = (await git(second.path, ["cat-file", "-e", `${firstState.head}^{commit}`])).code === 0;
      if (firstHasSecond && (await ancestor(first.path, firstState.head, secondState.head) || await ancestor(first.path, secondState.head, firstState.head))) continue;
      if (secondHasFirst && (await ancestor(second.path, firstState.head, secondState.head) || await ancestor(second.path, secondState.head, firstState.head))) continue;
      return `Copies of the same branch differ: "${first.path}" and "${second.path}". Compare and merge the local commits before handoff.`;
    }
  }
}

export async function synchronize(mode: Mode, projects: Project[], options: Options = {}): Promise<number> {
  const log = options.log ?? console.log;
  let repositories = await discover(projects);
  let failed = false;
  if (options.preview) log("PREVIEW: checkout files and remote branches will not change.");
  for (const repository of repositories) {
    if (options.fetch === false) continue;
    log(`Fetch: ${repository.name}`);
    const result = await git(repository.path, ["fetch", "--no-recurse-submodules", "origin"]);
    if (result.code) { log(`Cannot fetch "${repository.path}". Complete GitHub sign-in with Git: Fetch in this project, then retry.\n${result.error}`); failed = true; }
  }
  const states = new Map<string, State>();
  for (const repository of repositories) {
    const current = await state(repository);
    states.set(repository.path, current);
    log(`${repository.name} | ${current.branch || "PINNED"} | outgoing ${current.ahead} | incoming ${current.behind} | changes ${current.dirty}${!current.upstream && current.branch ? " | NO ORIGIN UPSTREAM" : ""}${current.detachedLocal ? " | UNPUBLISHED DETACHED COMMIT" : ""}`);
    for (const branch of current.otherOutgoing) log(`Other local branch, not automatically pushed: ${repository.name} ${branch}`);
    for (const link of repository.links.filter(link => link.owned && !link.initialized)) { log(`Not initialized: "${link.path}". Run git submodule update --init --recursive in "${repository.path}".`); failed = true; }
  }
  if (failed) return 1;
  if (mode === "check") return 0;
  const conflict = await copyConflict(repositories, states);
  if (conflict) { log(conflict); return 1; }
  const change = async (repository: Repository, args: string[]): Promise<boolean> => {
    if (options.preview) { log(`Would run in ${repository.name}: git ${args.join(" ")}`); return true; }
    const result = await git(repository.path, args);
    if (result.code) { log(`Stopped in "${repository.path}". Resolve the Git problem and run the command again.\n${result.error}`); return false; }
    return true;
  };
  if (mode === "start" || mode === "update-deps") {
    for (const repository of repositories.filter(repository => mode === "start" ? repository.root : !repository.root)) {
      const current = await state(repository);
      if (current.dirty || !current.branch || !current.upstream || current.ahead && current.behind || repository.expectedBranch && current.branch !== repository.expectedBranch) { log(`Kept "${repository.path}" unchanged. Commit local files, select its configured branch with an origin upstream, or resolve divergent history before updating.`); failed = true; continue; }
      if (mode === "update-deps" && !repository.expectedBranch) { log(`Set the intended submodule branch in .gitmodules before updating "${repository.path}".`); failed = true; continue; }
      if (current.behind && !await change(repository, ["merge", "--ff-only", current.upstream])) return 1;
    }
    if (mode === "start" && !options.preview) {
      repositories = await discover(projects);
      for (const parent of repositories) for (const link of parent.links.filter(link => link.owned && link.initialized)) {
        const child = repositories.find(repository => pathKey(repository.path) === pathKey(link.path));
        if (!child) continue;
        const current = await state(child);
        if (current.head === link.pin) continue;
        if (current.dirty || !current.branch || !current.upstream || child.expectedBranch && current.branch !== child.expectedBranch || !await published(child.path, link.pin) || !await ancestor(child.path, current.head, link.pin)) { log(`Kept "${child.path}" at ${current.head.slice(0, 8)}; the application pins ${link.pin.slice(0, 8)}. Review this dependency difference before continuing.`); failed = true; continue; }
        if (!await change(child, ["merge", "--ff-only", link.pin])) return 1;
      }
    }
  } else {
    for (const repository of repositories) {
      const current = states.get(repository.path)!;
      if (current.ahead && current.behind || current.detachedLocal || current.branch && !current.upstream) { log(`Cannot hand off "${repository.path}". Select a tracked branch or merge divergent history first. No commits were pushed.`); return 1; }
    }
    const sentOrigins = new Set<string>();
    for (const repository of [...repositories].sort((first, second) => second.path.split(/[\\/]/).length - first.path.split(/[\\/]/).length)) {
      const before = states.get(repository.path)!;
      const origin = karatalaRepository(repository.origin) ?? repository.origin;
      if (sentOrigins.has(origin) && !options.preview) {
        const refresh = await git(repository.path, ["fetch", "--no-recurse-submodules", "origin"]);
        if (refresh.code) { log(`Cannot refresh another copy in "${repository.path}" after publication. Retry Check before any further push.\n${refresh.error}`); return 1; }
      }
      const current = await state(repository);
      if (current.head !== before.head || current.branch !== before.branch) { log(`"${repository.path}" changed during handoff. No further repositories were pushed. Run Check again.`); return 1; }
      if (!current.ahead) continue;
      for (const link of repository.links.filter(link => link.owned && link.initialized && link.pin)) if (!await published(link.path, link.pin) && !options.preview) { log(`The pinned dependency ${link.pin.slice(0, 8)} in "${link.path}" is not published on origin. Publish a branch containing it before sending the application.`); return 1; }
      if (!await change(repository, ["push", "--recurse-submodules=check", "origin", `HEAD:${current.remoteBranch}`])) return 1;
      sentOrigins.add(origin);
    }
  }
  if (options.preview) return failed ? 1 : 0;
  for (const repository of repositories) {
    const current = await state(repository);
    if (current.dirty || mode === "handoff" && (current.ahead || current.otherOutgoing.length)) { log(`Local work remains in "${repository.path}". Commit the files or changed submodule pins; inspect other outgoing branches before leaving this computer.`); failed = true; }
  }
  log(failed ? "Incomplete. The messages above identify the work still kept locally." : mode === "handoff" ? "Handoff complete for the active branches." : "Done. Dependency updates still need application review and a pin commit.");
  return failed ? 1 : 0;
}

// Sends the commits of one library checkout to origin/dev. It merges in the Git object store, so files that another task is editing do not change.
export async function publish(path: string, log: (message: string) => void = console.log): Promise<number> {
  const branch = await readGit(path, ["branch", "--show-current"]);
  if (branch !== "dev") { log(`Cannot publish "${path}" from "${branch || "a detached commit"}". Only the dev branch is published. Example: git switch dev.`); return 1; }
  for (let attempt = 0; attempt < 5; attempt++) {
    const fetched = await git(path, ["fetch", "--no-recurse-submodules", "origin", "dev"]);
    if (fetched.code) { log(`Cannot fetch "${path}". Check the network and the GitHub sign-in, then run publish again.\n${fetched.error}`); return 1; }
    const local = await readGit(path, ["rev-parse", "HEAD"]);
    const remote = await readGit(path, ["rev-parse", "refs/remotes/origin/dev"]);
    let commit = local;
    if (await ancestor(path, local, remote)) commit = remote;
    else if (!await ancestor(path, remote, local)) {
      const merged = await git(path, ["merge-tree", "--write-tree", "--name-only", "--no-messages", local, remote]);
      if (merged.code === 1) { log(`Nothing was sent. The local commits and origin/dev change the same lines in: ${merged.text.split("\n").slice(1).join(", ")}. Agree on the result with the project that made the other change, merge origin/dev, then run publish again.`); return 1; }
      if (merged.code) throw new Error(`Cannot merge origin/dev in "${path}". Use Git 2.40 or newer.\n${merged.error}`);
      commit = await readGit(path, ["commit-tree", merged.text, "-p", local, "-p", remote, "-m", "Merge remote-tracking branch 'origin/dev' into dev"]);
    }
    if (commit !== remote) {
      const pushed = await git(path, ["push", "origin", `${commit}:refs/heads/dev`]);
      if (pushed.code) {
        if (/\[(?:remote )?rejected\].*(?:fetch first|non-fast-forward|cannot lock ref)/.test(pushed.error)) continue;
        log(`Cannot push "${path}". Correct the problem below, then run publish again.\n${pushed.error}`);
        return 1;
      }
      log(`Published ${commit.slice(0, 8)} to origin/dev.`);
    } else log("No local commits to publish.");
    if (commit !== local && (await git(path, ["merge", "--ff-only", commit])).code) log(`The files in "${path}" stay at ${local.slice(0, 8)}, because uncommitted files overlap the new commits. Commit those files, then run publish again.`);
    return 0;
  }
  log(`Nothing was sent. Other projects published to origin/dev during all 5 attempts. Run publish again.`);
  return 1;
}

export async function main(args: string[]): Promise<number> {
  if (args[0] === "publish") {
    if (args.length > 1) throw new Error(`Invalid option "${args[1]}". Publish has no options. Example: bun vendor/shared/tools/repo-sync.ts publish`);
    const path = await readGit(import.meta.dir, ["rev-parse", "--show-toplevel"]);
    const origin = (await git(path, ["config", "--get", "remote.origin.url"])).text;
    if (karatalaRepository(origin) !== "karatala-ts") throw new Error(`Publish sends only karatala-ts, but the origin of "${path}" is "${origin}". Run it from a karatala-ts checkout. Example: bun vendor/shared/tools/repo-sync.ts publish`);
    return publish(path);
  }
  const mode = args[0] as Mode;
  if (!["check", "start", "handoff", "update-deps"].includes(mode)) throw new Error("Choose check, start, handoff, update-deps or publish. Example: bun tools/repo-sync.ts check --root .");
  let config = join(homedir(), ".config", "karatala", "repositories.json");
  let root: string | undefined;
  let name: string | undefined;
  let preview = false;
  for (let idx = 1; idx < args.length; idx++) {
    const option = args[idx];
    if (option === "--preview") { preview = true; continue; }
    const value = args[++idx];
    if (!value || !["--config", "--root", "--name"].includes(option!)) throw new Error(`Invalid option "${option}". Example: check --root . --name Rachana`);
    if (option === "--config") config = resolve(value);
    else if (option === "--root") root = resolve(value);
    else name = value;
  }
  await mkdir(dirname(config), { recursive: true });
  let lock;
  try { lock = await open(`${config}.lock`, "wx"); }
  catch { throw new Error(`Another sync may be running. Wait for it to finish. If it stopped, check the process recorded in "${config}.lock" before moving that stale lock aside.`); }
  try {
    await lock.writeFile(JSON.stringify({ pid: process.pid, started: new Date().toISOString() }));
    let projects: Project[] = [];
    if (await exists(config)) {
      try { const data = JSON.parse(await readFile(config, "utf8")); if (!Array.isArray(data.projects) || data.projects.some((project: Project) => !project || typeof project.name !== "string" || typeof project.path !== "string" || !isAbsolute(project.path))) throw new Error(); projects = data.projects; }
      catch { throw new Error(`Cannot read "${config}". Use JSON such as {"projects":[{"name":"Rachana","path":"/Users/you/projects/Komprohit"}]}. Correct the file and retry.`); }
    }
    if (root) {
      const top = await realpath(await readGit(root, ["rev-parse", "--show-toplevel"]));
      const existing = projects.find(project => pathKey(project.path) === pathKey(top));
      if (existing) existing.name = name ?? existing.name;
      else projects.push({ name: name ?? basename(top), path: top });
      await writeFile(`${config}.${process.pid}.tmp`, JSON.stringify({ projects }, null, 2) + "\n");
      await rename(`${config}.${process.pid}.tmp`, config);
    }
    if (!projects.length) throw new Error("No projects are registered. Open a project workspace and run the task Git: Status, or use check --root . --name Rachana.");
    console.log(`Projects: ${config}`);
    return await synchronize(mode, projects, { preview });
  } finally { await lock.close(); await unlink(`${config}.lock`); }
}

if (import.meta.main) main(process.argv.slice(2)).then(code => process.exitCode = code).catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 2; });
