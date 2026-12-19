import { open, readFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { readSettingsDocument } from "./transfer";

async function replaceFile(filename: string, text: string) {
  const temporary = `${filename}.next`;
  const file = await open(temporary, "w", 0o600);
  try { await file.writeFile(text, "utf8"); await file.sync(); }
  finally { await file.close(); }
  if (await readFile(temporary, "utf8") !== text) throw new Error("Cannot verify saved settings. Free disk space and try again.");
  await rename(temporary, filename);
}

/** settings.json of a profile folder for Bun hosts, with the previous version in settings.json.backup. */
export function createSettingsFile(root: string, options: { productName: string; settingPrefix: string }) {
  const path = join(root, "settings.json");
  async function read(): Promise<{ values: Record<string, string> | null }> {
    let damaged = false;
    for (const filename of [path, `${path}.backup`]) {
      let text: string;
      try { text = await readFile(filename, "utf8"); }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") damaged = true; continue; }
      const values = readSettingsDocument(text, options.settingPrefix);
      if (values) return { values };
      damaged = true;
    }
    if (damaged) throw new Error(`Cannot read settings in '${root}'. Restore settings.json or settings.json.backup and check file access.`);
    return { values: null };
  }
  async function write(values: Record<string, string>) {
    try {
      const text = JSON.stringify({ version: 1, values }, null, 2);
      if (!readSettingsDocument(text, options.settingPrefix)) throw new Error(`Invalid settings values. Every name must start with '${options.settingPrefix}' and every value must be text. Start ${options.productName} again.`);
      const previous = await read();
      if (previous.values) await replaceFile(`${path}.backup`, JSON.stringify({ version: 1, values: previous.values }, null, 2));
      await replaceFile(path, text);
    } catch (error) {
      throw new Error(`Cannot save settings in '${root}'. Free disk space or allow writing to this profile, then try again.`, { cause: error });
    }
  }
  return { read, write };
}