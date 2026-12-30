import { afterAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, realpath, rm, rmdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkedDialogPaths, chooseWithHelper, validateFileDialogRequest } from "../../src/file-dialog/index";

const roots: string[] = [];
afterAll(async () => { for (const root of roots) await rm(root, { recursive: true, force: true }); await rmdir(join(tmpdir(), "karatala-ts", "tests")).then(() => rmdir(join(tmpdir(), "karatala-ts"))).catch(() => undefined); });

async function mockDialogDriver(): Promise<void> {
  const { mock } = await import("bun:test");
  const original = { ...await import("bun:ffi") };
  const mode = process.env.KARATALA_DIALOG_DRIVER_MODE!;
  const input = JSON.parse(process.env.KARATALA_DIALOG_DRIVER_INPUT!);
  const report = { initialized: 0, uninitialized: 0, dialogReleased: 0, folderReleased: 0, itemsReleased: 0, freed: 0, librariesClosed: 0, methods: 0, methodsClosed: 0, options: 0, title: "", folder: "", filename: "", filters: [] as string[][], result: undefined as string[] | undefined, error: "" };
  const retained: Buffer[] = [];
  const callbacks = new Map<number, (values: unknown[]) => number>();
  let nextMethod = 65536;
  const text = (value: unknown): string => {
    if (value instanceof Uint8Array) return Buffer.from(value).toString("utf16le").split("\0", 1)[0]!;
    const characters: number[] = [];
    for (let offset = 0; offset < 65536; offset += 2) { const character = original.read.u16(value as number, offset); if (!character) return String.fromCharCode(...characters); characters.push(character); }
    throw new Error("Mock string is too long.");
  };
  const object = (methods: Record<number, (values: unknown[]) => number>): number => {
    const table = Buffer.alloc(29 * 8), value = Buffer.alloc(8);
    retained.push(table, value);
    for (const [slot, callback] of Object.entries(methods)) { nextMethod += 8; table.writeBigUInt64LE(BigInt(nextMethod), Number(slot) * 8); callbacks.set(nextMethod, callback); }
    value.writeBigUInt64LE(BigInt(original.ptr(table)));
    return original.ptr(value);
  };
  const pointer = (output: unknown, address: number): void => { (output as Buffer).writeBigUInt64LE(BigInt(address)); };
  const selected = [input.initialPath, `${input.initialPath}-second`].map(path => { const bytes = Buffer.from(`${path}\0`, "utf16le"); retained.push(bytes); return bytes; });
  const items = selected.map(bytes => object({
    2: () => { report.itemsReleased++; return 0; },
    5: values => { if (values[1] !== 0x80058000) throw new Error("Wrong result display format."); pointer(values[2], original.ptr(bytes)); return mode === "name-error" ? -2147467259 : 0; },
  }));
  const array = object({
    2: () => { report.itemsReleased++; return 0; },
    7: values => { (values[1] as Buffer).writeUInt32LE(input.multiple ? 2 : 1); return 0; },
    8: values => { pointer(values[2], items[Number(values[1])]!); return 0; },
  });
  const folder = object({ 2: () => { report.folderReleased++; return 0; } });
  const dialog = object({
    2: () => { report.dialogReleased++; return 0; },
    3: () => mode === "cancel" ? 0x800704c7 | 0 : mode === "show-error" ? -2147467259 : 0,
    4: values => {
      const specifications = values[2] as Buffer;
      for (let idx = 0; idx < Number(values[1]); idx++) report.filters.push([text(Number(specifications.readBigUInt64LE(idx * 16))), text(Number(specifications.readBigUInt64LE(idx * 16 + 8)))]);
      return 0;
    },
    5: values => { if (values[1] !== 1) throw new Error("Wrong initial filter index."); return 0; },
    9: values => { report.options = Number(values[1]); return 0; },
    10: values => { (values[1] as Buffer).writeUInt32LE(0x40000000 | 0x200 | 0x1000); return 0; },
    12: values => { if (values[1] !== folder) throw new Error("Wrong initial folder interface."); return 0; },
    15: values => { report.filename = text(values[1]); return 0; },
    17: values => { report.title = text(values[1]); return mode === "title-error" ? -2147467259 : 0; },
    27: values => { pointer(values[1], array); return 0; },
  });
  const fakeOle = { symbols: {
    CoInitializeEx: (_reserved: unknown, flags: number) => { if (flags !== (2 | 4)) throw new Error("The dialog must use STA with OLE1 DDE disabled."); report.initialized++; return 0; },
    CoUninitialize: () => { report.uninitialized++; },
    CoTaskMemFree: () => { report.freed++; },
    CoCreateInstance: (_classId: Buffer, _outer: unknown, _context: number, _interfaceId: Buffer, output: Buffer) => { pointer(output, dialog); return 0; },
  }, close: () => { report.librariesClosed++; } };
  const fakeShell = { symbols: {
    SHCreateItemFromParsingName: (path: Buffer, _binding: unknown, _interfaceId: Buffer, output: Buffer) => { report.folder = text(path); pointer(output, folder); return 0; },
  }, close: () => { report.librariesClosed++; } };
  const fakeOpen = (library: unknown) => { if (library === "ole32.dll") return fakeOle; if (library === "shell32.dll") return fakeShell; throw new Error("Unexpected native library."); };
  const fakeFunction = (options: { ptr: number }) => {
    const callback = callbacks.get(Number(options.ptr));
    if (!callback) throw new Error("Unexpected COM method.");
    report.methods++;
    return Object.assign((...values: unknown[]) => callback(values), { close: () => { report.methodsClosed++; } });
  };
  mock.module("bun:ffi", () => ({ ...original, dlopen: fakeOpen, CFunction: fakeFunction }));
  const mocked = await import("bun:ffi");
  if (mocked.dlopen !== fakeOpen as unknown || mocked.CFunction !== fakeFunction as unknown) throw new Error("Native dialog mocks were not installed. Refusing to open a dialog.");
  const engine = await import(process.env.KARATALA_DIALOG_DRIVER_MODULE!);
  try { report.result = await engine.showWindowsFileDialog(input); }
  catch (error) { report.error = error instanceof Error ? error.message : String(error); }
  console.log(JSON.stringify(report));
}

