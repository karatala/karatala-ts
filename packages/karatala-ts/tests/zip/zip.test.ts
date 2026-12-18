import { describe, expect, test } from "bun:test";
import { crc32, readZip, readZipEntries, writeZip, type ZipRules } from "../../src/zip/index";
import { zipFixture } from "../web-updater/fixtures";

const rules: ZipRules = {
  maxArchiveBytes: 4096, maxEntries: 5, maxTotalBytes: 1000,
  maxFileBytes: path => path === "big.txt" ? 900 : 500,
  checkPath(path) { if (!path || path.split("/").some(part => !part || part === "..")) throw new Error(`path ${path}`); },
  error: problem => new Error(problem),
};
const text = (value: string) => new TextEncoder().encode(value);
const sample = () => zipFixture([{ name: "folder/", data: "" }, { name: "folder/one.txt", data: "one ".repeat(50), deflated: true }, { name: "two.txt", data: "two" }]);
const centralStart = (archive: Buffer) => archive.readUInt32LE(archive.length - 6);
function changed(change: (archive: Buffer, central: number) => void) { const archive = sample(); change(archive, centralStart(archive)); return archive; }

test("written files come back with the same bytes", async () => {
  const files = new Map([["a.txt", text("hello")], ["folder/имя.bin", new Uint8Array([0, 255, 7])], ["empty", new Uint8Array()]]);
  const archive = writeZip(files, rules);
  expect([...await readZip(archive, rules)]).toEqual([...files]);
  // The archive can be a part of a larger buffer.
  const shifted = new Uint8Array(archive.length + 9);
  shifted.set(archive, 9);
  expect((await readZip(shifted.subarray(9), rules)).size).toBe(3);
  expect((await readZip(writeZip(new Map(), rules), rules)).size).toBe(0);
  expect(crc32(text("123456789"))).toBe(0xcbf43926);
});

test("stored and deflated files are read, folders are left out, a comment is allowed", async () => {
  const archive = Buffer.concat([sample(), Buffer.from("note")]);
  archive.writeUInt16LE(4, archive.length - 6);
  const files = await readZip(archive, rules);
  expect([...files.keys()]).toEqual(["folder/one.txt", "two.txt"]);
  expect(new TextDecoder().decode(files.get("folder/one.txt"))).toBe("one ".repeat(50));
  expect(readZipEntries(sample(), rules).map(entry => entry.folder)).toEqual([true, false, false]);
});

describe("malformed archives", () => {
  test.each([
    ["too short", () => Buffer.alloc(10)],
    ["empty", () => Buffer.alloc(0)],
    ["not a ZIP", () => Buffer.alloc(200, 1)],
    ["end is missing", () => sample().subarray(0, -3)],
    ["bytes after the end", () => Buffer.concat([sample(), Buffer.from("x")])],
    ["several volumes", () => changed(archive => archive.writeUInt16LE(1, archive.length - 18))],
    ["two entry counts differ", () => changed(archive => archive.writeUInt16LE(2, archive.length - 12))],
    ["fewer entries than the directory has", () => changed(archive => { archive.writeUInt16LE(2, archive.length - 12); archive.writeUInt16LE(2, archive.length - 14); })],
    ["directory position is wrong", () => changed((archive, central) => archive.writeUInt32LE(central + 1, archive.length - 6))],
    ["directory signature is wrong", () => changed((archive, central) => archive.writeUInt32LE(0, central))],
    ["encrypted", () => changed((archive, central) => archive.writeUInt16LE(0x801, central + 8))],
    ["encrypted only in the local header", () => changed(archive => archive.writeUInt16LE(0x801, 6))],
    ["unknown method", () => changed((archive, central) => archive.writeUInt16LE(12, central + 10))],
    ["methods differ", () => changed(archive => archive.writeUInt16LE(8, 8))],
    ["symbolic link", () => zipFixture([{ name: "link", data: "target", attributes: 0xa1ff0000 }])],
    ["local name differs", () => changed(archive => archive.write("x", 30))],
    ["name is not UTF-8", () => changed((archive, central) => { archive[30] = 0xff; archive[central + 46] = 0xff; })],
    ["local header is outside", () => changed((archive, central) => archive.writeUInt32LE(central, central + 42))],
    ["packed data runs into the directory", () => changed((archive, central) => archive.writeUInt32LE(central, central + 46 + 7 + 20))],
    ["stored size differs", () => changed((archive, central) => archive.writeUInt32LE(4, central + 46 + 7 + 46 + 14 + 24))],
    ["a folder with data", () => zipFixture([{ name: "folder/", data: "data" }])],
  ])("%s", async (_name, archive) => { await expect(readZip(archive(), rules)).rejects.toThrow("damaged"); });

  test("files that share packed bytes are refused before unpacking", () => {
    const entries = Array.from({ length: 4 }, () => ({ name: "same.txt", data: "x".repeat(200) }));
    const archive = zipFixture(entries);
    const central = centralStart(archive);
    // Only the first local entry stays; every directory entry points to it.
    const directory = archive.subarray(central, archive.length - 22), footer = Buffer.from(archive.subarray(archive.length - 22));
    for (let idx = 0; idx < 4; idx++) directory.writeUInt32LE(0, idx * 54 + 42);
    footer.writeUInt32LE(238, 16);
    expect(() => readZipEntries(Buffer.concat([archive.subarray(0, 238), directory, footer]), rules)).toThrow("damaged");
  });

  test("damaged content is refused", async () => {
    const stored = sample();
    stored[centralStart(stored) - 1]! ^= 1;
    await expect(readZip(stored, rules)).rejects.toThrow("damaged");
    const deflated = sample();
    deflated[30 + 7 + 30 + 14] = 0xff;
    await expect(readZip(deflated, rules)).rejects.toThrow("damaged");
  });

  test("a false unpacked size is refused", async () => {
    for (const size of [1, 199, 201, 400]) await expect(readZip(changed((archive, central) => archive.writeUInt32LE(size, central + 53 + 24)), rules)).rejects.toThrow("damaged");
  });
});

