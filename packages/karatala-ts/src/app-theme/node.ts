// Theme files on disk for Bun and Node hosts: <folder>/<theme name>.ini.
import { mkdir, readFile, readdir, stat, unlink } from "node:fs/promises";
import { join } from "node:path";
import { writeFileAtomic } from "../atomic-write/index";
import { MAX_THEME_FILE_LENGTH, parseThemeFile, themeNameProblem, type ThemeFile, type ThemeFolder } from "./own-themes";

const maxThemes = 200;

export function createThemeFolder(path: string): ThemeFolder {
  function filePath(name: unknown): string {
    const problem = typeof name === "string" ? themeNameProblem(name) : "Cannot use the theme name. Send a text, for example \"My theme\".";
    if (problem) throw new Error(problem);
    return join(path, `${name}.ini`);
  }
  async function names(): Promise<string[]> {
    const files = await readdir(path, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => { if (error.code === "ENOENT") return []; throw error; });
    return files.filter(file => file.isFile() && /\.ini$/i.test(file.name)).map(file => file.name.slice(0, -4)).filter(name => !themeNameProblem(name)).slice(0, maxThemes);
  }
  return {
    async list() {
      const files: ThemeFile[] = [];
      for (const name of await names()) {
        const file = filePath(name);
        // The page reports a file that is too large, so it gets a text that is over the limit and not the whole file.
        files.push({ name, text: (await stat(file)).size > MAX_THEME_FILE_LENGTH * 4 ? " ".repeat(MAX_THEME_FILE_LENGTH + 1) : await readFile(file, "utf8") });
      }
      return files;
    },
    async write(name, text) {
      const file = filePath(name);
      if (typeof text !== "string") throw new Error(`Cannot save the theme "${name}", because its text is missing. Save it again from the theme editor.`);
      parseThemeFile(name, text);
      await mkdir(path, { recursive: true });
      const saved = await names();
      if (saved.length >= maxThemes && !saved.some(existing => existing.toLowerCase() === name.toLowerCase())) throw new Error(`Cannot save the theme "${name}", because there are already ${maxThemes} themes. Delete a theme that you do not use and try again.`);
      await writeFileAtomic(file, text);
    },
    async remove(name) {
      await unlink(filePath(name)).catch((error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
    },
  };
}
