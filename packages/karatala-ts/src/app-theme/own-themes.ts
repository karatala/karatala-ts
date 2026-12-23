// Themes that the user makes in the theme editor. A theme is one ini file; the file name is the theme name.
import { completeThemeTokens, setThemeTokens, applyThemePalette, THEME_COLORS, type AppThemePalette, type ThemeTokenColors } from "./theme-tokens";

/** colors holds only the changed colors. A name without a dot is a shared token, for example accent. A name with a dot belongs to one application, for example list.background; the other applications keep it and do not use it. */
export interface OwnTheme { name: string; base: AppThemePalette; colors: ThemeTokenColors }
/** What an application stores as its active theme. mode is the built-in theme or Auto. colors go over it. name is the own theme that was selected or saved last. */
export interface AppThemeSelection<Mode extends string = "system" | AppThemePalette> { mode: Mode; colors: ThemeTokenColors; name?: string }
export interface ThemeFile { name: string; text: string }
/** The place where an application keeps its theme files. */
export interface ThemeFolder { list(): Promise<ThemeFile[]>; write(name: string, text: string): Promise<void>; remove(name: string): Promise<void> }

export const MAX_THEME_NAME_LENGTH = 60;
export const MAX_THEME_FILE_LENGTH = 64 * 1024;
const palettes = Object.keys(THEME_COLORS) as AppThemePalette[];
const tokenNames = new Set(Object.keys(completeThemeTokens(THEME_COLORS.dark)));
const colorPattern = /^#[0-9a-f]{6}$/i;
const applicationColorName = /^[a-z][a-z0-9]*\.[a-z][a-z0-9]*$/i;

export function isThemeColorName(name: string): boolean { return tokenNames.has(name) || applicationColorName.test(name); }

