// The one color token set of all applications (user decision 2026-12-22): 25 tokens and 12 named colors with the same names in every theme; only the values differ.
// Fields have no hover token: they do not react to the pointer. Danger has no hover token: every danger button moves and keeps its fill.
import savedColors from "./theme-colors.json";
import { mixThemeColors } from "./mix-colors";

export type AppThemePalette = "light" | "dark" | "rachana" | "shravanam" | "komandir";
export type ThemeTokenColors = Record<string, string>;

/** The colors of every theme. The demo page /theme-tokens writes this file. */
export const THEME_COLORS: Readonly<Record<AppThemePalette, Readonly<ThemeTokenColors>>> = savedColors;

/** Adds the tokens that follow a base color (hover, pressed, focus, selection, muted text and edge) where the theme does not set them itself. */
export function completeThemeTokens(colors: Readonly<ThemeTokenColors>): ThemeTokenColors {
  return {
    muted: mixThemeColors(colors.background!, colors.text!, 65), edge: mixThemeColors(colors.background!, colors.text!, 35), focus: colors.accent!,
    "neutral-hover": mixThemeColors(colors.neutral!, colors["on-neutral"]!, 12), "neutral-pressed": mixThemeColors(colors.neutral!, "#000000", 20),
    "accent-hover": mixThemeColors(colors.accent!, "#ffffff", 16), "accent-pressed": mixThemeColors(colors.accent!, "#000000", 16),
    selection: colors.accent!, "on-selection": colors["on-accent"]!, ...colors,
  };
}

/** The old names that the controls still read, each with the one token that replaces it. The list goes away when the controls read the token names themselves. */
const replacedNames: Record<string, string[]> = {
  background: ["--ui-surface", "--ui-canvas", "--theme-background", "--theme-workbench-background"],
  surface: ["--ui-shell-surface", "--ui-subtle-surface", "--ui-segment-group-surface", "--theme-panels"],
  popup: ["--ui-menu-surface", "--theme-workbench-surface"],
  field: ["--karatala-color-popup-field", "--ui-field-surface", "--theme-workbench-input"],
  text: ["--karatala-color-field-text", "--karatala-color-popup-text", "--ui-text", "--ui-text-bright", "--ui-control-text", "--ui-menu-text", "--ui-notice-text", "--ui-error-text", "--theme-text", "--theme-workbench-foreground"],
  muted: ["--ui-text-muted", "--theme-workbench-muted"],
  focus: ["--ui-accent", "--ui-secondary"],
  neutral: ["--karatala-color-control", "--karatala-color-tool", "--karatala-color-segment", "--karatala-color-segment-rest", "--karatala-button-surface", "--ui-control-surface", "--ui-segment-surface", "--theme-workbench-raised"],
  "on-neutral": ["--karatala-button-text", "--ui-control-hover-text"],
  "neutral-hover": ["--karatala-color-control-hover", "--karatala-color-segment-hover", "--ui-control-hover", "--ui-segment-hover", "--theme-workbench-hover"],
  accent: ["--karatala-button-accent", "--karatala-color-segment-active", "--ui-accent-fill", "--ui-primary-fill", "--ui-segment-active", "--theme-accent", "--theme-workbench-accent"],
  "on-accent": ["--karatala-button-on-accent", "--ui-on-accent"],
  "accent-hover": ["--karatala-color-segment-active-hover", "--ui-accent-fill-hover", "--ui-primary-hover-fill", "--ui-segment-active-hover"],
  danger: ["--ui-close", "--ui-danger-fill", "--ui-error-icon", "--delete"],
  disabled: ["--karatala-button-disabled-surface"],
  "on-disabled": ["--karatala-button-disabled-text"],
  selection: ["--ui-selected-surface", "--ui-table-selected-surface", "--theme-list-selection-background"],
  "on-selection": ["--ui-table-selected-text", "--theme-list-selection-foreground"],
  yellow: ["--ui-favorite"],
  success: ["--ui-success"], warning: ["--ui-warning"], info: ["--ui-info", "--ui-notice-icon"],
};

const tokenNames = new Set(Object.keys(completeThemeTokens(THEME_COLORS.dark)));
/** Sets the tokens on a root element. @karatala/ui-theme/tokens.css needs the data-karatala-tokens attribute. Unknown names and values that are not #rrggbb are ignored. */
export function setThemeTokens(root: HTMLElement, tokens: Readonly<Record<string, unknown>>) {
  for (const [name, color] of Object.entries(tokens)) if (tokenNames.has(name) && typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) root.style.setProperty(`--karatala-color-${name}`, color);
  if (root.hasAttribute("data-karatala-tokens")) return;
  root.setAttribute("data-karatala-tokens", "");
  for (const [name, oldNames] of Object.entries(replacedNames)) for (const oldName of oldNames) root.style.setProperty(oldName, `var(--karatala-color-${name})`);
}

/** Shows a theme in an application: the tokens, the light or dark mode and the shared button rules. The application only decides which theme is active. */
export function applyThemePalette(root: HTMLElement, palette: AppThemePalette) {
  const mode = palette === "light" ? "light" : "dark";
  root.dataset.uiTheme = mode;
  root.style.colorScheme = mode;
  root.setAttribute("data-karatala-buttons", "");
  root.toggleAttribute("data-karatala-roles", palette === "light" || palette === "dark");
  setThemeTokens(root, completeThemeTokens(THEME_COLORS[palette]));
}
