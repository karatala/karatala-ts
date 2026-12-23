// The own themes of an application: one list for the theme choice in Settings and for the theme editor, so both show a change at once.
import { writable, type Readable } from "svelte/store";
import { formatThemeFile, parseThemeFile, readThemeFolder, sameThemeName, type OwnTheme, type ThemeFolder } from "@karatala/karatala-ts/app-theme";

export interface ThemeListState { themes: readonly OwnTheme[]; problems: readonly string[]; loaded: boolean }
export interface ThemeList extends Readable<ThemeListState> {
  reload(): Promise<void>;
  save(theme: OwnTheme): Promise<void>;
  remove(name: string): Promise<void>;
  /** Saves the text of a theme file under its name, or under "name 2" when the name is in use. */
  add(name: string, text: string): Promise<OwnTheme>;
}

export function createThemeList(folder: ThemeFolder): ThemeList {
  let current: ThemeListState = { themes: [], problems: [], loaded: false };
  const { subscribe, set } = writable(current);
  async function reload(): Promise<void> { set(current = { ...await readThemeFolder(folder), loaded: true }); }
  async function save(theme: OwnTheme): Promise<void> {
    // Another letter case is the same file on Windows, so the old file goes first.
    const previous = current.themes.find(existing => existing.name !== theme.name && sameThemeName(existing.name, theme.name));
    if (previous) await folder.remove(previous.name);
    await folder.write(theme.name, formatThemeFile(theme));
    await reload();
  }
  return {
    subscribe, reload, save,
    async remove(name) { await folder.remove(name); await reload(); },
    async add(name, text) {
      const theme = parseThemeFile(name, text);
      await reload();
      for (let number = 2; current.themes.some(existing => sameThemeName(existing.name, theme.name)); number++) theme.name = `${name} ${number}`;
      await save(theme);
      return theme;
    },
  };
}