async function runMock(mode: string, input: Record<string, unknown>): Promise<Record<string, unknown>> {
  const environment: Record<string, string | undefined> = { ...process.env, KARATALA_DIALOG_DRIVER_MODE: mode, KARATALA_DIALOG_DRIVER_INPUT: JSON.stringify(input), KARATALA_DIALOG_DRIVER_MODULE: pathToFileURL(resolve(import.meta.dir, "../../src/file-dialog/windows.ts")).href };
  for (const key of Object.keys(environment)) if (key.startsWith("BUN_INSPECT")) delete environment[key];
  const child = Bun.spawn([process.execPath, "-"], { stdin: new Blob([`(${mockDialogDriver.toString()})().catch(error => { console.error(error); process.exitCode = 1; });`]), stdout: "pipe", stderr: "pipe", env: environment, windowsHide: true });
  const timer = setTimeout(() => child.kill(), 10_000);
  try {
    const [exitCode, output, error] = await Promise.all([child.exited, new Response(child.stdout).text(), new Response(child.stderr).text()]);
    if (exitCode !== 0) throw new Error(`Dialog mock failed: ${error}`);
    return JSON.parse(output);
  } finally { clearTimeout(timer); }
}

async function fixture(): Promise<{ folder: string; file: string }> {
  const base = join(tmpdir(), "karatala-ts", "tests");
  await mkdir(base, { recursive: true });
  const root = await mkdtemp(join(await realpath(base), "file-dialog-"));
  roots.push(root);
  const folder = join(root, "Папка $'; [sample]");
  await mkdir(folder);
  const file = join(folder, "Пример.sf2");
  await writeFile(file, "fixture");
  return { folder, file };
}

test("validates requests before native calls", () => {
  expect(validateFileDialogRequest({ kind: "folder", title: "Выбрать папку" })).toEqual({ kind: "folder", title: "Выбрать папку", initialPath: undefined, filters: [], multiple: false });
  expect(validateFileDialogRequest({ kind: "file", title: "", multiple: true, filters: [{ name: "SoundFont", extensions: ["sf2", "sfz"] }] }).multiple).toBe(true);
  for (const value of [null, {}, { kind: "other", title: "" }, { kind: "folder", initialPath: 42, title: "" }, { kind: "file", initialPath: "C:\\a\0b", title: "" }, { kind: "folder", title: "bad\0title" }, { kind: "folder", title: "a".repeat(1025) }, { kind: "file", title: "", filters: [{ name: "Bad", extensions: ["*.mp3"] }] }, { kind: "file", title: "", multiple: "yes" }]) expect(() => validateFileDialogRequest(value)).toThrow();
});

