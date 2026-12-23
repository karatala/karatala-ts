export { mixThemeColors } from "./mix-colors";
export { THEME_COLORS, applyThemePalette, completeThemeTokens, setThemeTokens, type AppThemePalette, type ThemeTokenColors } from "./theme-tokens";

/** The theme choice of every application: its own theme, the shared dark and light themes, or Auto (light when the system is light, otherwise the own theme). */
export type AppThemeChoice = "system" | "own" | "dark" | "light";
export type AppThemeName = "own" | "dark" | "light";
export type AppThemeMode = "dark" | "light";
export const APP_THEME_CHOICES: readonly AppThemeChoice[] = ["system", "own", "dark", "light"];

export function parseAppThemeChoice(value: unknown): AppThemeChoice | undefined {
  return APP_THEME_CHOICES.includes(value as AppThemeChoice) ? value as AppThemeChoice : undefined;
}

/** Auto gives the light theme when the system is light, otherwise the own theme. */
export function resolveAppTheme(choice: AppThemeChoice, systemLight: boolean): AppThemeName {
  return choice === "system" ? systemLight ? "light" : "own" : choice;
}

export function appThemeMode(name: AppThemeName, ownMode: AppThemeMode = "dark"): AppThemeMode {
  return name === "own" ? ownMode : name;
}

/** Visible name of a choice. ownName is the application theme name, for example "Shravanam". */
export function appThemeLabel(choice: AppThemeChoice, ownName: string, russian: boolean): string {
  if (choice === "own") return ownName;
  const labels: Record<Exclude<AppThemeChoice, "own">, [string, string]> = { system: ["Auto", "Авто"], dark: ["Dark", "Тёмная"], light: ["Light", "Светлая"] };
  return labels[choice][russian ? 1 : 0];
}

/** Calls the listener when the system light or dark setting changes. Returns the function that stops it. */
export function watchSystemTheme(view: Window, listener: (systemLight: boolean) => void): () => void {
  const query = view.matchMedia("(prefers-color-scheme: light)"), change = () => listener(query.matches);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export function systemThemeLight(view: Window): boolean {
  return view.matchMedia("(prefers-color-scheme: light)").matches;
}
