import { stat } from "node:fs/promises";
import { basename, dirname, isAbsolute, resolve } from "node:path";
import { readFileDialogJson, validateFileDialogRequest, type FileDialogRequest } from "./index.ts";

type Pointer = number;
type NativeType = "ptr" | "buffer" | "u32" | "i32" | "void";
interface NativeLibrary<Symbols> { symbols: Symbols; close(): void }
/** The part of bun:ffi that this module uses. The package type check runs without Bun type declarations. */
interface BunFfi {
  read: { ptr(address: Pointer | Uint8Array, offset: number): Pointer; u16(address: Pointer, offset: number): number };
  ptr(value: Uint8Array): Pointer;
  CFunction(definition: { ptr: Pointer; args: NativeType[]; returns: NativeType }): ((...values: unknown[]) => number) & { close(): void };
  dlopen<Symbols>(name: string, definitions: Record<string, { args: NativeType[]; returns: NativeType }>): NativeLibrary<Symbols>;
}
interface Ole32 { CoInitializeEx(reserved: null, flags: number): number; CoUninitialize(): void; CoCreateInstance(classId: Uint8Array, outer: null, context: number, interfaceId: Uint8Array, output: Uint8Array): number; CoTaskMemFree(address: Pointer): void }
interface Shell32 { SHCreateItemFromParsingName(path: Uint8Array, binding: null, interfaceId: Uint8Array, output: Uint8Array): number }
const ffiModule = "bun:ffi";

/** A prepared Explorer chooser (IFileOpenDialog). Call show() once, then close(). */
export interface PreparedWindowsFileDialog { show(): string[]; close(): void }

