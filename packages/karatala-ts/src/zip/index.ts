/** Why an archive is refused: damaged or unsupported structure, a size or count over the limit, or two entries with one path. */
export type ZipProblem = "damaged" | "limit" | "duplicate";

export interface ZipRules {
  maxArchiveBytes: number;
  /** Files and folders together, at most 65534. */
  maxEntries: number;
  /** Unpacked size of all files together. */
  maxTotalBytes: number;
  /** Unpacked size of one file; only the total limit applies without it. */
  maxFileBytes?(path: string): number;
  /** Throws when a relative path is not allowed. Folder paths come without the last slash. */
  checkPath(path: string): void;
  /** Makes the error text for the person. */
  error(problem: ZipProblem): Error;
}

export interface ZipEntry {
  path: string;
  folder: boolean;
  method: 0 | 8;
  /** Unpacked size. */
  size: number;
  crc: number;
  /** The packed bytes: a view into the archive. */
  packed: Uint8Array;
}

const crcTable = Array.from({ length: 256 }, (_, idx) => { let value = idx; for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0); return value >>> 0; });
export function crc32(bytes: Uint8Array): number { let crc = 0xffffffff; for (const value of bytes) crc = crcTable[(crc ^ value) & 255]! ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }

/** Names that differ only in letter case, and a file that is also a folder, cannot exist together on Windows and macOS. */
function checkNames(entries: { path: string; folder: boolean }[], rules: ZipRules): void {
  const names = new Map<string, boolean>();
  for (const { path, folder } of entries) {
    const name = path.toLowerCase();
    if (names.has(name)) throw rules.error("duplicate");
    names.set(name, folder);
  }
  for (const name of names.keys()) for (let end = name.lastIndexOf("/"); end > 0; end = name.lastIndexOf("/", end - 1)) if (names.get(name.slice(0, end)) === false) throw rules.error("duplicate");
}

/** Checks the complete structure, the paths and the declared sizes before anything is unpacked. Standard single-volume ZIP only: no encryption, ZIP64 or links. */
export function readZipEntries(bytes: Uint8Array, rules: ZipRules): ZipEntry[] {
  const damaged = () => rules.error("damaged");
  if (bytes.length > rules.maxArchiveBytes) throw rules.error("limit");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const firstFooter = Math.max(0, bytes.length - 65557);
  let footer = bytes.length - 22;
  while (footer >= firstFooter && !(view.getUint32(footer, true) === 0x06054b50 && footer + 22 + view.getUint16(footer + 20, true) === bytes.length)) footer--;
  if (footer < firstFooter || view.getUint32(footer + 4, true) !== 0) throw damaged();
  const count = view.getUint16(footer + 10, true);
  const centralStart = view.getUint32(footer + 16, true);
  if (count !== view.getUint16(footer + 8, true) || centralStart + view.getUint32(footer + 12, true) !== footer) throw damaged();
  if (count > Math.min(rules.maxEntries, 65534)) throw rules.error("limit");
  const entries: ZipEntry[] = [];
  let totalSize = 0;
  let totalPacked = 0;
  let offset = centralStart;
  const decode = (start: number, length: number): string => {
    try { return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(start, start + length)); }
    catch { throw damaged(); }
  };
  for (let idx = 0; idx < count; idx++) {
    if (offset + 46 > footer || view.getUint32(offset, true) !== 0x02014b50) throw damaged();
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const crc = view.getUint32(offset + 16, true);
    const packedSize = view.getUint32(offset + 20, true);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const local = view.getUint32(offset + 42, true);
    const next = offset + 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    const link = (view.getUint32(offset + 38, true) >>> 16 & 0xf000) === 0xa000;
    if (next > footer || flags & 1 || method !== 0 && method !== 8 || view.getUint16(offset + 34, true) !== 0 || link) throw damaged();
    const name = decode(offset + 46, nameLength);
    const folder = name.endsWith("/");
    const path = folder ? name.slice(0, -1) : name;
    rules.checkPath(path);
    if (size > (rules.maxFileBytes?.(path) ?? rules.maxTotalBytes) || (totalSize += size) > rules.maxTotalBytes) throw rules.error("limit");
    // The local header must describe the same entry; only the encryption and text encoding flags change its meaning here.
    if (local + 30 > centralStart || view.getUint32(local, true) !== 0x04034b50 || (view.getUint16(local + 6, true) ^ flags) & 0x801 || view.getUint16(local + 8, true) !== method) throw damaged();
    const localNameLength = view.getUint16(local + 26, true);
    const start = local + 30 + localNameLength + view.getUint16(local + 28, true);
    // Entries that share packed bytes are a known way to hide a very large result in a small archive.
    if (start + packedSize > centralStart || (totalPacked += packedSize) > centralStart || decode(local + 30, localNameLength) !== name) throw damaged();
    if (folder ? size !== 0 : method === 0 && packedSize !== size) throw damaged();
    entries.push({ path, folder, method, size, crc, packed: bytes.subarray(start, start + packedSize) });
    offset = next;
  }
  if (offset !== footer) throw damaged();
  checkNames(entries, rules);
  return entries;
}

