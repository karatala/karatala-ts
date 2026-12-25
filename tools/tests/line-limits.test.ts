import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const fixtures = resolve(import.meta.dir, `../../tmp/line-limits-${process.pid}-${Date.now()}`);
const script = resolve(import.meta.dir, "../line-limits.ts");
let sequence = 0;

/** A folder with source files of the given line counts and a line-limits.json with the given recorded numbers. */
function fixture(files: Record<string, number>, limits: Record<string, number>): string {
  const folder = join(fixtures, `case ${sequence++}`);
  mkdirSync(join(folder, "src"), { recursive: true });
  for (const [file, lines] of Object.entries(files)) writeFileSync(join(folder, file), "line\n".repeat(lines));
  writeFileSync(join(folder, "line-limits.json"), JSON.stringify(limits));
  return folder;
}
function check(cwd: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });
  return { code: result.status, output: `${result.stdout}${result.stderr}`.trim() };
}

afterAll(() => rmSync(fixtures, { recursive: true, force: true }));

test("files at their recorded size give one summary line", () => {
  const folder = fixture({ "src/first.ts": 100, "src/second.ts": 95 }, { "src/first.ts": 100, "src/second.ts": 100 });
  const result = check(folder);
  expect(result.code).toBe(0);
  expect(result.output).toBe("Line limits: 2 files checked, none grew.");
});

test("a larger file gives a warning, and exit code 1 only with --strict", () => {
  const folder = fixture({ "src/first.ts": 130, "src/second.ts": 10 }, { "src/first.ts": 100, "src/second.ts": 10 });
  const result = check(folder);
  expect(result.code).toBe(0);
  expect(result.output).toContain('Warning: "src/first.ts" has 130 lines, 30 more than the recorded 100.');
  expect(result.output).toContain("2 files checked, 1 grew.");
  expect(check(folder, "--strict").code).toBe(1);
});

test("a file that is 10 percent smaller gives a note, a file that does not exist gives a message, and both pass --strict", () => {
  const folder = fixture({ "src/first.ts": 90 }, { "src/first.ts": 100, "src/moved.ts": 50 });
  const result = check(folder, "--strict");
  expect(result.code).toBe(0);
  expect(result.output).toContain('Note: "src/first.ts" has 90 lines, 10 fewer than the recorded 100.');
  expect(result.output).toContain('Not found: "src/moved.ts".');
  expect(result.output).toContain("2 files checked, none grew, 1 can have a lower number, 1 not found.");
});

test("--update writes the current counts, keeps the order and keeps the number of a file that does not exist", () => {
  const folder = fixture({ "src/zeta.ts": 7, "src/alpha.ts": 3 }, { "src/zeta.ts": 1, "src/moved.ts": 50, "src/alpha.ts": 9 });
  expect(check(folder, "--update").code).toBe(0);
  expect(readFileSync(join(folder, "line-limits.json"), "utf8")).toBe('{\n  "src/zeta.ts": 7,\n  "src/moved.ts": 50,\n  "src/alpha.ts": 3\n}\n');
});

test("the folder of line-limits.json can be an argument, and a last line without a line break is counted", () => {
  const folder = fixture({}, { "src/first.ts": 2 });
  writeFileSync(join(folder, "src/first.ts"), "one\ntwo\nthree");
  const result = check(join(folder, "src"), "..");
  expect(result.output).toContain("3 lines, 1 more than the recorded 2");
  expect(check(join(folder, "src")).code).toBe(2);
});
