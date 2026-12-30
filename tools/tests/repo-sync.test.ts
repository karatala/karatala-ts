import { beforeAll, expect, test } from "bun:test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { discover, git, karatalaRepository, publish, synchronize, type Project } from "../repo-sync.ts";

const fixtures = resolve(import.meta.dir, `../../tmp/repo-sync-${process.pid}-${Date.now()}`);
let sequence = 0;

async function command(path: string, args: string[]): Promise<string> {
  const result = await git(path, args);
  if (result.code) throw new Error(result.error);
  return result.text;
}
async function commit(path: string, text: string): Promise<string> {
  await writeFile(join(path, "sample.txt"), text);
  await command(path, ["add", "sample.txt"]);
  await command(path, ["-c", "user.name=Sync Test", "-c", "user.email=sync@example.invalid", "commit", "-m", text]);
  return command(path, ["rev-parse", "HEAD"]);
}
async function setup(): Promise<{ project: Project; child: string; library: string; remote: string; pin: string }> {
  const group = join(fixtures, `case-${sequence++}`);
  const remotes = join(group, "remotes");
  const library = join(group, "library source");
  const project = { name: "Application", path: join(group, "application") };
  await mkdir(remotes, { recursive: true });
  await command(group, ["init", "--bare", join(remotes, "library.git")]);
  await command(group, ["init", "--bare", join(remotes, "application.git")]);
  await command(group, ["init", "-b", "dev", library]);
  const pin = await commit(library, "initial library");
  await command(library, ["remote", "add", "origin", join(remotes, "library.git")]);
  await command(library, ["push", "-u", "origin", "dev"]);
  await command(join(remotes, "library.git"), ["symbolic-ref", "HEAD", "refs/heads/dev"]);
  await command(group, ["init", "-b", "dev", project.path]);
  await commit(project.path, "initial application");
  // Rewrite only this test's synthetic GitHub URL to a local bare repository.
  const url = `https://github.com/karatala/test-library-${sequence}.git`;
  await command(group, ["config", "--file", process.env.GIT_CONFIG_GLOBAL!, `url.${join(remotes, "library.git").replaceAll("\\", "/")}.insteadOf`, url]);
  await command(project.path, ["submodule", "add", "-b", "dev", url, "vendor/shared"]);
  await command(project.path, ["add", ".gitmodules", "vendor/shared"]);
  await command(project.path, ["-c", "user.name=Sync Test", "-c", "user.email=sync@example.invalid", "commit", "-m", "pin dependency"]);
  await command(project.path, ["remote", "add", "origin", join(remotes, "application.git")]);
  await command(project.path, ["push", "-u", "origin", "dev"]);
  return { project, child: join(project.path, "vendor/shared"), library, remote: join(remotes, "library.git"), pin };
}

beforeAll(async () => {
  await mkdir(fixtures, { recursive: true });
  process.env.GIT_CONFIG_GLOBAL = join(fixtures, "gitconfig");
  process.env.GIT_CONFIG_NOSYSTEM = "1";
  process.env.GIT_ALLOW_PROTOCOL = "file";
  process.env.GIT_TERMINAL_PROMPT = "0";
  await writeFile(process.env.GIT_CONFIG_GLOBAL, "[protocol \"file\"]\n\tallow = always\n[user]\n\tname = Sync Test\n\temail = sync@example.invalid\n");
  console.log(`Local-only Git fixtures: ${fixtures}`);
});

test("only exact karatala GitHub remotes are selected", () => {
  expect(karatalaRepository("https://github.com/karatala/karatala-ts.git")).toBe("karatala-ts");
  expect(karatalaRepository("git@github.com:karatala/karatala-ts.git")).toBe("karatala-ts");
  expect(karatalaRepository("https://example.org/github.com/karatala/test.git")).toBeUndefined();
  expect(karatalaRepository("https://github.com/other/test.git")).toBeUndefined();
});