test("limits apply to reading and writing", async () => {
  const cases: [string, Map<string, Uint8Array>][] = [
    ["one file", new Map([["a", new Uint8Array(501)]])],
    ["all files", new Map([["big.txt", new Uint8Array(600)], ["a", new Uint8Array(401)]])],
    ["count", new Map(Array.from({ length: 6 }, (_, idx) => [`file-${idx}`, new Uint8Array()]))],
  ];
  const open = { ...rules, maxEntries: 100, maxTotalBytes: 100000, maxFileBytes: undefined };
  for (const [, files] of cases) {
    expect(() => writeZip(files, rules)).toThrow("limit");
    await expect(readZip(writeZip(files, open), rules)).rejects.toThrow("limit");
  }
  const archive = writeZip(new Map([["big.txt", new Uint8Array(900)]]), rules);
  expect((await readZip(archive, rules)).size).toBe(1);
  await expect(readZip(archive, { ...rules, maxArchiveBytes: archive.length - 1 })).rejects.toThrow("limit");
  expect(() => writeZip(new Map([["big.txt", new Uint8Array(900)]]), { ...rules, maxArchiveBytes: archive.length - 1 })).toThrow("limit");
});

test("a small archive that claims a very large file is refused before unpacking", async () => {
  await expect(readZip(changed((archive, central) => archive.writeUInt32LE(0xfffffff0, central + 53 + 24)), rules)).rejects.toThrow("limit");
});

test("the path rule applies to files and folders", async () => {
  for (const name of ["../a", "/a", "a//b", "../folder/", "/"]) await expect(readZip(zipFixture([{ name, data: "" }]), rules)).rejects.toThrow("path ");
  expect(() => writeZip(new Map([["../a", text("a")]]), rules)).toThrow("path ../a");
});

test("names that cannot exist together are refused", async () => {
  for (const names of [["a.txt", "A.TXT"], ["a", "a/b.txt"], ["A/b.txt", "a"], ["a", "a/"], ["a/", "a/"]]) await expect(readZip(zipFixture(names.map(name => ({ name, data: "" }))), rules)).rejects.toThrow("duplicate");
  expect(() => writeZip(new Map([["a", text("1")], ["a/b", text("2")]]), rules)).toThrow("duplicate");
});

test("a stopped read throws the reason of the signal", async () => {
  await expect(readZip(sample(), rules, AbortSignal.abort(new Error("stopped")))).rejects.toThrow("stopped");
});