/** A theme name must also be a valid file name on Windows, macOS, Linux and Android. */
export function themeNameProblem(name: string): string | undefined {
  const help = `Use 1-${MAX_THEME_NAME_LENGTH} characters without \\ / : * ? " < > |, for example "My theme".`;
  if (!name || name !== name.trim() || name.length > MAX_THEME_NAME_LENGTH || /[\\/:*?"<>|\u0000-\u001f\u007f]/.test(name) || /^\.|\.$/.test(name)) return `Cannot use the theme name "${name}". ${help}`;
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) return `Cannot use the theme name "${name}", because Windows reserves it. ${help}`;
  return undefined;
}

export function sameThemeName(left: string, right: string): boolean { return left.toLowerCase() === right.toLowerCase(); }

export function formatThemeFile(theme: Omit<OwnTheme, "name">): string {
  const lines = Object.entries(theme.colors).sort(([left], [right]) => Number(left.includes(".")) - Number(right.includes(".")) || left.localeCompare(right)).map(([name, color]) => `${name}=${color.toLowerCase()}`);
  return ["; Theme colors. A color that is not in this file comes from the base theme.", "[Theme]", `Base=${theme.base}`, "", "[Colors]", ...lines, ""].join("\n");
}

export function parseThemeFile(name: string, text: string): OwnTheme {
  const fail = (problem: string): never => { throw new Error(`Cannot read the theme "${name}": ${problem}`); };
  if (text.length > MAX_THEME_FILE_LENGTH) fail("the file is larger than 64 KB. Use an ini file that the theme editor saved.");
  let section = "", base: AppThemePalette | undefined;
  const colors: ThemeTokenColors = {};
  for (const source of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = source.trim();
    if (!line || /^[;#]/.test(line)) continue;
    const header = /^\[([^\]]+)\]$/.exec(line);
    if (header) { section = header[1]!.trim().toLowerCase(); continue; }
    const separator = line.indexOf("=");
    if (separator < 1) fail(`the line "${line.slice(0, 80)}" has no value. Write a name and a color, for example accent=#3399ff.`);
    const key = line.slice(0, separator).trim(), value = line.slice(separator + 1).trim();
    if (section === "theme" && key.toLowerCase() === "base") {
      base = palettes.find(palette => palette === value.toLowerCase());
      if (!base) fail(`the base theme "${value}" is not known. Use one of: ${palettes.join(", ")}. For example Base=dark.`);
    } else if (section === "colors") {
      if (!isThemeColorName(key)) fail(`the color name "${key}" is not known. Remove this line or use a name such as accent.`);
      if (!colorPattern.test(value)) fail(`the color ${key} has the value "${value}". Use six hex digits, for example ${key}=#3399ff.`);
      colors[key] = value.toLowerCase();
    }
  }
  if (!base) return fail("there is no base theme. Add the section [Theme] with a line such as Base=dark.");
  return { name, base, colors };
}

/** Reads all theme files. A file that cannot be read does not hide the other themes; problems has its message. */
export async function readThemeFolder(folder: ThemeFolder): Promise<{ themes: OwnTheme[]; problems: string[] }> {
  const themes: OwnTheme[] = [], problems: string[] = [];
  for (const file of await folder.list()) {
    try { themes.push(parseThemeFile(file.name, file.text)); }
    catch (error) { problems.push(error instanceof Error ? error.message : String(error)); }
  }
  return { themes: themes.sort((left, right) => left.name.localeCompare(right.name)), problems };
}

/** For applications without a file host (web page, Android): each theme file is one entry of the settings storage. */
export function createStoredThemeFolder(storage: { keys(): Iterable<string>; getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }, prefix: string): ThemeFolder {
  return {
    async list() { return [...storage.keys()].filter(key => key.startsWith(prefix)).map(key => ({ name: key.slice(prefix.length), text: storage.getItem(key) ?? "" })); },
    async write(name, text) { storage.setItem(prefix + name, text); },
    async remove(name) { storage.removeItem(prefix + name); },
  };
}

/** Reads a stored selection. Unknown values fall back, so a damaged setting never stops the application. */
export function readThemeSelection<Mode extends string>(value: unknown, parseMode: (mode: unknown) => Mode | undefined, fallback: Mode): AppThemeSelection<Mode> {
  const stored = (value && typeof value === "object" ? value : {}) as Partial<AppThemeSelection>;
  const colors = Object.fromEntries(Object.entries(stored.colors && typeof stored.colors === "object" ? stored.colors : {}).filter(([name, color]) => isThemeColorName(name) && typeof color === "string" && colorPattern.test(color)));
  return { mode: parseMode(stored.mode) ?? fallback, colors, ...(typeof stored.name === "string" && !themeNameProblem(stored.name) ? { name: stored.name } : {}) };
}

/** The colors that a base theme sets itself but that follow a changed color, until the user sets them too. */
const followers: Readonly<Record<string, readonly string[]>> = { accent: ["focus", "accent-hover", "accent-pressed", "selection"], "on-accent": ["on-selection"], background: ["muted", "edge"], text: ["muted", "edge"], neutral: ["neutral-hover", "neutral-pressed"], danger: ["danger-text"] };

/** All shared tokens of a base theme with the changed colors over them. */
export function ownThemeTokens(base: AppThemePalette, colors: Readonly<ThemeTokenColors>): ThemeTokenColors {
  const tokens: ThemeTokenColors = { ...THEME_COLORS[base] };
  for (const [name, names] of Object.entries(followers)) if (colors[name]) for (const follower of names) delete tokens[follower];
  return completeThemeTokens({ ...tokens, ...Object.fromEntries(Object.entries(colors).filter(([name]) => tokenNames.has(name))) });
}

export function applyOwnTheme(root: HTMLElement, base: AppThemePalette, colors: Readonly<ThemeTokenColors>): void {
  applyThemePalette(root, base);
  if (Object.keys(colors).length) setThemeTokens(root, ownThemeTokens(base, colors));
}
