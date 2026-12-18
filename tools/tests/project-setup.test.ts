import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const fixtures = resolve(import.meta.dir, `../../tmp/project-setup-${process.pid}-${Date.now()}`);
const script = resolve(import.meta.dir, "../project-setup.ts");
// Local folders stand in for GitHub. Git blocks the file protocol for submodules unless it is allowed for these processes.
const env = { ...process.env, GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "protocol.file.allow", GIT_CONFIG_VALUE_0: "always" };
let sequence = 0;

function git(folder: string, ...args: string[]): string {
  const result = spawnSync("git", ["-c", "user.name=Setup Test", "-c", "user.email=setup@example.invalid", "-C", folder, ...args], { encoding: "utf8", env });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  return result.stdout.trim();
}
function commit(folder: string, text: string): string {
  writeFileSync(join(folder, "sample.txt"), text);
  git(folder, "add", "sample.txt");
  git(folder, "commit", "-m", text);
  return git(folder, "rev-parse", "HEAD");
}
/** A published library and application, and a second clone of the application whose submodule is not downloaded yet. */
function fixture() {
  const group = join(fixtures, `case ${sequence++}`);
  mkdirSync(group, { recursive: true });
  const library = join(group, "library");
  const application = join(group, "application");
  const clone = join(group, "clone");
  git(group, "init", "-b", "dev", library);
  const first = commit(library, "first");
  git(group, "init", "-b", "dev", application);
  commit(application, "application");
  git(application, "submodule", "add", "-b", "dev", library, "vendor/shared");
  git(application, "commit", "-m", "pin");
  git(group, "clone", application, clone);
  return { library, application, clone, first, child: join(clone, "vendor", "shared") };
}
function setup(folder: string) {
  const result = spawnSync(process.execPath, [script, "--submodules-only"], { cwd: folder, encoding: "utf8", env });
  return { code: result.status, output: `${result.stdout}\n${result.stderr}` };
}
/** Publishes a newer library commit and records it in the application, then brings that application commit into the clone. */
function advancePin(data: ReturnType<typeof fixture>): string {
  const next = commit(data.library, "second");
  git(join(data.application, "vendor", "shared"), "pull", "--ff-only", "origin", "dev");
  git(data.application, "commit", "-am", "new pin");
  git(data.clone, "pull", "--ff-only", "--no-recurse-submodules");
  return next;
}

afterAll(() => rmSync(fixtures, { recursive: true, force: true }));

test("a new clone gets its submodule at the recorded commit", () => {
  const data = fixture();
  expect(existsSync(join(data.child, "sample.txt"))).toBe(false);
  const result = setup(data.clone);
  expect(result.code).toBe(0);
  expect(git(data.child, "rev-parse", "HEAD")).toBe(data.first);
  expect(result.output).toContain("ready to run and build");
});

test("a clean submodule moves forward to a newer recorded commit and keeps its branch", () => {
  const data = fixture();
  setup(data.clone);
  git(data.child, "checkout", "dev");
  const next = advancePin(data);
  expect(setup(data.clone).code).toBe(0);
  expect(git(data.child, "rev-parse", "HEAD")).toBe(next);
  expect(git(data.child, "branch", "--show-current")).toBe("dev");
});

test("a submodule with local commits or changed files is kept and reported", () => {
  const data = fixture();
  setup(data.clone);
  git(data.child, "checkout", "dev");
  const local = commit(data.child, "local work");
  const ahead = setup(data.clone);
  expect(ahead.code).toBe(0);
  expect(ahead.output).toContain("kept as it is");
  expect(git(data.child, "rev-parse", "HEAD")).toBe(local);

  const other = fixture();
  setup(other.clone);
  advancePin(other);
  writeFileSync(join(other.child, "sample.txt"), "edited");
  const dirty = setup(other.clone);
  expect(dirty.output).toContain("not committed");
  expect(readFileSync(join(other.child, "sample.txt"), "utf8")).toBe("edited");
  expect(git(other.child, "rev-parse", "HEAD")).toBe(other.first);
});
