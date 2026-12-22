import { SHARED_THEME_TOKENS } from "./shared-tokens";
export { SHARED_THEME_TOKENS };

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
  /** Destructive buttons, errors and error banners. */
  danger: string;
}

/** The shared dark and light themes. The colors match ui-theme presets.json "komandir/dark" and "komandir/light"; panels is the shell color between background and field. */
export const SHARED_THEME_COLORS: Readonly<Record<AppThemeMode, Readonly<AppThemeColors>>> = {
  dark: { accent: "#0a84ff", onAccent: "#ffffff", background: "#323232", panels: "#282828", text: "#e5e5e5", field: "#1e1e1e", fieldText: "#e5e5e5", popup: "#3b3b3b", popupText: "#e5e5e5", button: "#535353", buttonText: "#e5e5e5", disabled: "#535353", disabledText: "#e5e5e5", danger: "#ff453a" },
  light: { accent: "#007aff", onAccent: "#ffffff", background: "#ececec", panels: "#dcdcdc", text: "#262626", field: "#ffffff", fieldText: "#262626", popup: "#ececec", popupText: "#262626", button: "#8c8c8c", buttonText: "#ffffff", disabled: "#d2d2d2", disabledText: "#8a8a8a", danger: "#ff3b30" },
};

/** CSS custom properties for the colors, for example --app-theme-on-accent. The application CSS maps them to its own tokens. */
export function appThemeVariables(colors: Readonly<AppThemeColors>, prefix = "--app-theme"): Record<string, string> {
  return Object.fromEntries(Object.entries(colors).map(([key, color]) => [`${prefix}-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`, color]));
}

/** Mixes two #rrggbb colors like CSS color-mix(in srgb, base, other percent%) and gives #rrggbb, so the roles can also be shown and edited as plain colors. */
export function mixThemeColors(base: string, other: string, percent: number): string {
  const channels = (color: string) => { if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error(`Theme color "${color}" is not a 6-digit hex color. Use the form #rrggbb, for example #262626.`); return [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16)); };
  const from = channels(base), to = channels(other);
  return `#${from.map((channel, idx) => Math.round(channel + ((to[idx] ?? channel) - channel) * percent / 100).toString(16).padStart(2, "0")).join("")}`;
}
/** Name of the root attribute that tells application styles to take their own tokens from the roles that appThemeRoles gives. */
export const APP_THEME_ROLES_ATTRIBUTE = "data-karatala-roles";

/**
 * The full set of shared component roles (--karatala-color-* and --karatala-button-*) for the shared Dark and Light themes, made from the source colors only.
 * Every application sets this set on its root element, so the derived colors (hover, edge, muted text, segments) are the same in all applications. Table, tab, editor and selection colors stay with each application.
 * The amounts match the approved KoMandir macOS 15 palettes: light control #ffffff with hover #f0f0f0, dark control #535353 with hover #636363; the light edge is #a7a7a7, next to the #a6a6a6 of the light presets.
 */
export function appThemeRoles(colors: Readonly<AppThemeColors>, mode: AppThemeMode): Record<string, string> {
  // The token colors that the user set on the demo page /theme-tokens win over the derived ones.
  return { ...derivedThemeRoles(colors, mode), ...SHARED_THEME_TOKENS[mode] };
}

/** Named colors of the shared themes (macOS 15 system colors), for things that are colored by kind, for example the timeline marker filter. Text and icons on them stay white. */
export const SHARED_NAMED_COLORS: Readonly<Record<AppThemeMode, Readonly<Record<string, string>>>> = {
  dark: { red: "#ff453a", orange: "#ff9f0a", yellow: "#ffd60a", green: "#30d158", mint: "#63e6e2", teal: "#40c8e0", cyan: "#64d2ff", blue: "#0a84ff", indigo: "#5e5ce6", purple: "#bf5af2", pink: "#ff375f", brown: "#ac8e68" },
  light: { red: "#ff3b30", orange: "#ff9500", yellow: "#ffcc00", green: "#34c759", mint: "#00c7be", teal: "#30b0c7", cyan: "#32ade6", blue: "#007aff", indigo: "#5856d6", purple: "#af52de", pink: "#ff2d55", brown: "#a2845e" },
};

/** The roles made from the source colors only, without the user token colors. The /theme-tokens page shows them as the defaults. */
export function derivedThemeRoles(colors: Readonly<AppThemeColors>, mode: AppThemeMode): Record<string, string> {
  const light = mode === "light";
  // A light control is white like a field; a dark control has the button fill.
  const control = light ? colors.field : colors.button;
  const role = (name: string) => `--karatala-color-${name}`;
  return {
    [role("background")]: colors.background,
    [role("surface")]: colors.panels,
    [role("text")]: colors.text,
    [role("muted")]: mixThemeColors(colors.background, colors.text, 65),
    [role("edge")]: mixThemeColors(colors.background, colors.text, 35),
    [role("accent")]: colors.accent,
    [role("on-accent")]: colors.onAccent,
    [role("focus")]: colors.accent,
    [role("control")]: control,
    [role("control-hover")]: mixThemeColors(control, colors.text, light ? 7 : 11),
    [role("tool")]: control,
    [role("field")]: colors.field,
    [role("field-text")]: colors.fieldText,
    [role("popup")]: colors.popup,
    [role("popup-text")]: colors.popupText,
    [role("popup-field")]: colors.field,
    [role("danger")]: colors.danger,
    [role("segment")]: colors.button,
    // The rest fill of an inactive segment: the button fill, softer (lighter in Light) so a row of segments does not look heavy. Only these themes set it; own themes keep the button fill.
    [role("segment-rest")]: light ? mixThemeColors(colors.button, colors.background, 20) : colors.button,
    [role("segment-hover")]: mixThemeColors(light ? mixThemeColors(colors.button, colors.background, 20) : colors.button, colors.buttonText, 12),
    [role("segment-active")]: colors.accent,
    [role("segment-active-hover")]: mixThemeColors(colors.accent, "#ffffff", 12),
    "--karatala-button-text": colors.buttonText,
    "--karatala-button-surface": colors.button,
    "--karatala-button-accent": colors.accent,
    "--karatala-button-on-accent": colors.onAccent,
    "--karatala-button-disabled-text": colors.disabledText,
    "--karatala-button-disabled-surface": colors.disabled,
    ...Object.fromEntries(Object.entries(SHARED_NAMED_COLORS[mode]).map(([name, color]) => [role(name), color])),
  };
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
