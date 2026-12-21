/** The theme choice of every application: its own theme, the shared dark and light themes, or Auto (light when the system is light, otherwise the own theme). */
export type AppThemeChoice = "system" | "own" | "dark" | "light";
export type AppThemeName = "own" | "dark" | "light";
export type AppThemeMode = "dark" | "light";
export const APP_THEME_CHOICES: readonly AppThemeChoice[] = ["system", "own", "dark", "light"];

/** Source colors of a theme. Applications map them to their own tokens; they never read the shared --karatala-color-* roles back. */
export interface AppThemeColors {
  accent: string;
  onAccent: string;
  /** Main window background. */
  background: string;
  /** Sidebars, headers and other shell areas. */
  panels: string;
  text: string;
  field: string;
  fieldText: string;
  popup: string;
  popupText: string;
  button: string;
  buttonText: string;
  disabled: string;
  disabledText: string;
}

/** The shared dark and light themes. The colors match ui-theme presets.json "komandir/dark" and "komandir/light"; panels is the shell color between background and field. */
export const SHARED_THEME_COLORS: Readonly<Record<AppThemeMode, Readonly<AppThemeColors>>> = {
  dark: { accent: "#0a84ff", onAccent: "#ffffff", background: "#323232", panels: "#282828", text: "#e5e5e5", field: "#1e1e1e", fieldText: "#e5e5e5", popup: "#3b3b3b", popupText: "#e5e5e5", button: "#535353", buttonText: "#e5e5e5", disabled: "#535353", disabledText: "#e5e5e5" },
  light: { accent: "#007aff", onAccent: "#ffffff", background: "#ececec", panels: "#dcdcdc", text: "#262626", field: "#ffffff", fieldText: "#262626", popup: "#ececec", popupText: "#262626", button: "#8c8c8c", buttonText: "#ffffff", disabled: "#d2d2d2", disabledText: "#8a8a8a" },
};

/** CSS custom properties for the colors, for example --app-theme-on-accent. The application CSS maps them to its own tokens. */
export function appThemeVariables(colors: Readonly<AppThemeColors>, prefix = "--app-theme"): Record<string, string> {
  return Object.fromEntries(Object.entries(colors).map(([key, color]) => [`${prefix}-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, color]));
}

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
