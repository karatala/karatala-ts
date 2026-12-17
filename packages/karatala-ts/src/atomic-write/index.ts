import fs from "node:fs/promises";
import { dirname } from "node:path";

/** Antivirus, backup and search programs can hold the old file for a moment on Windows. */
async function replace(temporary: string, path: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try { return await fs.rename(temporary, path); }
    catch (error) {
      if (attempt === 5 || !["EPERM", "EACCES", "EBUSY"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
      await new Promise(resolve => setTimeout(resolve, attempt * 20));
    }
  }
}

/**
 * Writes a complete file or leaves the old one unchanged. A crash or an error never leaves a partly written file at `path`.
 * The folder must exist. `mode` applies to the new file on macOS and Linux; by default only its owner can read it.
 */
export async function writeFileAtomic(path: string, data: string | Uint8Array, mode = 0o600): Promise<void> {
  const temporary = `${path}.${crypto.randomUUID()}.tmp`;
  const file = await fs.open(temporary, "wx", mode);
  try {
    try { await file.writeFile(data); await file.sync(); }
    finally { await file.close(); }
    await replace(temporary, path);
  } catch (error) {
    await fs.unlink(temporary).catch(() => {});
    throw error;
  }
  // The new file is already in place. Some systems, Windows included, cannot flush a folder.
  const folder = await fs.open(dirname(path), "r").catch(() => null);
  await folder?.sync().catch(() => {});
  await folder?.close().catch(() => {});
}
