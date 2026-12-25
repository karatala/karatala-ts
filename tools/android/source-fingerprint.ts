import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function git(folder: string, args: string[]): string[] | null {
  const result = Bun.spawnSync(["git", ...args], { cwd: folder, stdout: "pipe", stderr: "ignore" });
  return result.exitCode === 0 ? result.stdout.toString().split("\0").filter(Boolean) : null;
}

/**
 * Identifies the current sources: the commit, the changed files and the new files of the project and of all its initialized submodules, the latest tag and local .env files.
 * Files that Git ignores, such as node_modules, are not included. Returns null when Git cannot read the project, so the caller must build.
 */
export function sourceFingerprint(root: string): string | null {
  const hash = new Bun.CryptoHasher("sha256");

  function addFile(folder: string, name: string) {
    const path = join(folder, name);
    hash.update(`\0file ${path}\0`);
    if (!existsSync(path)) hash.update("deleted");
    else if (statSync(path).isFile()) hash.update(readFileSync(path));
  }

  function addRepository(folder: string): boolean {
    const commit = git(folder, ["rev-parse", "HEAD"]);
    const changed = git(folder, ["diff", "HEAD", "--name-only", "--relative", "-z"]);
    const added = git(folder, ["ls-files", "--others", "--exclude-standard", "-z"]);
    const tracked = git(folder, ["ls-files", "--stage", "-z"]);
    if (!commit || !changed || !added || !tracked) return false;
    hash.update(`\0repository ${folder}\0${commit[0]}`);
    for (const name of [...changed, ...added]) addFile(folder, name);
    const submodules = tracked.filter(entry => entry.startsWith("160000 ")).map(entry => join(folder, entry.slice(entry.indexOf("\t") + 1)));
    return submodules.filter(submodule => existsSync(join(submodule, ".git"))).every(addRepository);
  }

  if (!addRepository(root)) return null;
  // Applications show the latest tag as their version. A project without tags gives no value.
  hash.update(`\0tag ${git(root, ["describe", "--tags", "--abbrev=0"])?.[0] ?? ""}`);
  for (const name of [".env", ".env.local", ".env.production", ".env.production.local"]) addFile(root, name);
  return hash.digest("hex");
}