test("check preserves dirty files and the recorded dependency checkout", async () => {
  const fixture = await setup();
  await writeFile(join(fixture.project.path, "draft.txt"), "unfinished");
  const messages: string[] = [];
  expect(await synchronize("check", [fixture.project], { log: text => messages.push(text) })).toBe(0);
  expect(await readFile(join(fixture.project.path, "draft.txt"), "utf8")).toBe("unfinished");
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(fixture.pin);
  expect(messages.some(text => text.includes("changes 1"))).toBe(true);
});

test("start keeps the application pin; explicit update advances only the dependency", async () => {
  const fixture = await setup();
  const newer = await commit(fixture.library, "new library");
  await command(fixture.library, ["push", "origin", "dev"]);
  expect(await synchronize("start", [fixture.project], { log: () => {} })).toBe(0);
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(fixture.pin);
  expect(await synchronize("update-deps", [fixture.project], { log: () => {} })).toBe(1);
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(newer);
  expect(await command(fixture.project.path, ["rev-parse", "HEAD:vendor/shared"])).toBe(fixture.pin);
});

test("handoff sends an independent dependency commit and reports its uncommitted pin", async () => {
  const fixture = await setup();
  const next = await commit(fixture.child, "shared work without application commit");
  expect(await synchronize("handoff", [fixture.project], { log: () => {} })).toBe(1);
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(next);
  expect(await command(fixture.project.path, ["rev-parse", "HEAD:vendor/shared"])).toBe(fixture.pin);
});

test("handoff preview does not publish commits", async () => {
  const fixture = await setup();
  await commit(fixture.child, "preview work");
  expect(await synchronize("handoff", [fixture.project], { preview: true, log: () => {} })).toBe(0);
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(fixture.pin);
});

test("start adopts a published application pin and keeps the named dependency branch", async () => {
  const fixture = await setup();
  const consumer = join(fixtures, `consumer-${sequence}`);
  const applicationRemote = await command(fixture.project.path, ["config", "--get", "remote.origin.url"]);
  await command(fixtures, ["clone", "-b", "dev", "--recurse-submodules", applicationRemote, consumer]);
  const consumerChild = join(consumer, "vendor/shared");
  await command(consumerChild, ["switch", "dev"]);
  const next = await commit(fixture.child, "published dependency");
  await command(fixture.child, ["push", "origin", "dev"]);
  await command(fixture.project.path, ["add", "vendor/shared"]);
  await commit(fixture.project.path, "adopt dependency");
  await command(fixture.project.path, ["push", "origin", "dev"]);
  expect(await synchronize("start", [{ name: "Consumer", path: consumer }], { log: () => {} })).toBe(0);
  expect(await command(consumerChild, ["rev-parse", "HEAD"])).toBe(next);
  expect(await command(consumerChild, ["branch", "--show-current"])).toBe("dev");
});

test("handoff publishes a dependency before an application pin that needs it", async () => {
  const fixture = await setup();
  const next = await commit(fixture.child, "new required dependency");
  await command(fixture.project.path, ["add", "vendor/shared"]);
  await commit(fixture.project.path, "adopt unpublished dependency");
  expect(await synchronize("handoff", [fixture.project], { log: () => {} })).toBe(0);
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(next);
  const remote = await command(fixture.project.path, ["config", "--get", "remote.origin.url"]);
  expect(await command(remote, ["rev-parse", "refs/heads/dev:vendor/shared"])).toBe(next);
});

test("a branch tracking another branch name is not published", async () => {
  const fixture = await setup();
  await command(fixture.child, ["switch", "-c", "feature"]);
  await command(fixture.child, ["branch", "--set-upstream-to=origin/dev", "feature"]);
  await commit(fixture.child, "feature must not replace dev");
  expect(await synchronize("handoff", [fixture.project], { log: () => {} })).toBe(1);
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(fixture.pin);
});