/** Bun on 64-bit Windows only. Uses the modern Explorer chooser through COM without PowerShell. The source is KoMandir src/windows/file-dialog.ts. */
export async function prepareWindowsFileDialog(input: FileDialogRequest): Promise<PreparedWindowsFileDialog> {
  const request = validateFileDialogRequest(input);
  if (process.platform !== "win32" || process.arch !== "x64" && process.arch !== "arm64") throw new Error("The native file chooser needs 64-bit Windows. Enter the path in the address field instead.");
  const initialPath = request.initialPath ? resolve(request.initialPath) : "";
  const initial = initialPath ? await stat(initialPath).catch(() => null) : null;
  const ffi = await import(ffiModule) as BunFfi;
  const libraries: { close(): void }[] = [];
  const retained: Buffer[] = [];
  const wide = (value: string): Buffer => { const bytes = Buffer.from(`${value}\0`, "utf16le"); retained.push(bytes); return bytes; };
  const guid = (value: string): Buffer => {
    const bytes = Buffer.from(value.replaceAll("-", ""), "hex");
    bytes.subarray(0, 4).swap32();
    bytes.subarray(4, 8).swap16();
    return bytes;
  };
  type NativeValue = Pointer | number | Uint8Array | null;
  function invoke(object: Pointer, slot: number, argumentsList: ("ptr" | "buffer" | "u32")[], values: NativeValue[]): number {
    const table = ffi.read.ptr(object, 0);
    const method = ffi.CFunction({ ptr: ffi.read.ptr(table, slot * 8) as Pointer, args: ["ptr", ...argumentsList], returns: slot === 2 ? "u32" : "i32" });
    try { return method(object, ...values); }
    finally { method.close(); }
  }
  const failed = "Windows could not open the file chooser. Check that the initial path is available and try again.";
  const check = (status: number): void => { if (status < 0) throw new Error(failed); };
  const output = Buffer.alloc(8);
  let dialog: Pointer | null = null;
  let initialized = false;
  let closed = false;
  let ole: ReturnType<typeof openOle> | null = null;
  function openOle() {
    return ffi.dlopen<Ole32>("ole32.dll", {
      CoInitializeEx: { args: ["ptr", "u32"], returns: "i32" },
      CoUninitialize: { args: [], returns: "void" },
      CoCreateInstance: { args: ["buffer", "ptr", "u32", "buffer", "buffer"], returns: "i32" },
      CoTaskMemFree: { args: ["ptr"], returns: "void" },
    });
  }
  const close = (): void => {
    if (closed) return;
    closed = true;
    try { if (dialog) invoke(dialog, 2, [], []); }
    finally {
      try { if (initialized) ole!.symbols.CoUninitialize(); }
      finally { for (const library of libraries.reverse()) library.close(); retained.length = 0; }
    }
  };
  function itemPath(item: Pointer): string {
    output.fill(0);
    const nameStatus = invoke(item, 5, ["u32", "buffer"], [0x80058000, output]); // IShellItem::GetDisplayName(SIGDN_FILESYSPATH).
    const address = ffi.read.ptr(ffi.ptr(output), 0) as Pointer | null;
    try {
      check(nameStatus);
      if (!address) throw new Error("Windows did not return a selected path. Open the chooser and select the item again.");
      const characters: number[] = [];
      for (let offset = 0; offset < 65536; offset += 2) {
        const character = ffi.read.u16(address, offset);
        if (!character) {
          const path = String.fromCharCode(...characters);
          if (!path || !isAbsolute(path)) break;
          return path;
        }
        characters.push(character);
      }
      throw new Error("The selected path is invalid or too long. Select a shorter file or folder path and try again.");
    } finally { if (address) ole!.symbols.CoTaskMemFree(address); }
  }
  try {
    ole = openOle();
    libraries.push(ole);
    const status = ole.symbols.CoInitializeEx(null, 2 | 4); // COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE on the helper's main thread.
    initialized = status >= 0;
    check(status);
    const creation = ole.symbols.CoCreateInstance(guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7"), null, 1, guid("D57C7288-D4AD-4768-BE02-9D969532D960"), output);
    dialog = ffi.read.ptr(ffi.ptr(output), 0) as Pointer | null;
    check(creation);
    if (!dialog) throw new Error(failed);
    const options = Buffer.alloc(4);
    check(invoke(dialog, 10, ["buffer"], [options])); // IFileDialog::GetOptions.
    const folder = request.kind === "folder";
    const required = 0x40 | 0x800 | 0x8 | (folder ? 0x20 : 0x1000) | (request.multiple ? 0x200 : 0);
    const removed = (request.multiple ? 0 : 0x200) | (folder ? 0x1000 : 0);
    check(invoke(dialog, 9, ["u32"], [((options.readUInt32LE() | required) & ~removed) >>> 0])); // Filesystem results only; folder mode has no file-existence flag.
    check(invoke(dialog, 17, ["buffer"], [wide(request.title)]));
    const filters = request.filters ?? [];
    if (!folder && filters.length) {
      const rows = [...filters, { name: "All files", extensions: ["*"] }].map(filter => {
        const pattern = filter.extensions.map(extension => extension === "*" ? "*.*" : `*.${extension}`).join(";");
        return [`${filter.name} (${pattern})`, pattern] as const;
      });
      const specifications = Buffer.alloc(rows.length * 16);
      for (let idx = 0; idx < rows.length; idx++) {
        const [label, pattern] = rows[idx]!;
        specifications.writeBigUInt64LE(BigInt(ffi.ptr(wide(label))), idx * 16);
        specifications.writeBigUInt64LE(BigInt(ffi.ptr(wide(pattern))), idx * 16 + 8);
      }
      retained.push(specifications);
      check(invoke(dialog, 4, ["u32", "buffer"], [rows.length, specifications])); // IFileDialog::SetFileTypes.
      check(invoke(dialog, 5, ["u32"], [1]));
    }
    const initialFolder = initial?.isDirectory() ? initialPath : !folder && initial?.isFile() ? dirname(initialPath) : null;
    if (initialFolder) {
      const shell = ffi.dlopen<Shell32>("shell32.dll", { SHCreateItemFromParsingName: { args: ["buffer", "ptr", "buffer", "buffer"], returns: "i32" } });
      libraries.push(shell);
      output.fill(0);
      const parsed = shell.symbols.SHCreateItemFromParsingName(wide(initialFolder), null, guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), output);
      const folderItem = ffi.read.ptr(ffi.ptr(output), 0) as Pointer | null;
      try { if (parsed >= 0 && folderItem) check(invoke(dialog, 12, ["ptr"], [folderItem])); }
      finally { if (folderItem) invoke(folderItem, 2, [], []); }
      if (!folder && initial?.isFile()) check(invoke(dialog, 15, ["buffer"], [wide(basename(initialPath))]));
    }
    return {
      show(): string[] {
        if (closed) throw new Error("The file chooser is closed. Open it again to choose a path.");
        const shown = invoke(dialog!, 3, ["ptr"], [null]);
        if ((shown >>> 0) === 0x800704c7) return []; // HRESULT_FROM_WIN32(ERROR_CANCELLED).
        check(shown);
        output.fill(0);
        const resultsStatus = invoke(dialog!, 27, ["buffer"], [output]); // IFileOpenDialog::GetResults.
        const items = ffi.read.ptr(ffi.ptr(output), 0) as Pointer | null;
        try {
          check(resultsStatus);
          if (!items) throw new Error("Windows did not return a selected path. Open the chooser and select the item again.");
          const count = Buffer.alloc(4);
          check(invoke(items, 7, ["buffer"], [count])); // IShellItemArray::GetCount.
          const paths: string[] = [];
          for (let idx = 0; idx < Math.min(count.readUInt32LE(), 4096); idx++) {
            output.fill(0);
            check(invoke(items, 8, ["u32", "buffer"], [idx, output])); // IShellItemArray::GetItemAt.
            const item = ffi.read.ptr(ffi.ptr(output), 0) as Pointer | null;
            if (!item) throw new Error("Windows did not return a selected path. Open the chooser and select the item again.");
            try { paths.push(itemPath(item)); }
            finally { invoke(item, 2, [], []); }
          }
          return paths;
        } finally { if (items) invoke(items, 2, [], []); }
      },
      close,
    };
  } catch (error) { close(); throw error; }
}

export async function showWindowsFileDialog(input: FileDialogRequest): Promise<string[]> {
  const dialog = await prepareWindowsFileDialog(input);
  try { return dialog.show(); }
  finally { dialog.close(); }
}

/** Helper process entry: reads one request from standard input and writes {"paths": [...]} or {"error": "..."} to standard output. */
export async function runFileDialogHelper(): Promise<void> {
  try {
    const request = validateFileDialogRequest(await readFileDialogJson(process.stdin));
    console.log(JSON.stringify({ paths: await showWindowsFileDialog(request) }));
  } catch (error) {
    console.log(JSON.stringify({ error: error instanceof Error ? error.message : "Could not open the Windows file chooser. Try again." }));
    process.exitCode = 1;
  }
}