test("accepts only absolute returned paths", () => {
  expect(checkedDialogPaths([resolve("a.txt")])).toEqual([resolve("a.txt")]);
  for (const value of [null, ["relative.txt"], [""], [42]]) expect(() => checkedDialogPaths(value)).toThrow();
});

test("helper process protocol returns paths and helper errors", async () => {
  const file = resolve("a.txt");
  expect(await chooseWithHelper([process.execPath, "-e", `await Bun.stdin.text(); console.log(JSON.stringify({ paths: [${JSON.stringify(file)}] }))`], { kind: "file", title: "" })).toEqual([file]);
  await expect(chooseWithHelper([process.execPath, "-e", `await Bun.stdin.text(); console.log(JSON.stringify({ error: "Helper said no." })); process.exit(1)`], { kind: "file", title: "" })).rejects.toThrow("Helper said no.");
});

test("a signal closes the helper process", async () => {
  const abort = new AbortController();
  const choosing = chooseWithHelper([process.execPath, "-e", "await new Promise(resolve => setTimeout(resolve, 20000))"], { kind: "file", title: "" }, process.env, abort.signal);
  setTimeout(() => abort.abort(), 50);
  await expect(choosing).rejects.toThrow("Could not open the system file chooser");
  await expect(chooseWithHelper([process.execPath, "-e", ""], { kind: "file", title: "" }, process.env, abort.signal)).rejects.toThrow("Could not open the system file chooser");
}, 5000);

describe.skipIf(process.platform !== "win32")("native Explorer chooser", () => {
  test("prepares and releases real COM dialogs without showing them", async () => {
    const { prepareWindowsFileDialog } = await import("../../src/file-dialog/windows");
    const paths = await fixture();
    for (const input of [{ kind: "folder" as const, initialPath: paths.folder, title: "Выбрать папку" }, { kind: "file" as const, initialPath: paths.file, title: "Choose", multiple: true, filters: [{ name: "SoundFont", extensions: ["sf2"] }] }]) {
      const dialog = await prepareWindowsFileDialog(input);
      dialog.close();
      dialog.close();
      expect(() => dialog.show()).toThrow("The file chooser is closed.");
    }
  });

  test("cancel returns an empty list and keeps folder, title and options", async () => {
    const paths = await fixture();
    const report = await runMock("cancel", { kind: "folder", initialPath: paths.folder, title: "Выбрать папку \"test\"" });
    expect(report.result).toEqual([]);
    expect(report.title).toBe("Выбрать папку \"test\"");
    expect(report.folder).toBe(paths.folder);
    expect(Number(report.options) & 0x20).toBe(0x20);
    expect(Number(report.options) & 0x200).toBe(0);
    expect(Number(report.options) & 0x1000).toBe(0);
    expect(report.filters).toEqual([]);
    expect(report.dialogReleased).toBe(1);
    expect(report.uninitialized).toBe(1);
    expect(report.methodsClosed).toBe(report.methods);
  });

  test("several files with filters, then all interfaces are released", async () => {
    const paths = await fixture();
    const report = await runMock("selected", { kind: "file", initialPath: paths.file, title: "Choose", multiple: true, filters: [{ name: "SoundFont", extensions: ["sf2", "sfz"] }] });
    expect(report.result).toEqual([paths.file, `${paths.file}-second`]);
    expect(report.folder).toBe(dirname(paths.file));
    expect(report.filename).toBe(basename(paths.file));
    expect(report.filters).toEqual([["SoundFont (*.sf2;*.sfz)", "*.sf2;*.sfz"], ["All files (*.*)", "*.*"]]);
    expect(Number(report.options) & 0x200).toBe(0x200);
    expect(Number(report.options) & 0x1000).toBe(0x1000);
    expect(report.itemsReleased).toBe(3);
    expect(report.freed).toBe(2);
    expect(report.methodsClosed).toBe(report.methods);
  });

  test.each(["title-error", "show-error", "name-error"])("releases native resources after %s", async mode => {
    const paths = await fixture();
    const report = await runMock(mode, { kind: "file", initialPath: paths.file, title: "Choose" });
    expect(report.error).toBe("Windows could not open the file chooser. Check that the initial path is available and try again.");
    expect(report.dialogReleased).toBe(1);
    expect(report.uninitialized).toBe(1);
    expect(report.methodsClosed).toBe(report.methods);
  });
});