/** Unpacks no more than `size` bytes. Returns undefined when the packed data is damaged or has another size. */
async function inflate(packed: Uint8Array, size: number, signal?: AbortSignal): Promise<Uint8Array | undefined> {
  const reader = new Blob([packed.slice()]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const output = new Uint8Array(size);
  let written = 0;
  try {
    while (true) {
      signal?.throwIfAborted();
      const part = await reader.read().catch(() => undefined);
      if (!part) return undefined;
      if (part.done) return written === size ? output : undefined;
      if (written + part.value.length > size) return undefined;
      output.set(part.value, written);
      written += part.value.length;
    }
  } finally { await reader.cancel().catch(() => {}); }
}

/** Reads all files into memory and checks each size and CRC-32. Folder entries are checked and left out. */
export async function readZip(bytes: Uint8Array, rules: ZipRules, signal?: AbortSignal): Promise<Map<string, Uint8Array>> {
  const files = new Map<string, Uint8Array>();
  for (const entry of readZipEntries(bytes, rules)) {
    signal?.throwIfAborted();
    if (entry.folder) continue;
    const data = entry.method === 0 ? entry.packed.slice() : await inflate(entry.packed, entry.size, signal);
    if (!data || crc32(data) !== entry.crc) throw rules.error("damaged");
    files.set(entry.path, data);
  }
  return files;
}

/** Writes files without compression, with the same limits as the reader. */
export function writeZip(files: ReadonlyMap<string, Uint8Array>, rules: ZipRules): Uint8Array {
  const entries = [...files].map(([path, bytes]) => ({ path, folder: false, name: new TextEncoder().encode(path), bytes, crc: crc32(bytes) }));
  let size = 22;
  let totalSize = 0;
  for (const entry of entries) {
    rules.checkPath(entry.path);
    if (entry.name.length > 65535 || entry.bytes.length > (rules.maxFileBytes?.(entry.path) ?? rules.maxTotalBytes) || (totalSize += entry.bytes.length) > rules.maxTotalBytes) throw rules.error("limit");
    size += 76 + 2 * entry.name.length + entry.bytes.length;
  }
  if (entries.length > Math.min(rules.maxEntries, 65534) || size > Math.min(rules.maxArchiveBytes, 0xffffffff)) throw rules.error("limit");
  checkNames(entries, rules);
  const output = new Uint8Array(size);
  const view = new DataView(output.buffer);
  const offsets: number[] = [];
  let offset = 0;
  for (const entry of entries) {
    offsets.push(offset);
    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 0x800, true);
    view.setUint32(offset + 14, entry.crc, true);
    view.setUint32(offset + 18, entry.bytes.length, true);
    view.setUint32(offset + 22, entry.bytes.length, true);
    view.setUint16(offset + 26, entry.name.length, true);
    output.set(entry.name, offset + 30);
    output.set(entry.bytes, offset + 30 + entry.name.length);
    offset += 30 + entry.name.length + entry.bytes.length;
  }
  const centralStart = offset;
  entries.forEach((entry, idx) => {
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true);
    view.setUint16(offset + 6, 20, true);
    view.setUint16(offset + 8, 0x800, true);
    view.setUint32(offset + 16, entry.crc, true);
    view.setUint32(offset + 20, entry.bytes.length, true);
    view.setUint32(offset + 24, entry.bytes.length, true);
    view.setUint16(offset + 28, entry.name.length, true);
    view.setUint32(offset + 42, offsets[idx]!, true);
    output.set(entry.name, offset + 46);
    offset += 46 + entry.name.length;
  });
  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 8, entries.length, true);
  view.setUint16(offset + 10, entries.length, true);
  view.setUint32(offset + 12, offset - centralStart, true);
  view.setUint32(offset + 16, centralStart, true);
  return output;
}
