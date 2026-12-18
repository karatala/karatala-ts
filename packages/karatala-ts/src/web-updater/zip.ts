import { crc32, inflateRawSync } from "node:zlib";
import { readZipEntries, type ZipRules } from "../zip/index.ts";

export function updatePath(name: string) {
  if (!name || name.length > 512 || name.split("/").some(part => !part || part === "." || part === ".." || /[\\:\x00-\x1f<>"|?*]/.test(part) || /[. ]$/.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part))) throw new Error("The update contains an invalid file name. Keep the installed version and use another release.");
  return name;
}

const invalid = () => new Error("Cannot open the update archive. Keep the installed version and download a new release.");
const rules: ZipRules = { maxArchiveBytes: 256 * 1024 * 1024, maxEntries: 10000, maxTotalBytes: 256 * 1024 * 1024, checkPath: updatePath, error: invalid };

// Read standard single-volume ZIP files only, after the caller verifies the archive SHA-256.
export function unpackWebUpdate(bytes: Uint8Array) {
  const files = new Map<string, Uint8Array>();
  for (const { path, folder, method, size, crc, packed } of readZipEntries(bytes, rules)) {
    if (folder) continue;
    let data: Uint8Array;
    try { data = method === 0 ? packed : inflateRawSync(packed, { maxOutputLength: Math.max(1, size) }); }
    catch { throw invalid(); }
    if (data.length !== size || crc32(data) !== crc) throw invalid();
    files.set(path, data);
  }
  if (!files.has("index.html") || !files.has("app-build.json")) throw invalid();
  return files;
}