test("divergent copies stop the whole handoff before a push", async () => {
  const fixture = await setup();
  const second = join(fixtures, `second-${sequence}`);
  const url = await command(fixture.child, ["config", "--get", "remote.origin.url"]);
  await command(fixtures, ["clone", url, second]);
  await commit(fixture.child, "first local work");
  await commit(second, "second local work");
  const projects = [fixture.project, { name: "Second library", path: second }];
  expect((await discover(projects)).length).toBe(3);
  expect(await synchronize("handoff", projects, { log: () => {} })).toBe(1);
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(fixture.pin);
});

test("ancestor copies publish without trying to rewind the remote", async () => {
  const fixture = await setup();
  const second = join(fixtures, `ancestor-${sequence}`);
  const url = await command(fixture.child, ["config", "--get", "remote.origin.url"]);
  const older = await commit(fixture.child, "older local work");
  await command(fixtures, ["clone", url, second]);
  await command(second, ["fetch", fixture.child, "dev"]);
  await command(second, ["merge", "--ff-only", "FETCH_HEAD"]);
  const newer = await commit(second, "newer local work");
  expect(older).not.toBe(newer);
  await synchronize("handoff", [fixture.project, { name: "Newer copy", path: second }], { log: () => {} });
  expect(await command(fixture.remote, ["rev-parse", "refs/heads/dev"])).toBe(newer);
});

test("publish merges a newer origin and keeps uncommitted files of another task", async () => {
  const fixture = await setup();
  await writeFile(join(fixture.library, "other.txt"), "other project");
  await command(fixture.library, ["add", "other.txt"]);
  const other = await commit(fixture.library, "initial library");
  await command(fixture.library, ["push", "origin", "dev"]);
  await writeFile(join(fixture.child, "own.txt"), "own work");
  await command(fixture.child, ["add", "own.txt"]);
  await command(fixture.child, ["commit", "-m", "own work"]);
  const own = await command(fixture.child, ["rev-parse", "HEAD"]);
  await writeFile(join(fixture.child, "other.txt"), "unfinished");
  expect(await publish(fixture.child, () => {})).toBe(0);
  expect(await command(fixture.remote, ["rev-parse", "dev^1", "dev^2"])).toBe(`${own}\n${other}`);
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(own);
  expect(await readFile(join(fixture.child, "other.txt"), "utf8")).toBe("unfinished");
});

test("publish moves a checkout without overlapping files to the published commit", async () => {
  const fixture = await setup();
  await commit(fixture.child, "own work");
  await writeFile(join(fixture.library, "other.txt"), "other project");
  await command(fixture.library, ["add", "other.txt"]);
  await command(fixture.library, ["commit", "-m", "other work"]);
  await command(fixture.library, ["push", "origin", "dev"]);
  await writeFile(join(fixture.child, "draft.txt"), "unfinished");
  expect(await publish(fixture.child, () => {})).toBe(0);
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(await command(fixture.remote, ["rev-parse", "dev"]));
  expect(await readFile(join(fixture.child, "draft.txt"), "utf8")).toBe("unfinished");
});

test("publish sends nothing when both sides change the same lines", async () => {
  const fixture = await setup();
  const other = await commit(fixture.library, "other text");
  await command(fixture.library, ["push", "origin", "dev"]);
  const own = await commit(fixture.child, "own text");
  const messages: string[] = [];
  expect(await publish(fixture.child, text => messages.push(text))).toBe(1);
  expect(messages.join()).toContain("sample.txt");
  expect(await command(fixture.remote, ["rev-parse", "dev"])).toBe(other);
  expect(await command(fixture.child, ["rev-parse", "HEAD"])).toBe(own);
});

test("publish refuses a branch other than dev", async () => {
  const fixture = await setup();
  await command(fixture.child, ["switch", "-c", "feature"]);
  await commit(fixture.child, "experiment");
  expect(await publish(fixture.child, () => {})).toBe(1);
  expect(await command(fixture.remote, ["rev-parse", "dev"])).toBe(fixture.pin);
});
