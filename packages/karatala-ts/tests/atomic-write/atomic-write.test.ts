import { afterAll, afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileAtomic } from "../../src/atomic-write/index";

const root = join(tmpdir(), "karatala-ts", "tests", `atomic-write-${process.pid}`);
const path = join(root, "settings.json");
const rename = fs.rename;
beforeEach(async () => { await fs.rm(root, { recursive: true, force: true }); await fs.mkdir(root, { recursive: true }); });
afterEach(() => { spyOn(fs, "rename").mockRestore(); });
afterAll(async () => { await fs.rm(root, { recursive: true, force: true }); });
function failRename(code: string, times: number) {
  let left = times;
  return spyOn(fs, "rename").mockImplementation(async (from, to) => { if (left-- > 0) throw Object.assign(new Error(code), { code }); await rename(from, to); });
}

test("creates and replaces text and bytes without other files", async () => {
  await writeFileAtomic(path, "first");
  expect(await fs.readFile(path, "utf8")).toBe("first");
  await writeFileAtomic(path, new Uint8Array([1, 2, 3]));
  expect([...await fs.readFile(path)]).toEqual([1, 2, 3]);
  expect(await fs.readdir(root)).toEqual(["settings.json"]);
});

test("writers at the same time never mix their content", async () => {
  const values = Array.from({ length: 8 }, (_, idx) => String(idx).repeat(50000));
  await Promise.all(values.map(value => writeFileAtomic(path, value)));
  expect(values).toContain(await fs.readFile(path, "utf8"));
  expect(await fs.readdir(root)).toEqual(["settings.json"]);
});

test.each(["EPERM", "EACCES", "EBUSY"])("a file held for a moment (%s) is tried again", async code => {
  await writeFileAtomic(path, "old");
  const spy = failRename(code, 2);
  await writeFileAtomic(path, "new");
  expect(spy).toHaveBeenCalledTimes(3);
  expect(await fs.readFile(path, "utf8")).toBe("new");
});

test.each([["EBUSY", 5], ["ENOSPC", 1]])("after a lasting error %s the old file stays and the temporary file is removed", async (code, attempts) => {
  await writeFileAtomic(path, "old");
  const spy = failRename(code, 100);
  await expect(writeFileAtomic(path, "new")).rejects.toMatchObject({ code });
  expect(spy).toHaveBeenCalledTimes(attempts);
  expect(await fs.readFile(path, "utf8")).toBe("old");
  expect(await fs.readdir(root)).toEqual(["settings.json"]);
});

test("a failed write keeps the old file and removes the temporary file", async () => {
  await writeFileAtomic(path, "old");
  await expect(writeFileAtomic(path, { invalid: true } as unknown as string)).rejects.toThrow();
  expect(await fs.readFile(path, "utf8")).toBe("old");
  expect(await fs.readdir(root)).toEqual(["settings.json"]);
});

test("a missing folder and a folder at the target are errors", async () => {
  await expect(writeFileAtomic(join(root, "missing", "file"), "text")).rejects.toMatchObject({ code: "ENOENT" });
  await fs.mkdir(join(root, "folder", "inside"), { recursive: true });
  await expect(writeFileAtomic(join(root, "folder"), "text")).rejects.toThrow();
  expect(await fs.readdir(root)).toEqual(["folder"]);
});
