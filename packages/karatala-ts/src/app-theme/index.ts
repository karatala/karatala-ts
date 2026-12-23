export { mixThemeColors } from "./mix-colors";
import type { AppThemePalette } from "./theme-tokens";
export * from "./own-themes";
export { THEME_TOKEN_GROUPS, type ThemeColorGroup, type ThemeColorItem } from "./token-groups";
export { THEME_COLORS, applyThemePalette, completeThemeTokens, setThemeTokens, type AppThemePalette, type ThemeTokenColors } from "./theme-tokens";

/** The theme choice of every application: one of the shared themes, or Auto (light when the system is light, otherwise the theme that belongs to the application). */
export type AppThemeChoice = "system" | AppThemePalette;
export type AppThemeMode = "dark" | "light";
export const APP_THEME_CHOICES: readonly AppThemeChoice[] = ["system", "komandir", "rachana", "shravanam", "dark", "light"];

export function parseAppThemeChoice(value: unknown): AppThemeChoice | undefined {
  return APP_THEME_CHOICES.includes(value as AppThemeChoice) ? value as AppThemeChoice : undefined;
}

/** Auto gives the light theme when the system is light, otherwise ownPalette, the theme that belongs to the application. */
export function resolveAppTheme(choice: AppThemeChoice, systemLight: boolean, ownPalette: AppThemePalette): AppThemePalette {
  return choice === "system" ? systemLight ? "light" : ownPalette : choice;
}

export function appThemeMode(palette: AppThemePalette): AppThemeMode {
  return palette === "light" ? "light" : "dark";
}

/** Visible name of a choice. */
export function appThemeLabel(choice: AppThemeChoice, russian: boolean): string {
  const labels: Record<AppThemeChoice, [string, string]> = { system: ["Auto", "Авто"], komandir: ["KoMandir", "KoMandir"], rachana: ["Rachana", "Rachana"], shravanam: ["Shravanam", "Shravanam"], dark: ["Dark", "Тёмная"], light: ["Light", "Светлая"] };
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
