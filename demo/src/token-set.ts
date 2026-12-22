// The proposed token set without duplicates (user decision 2026-12-22), used only by /theme-tokens. Every theme has the same names; only the values differ.
// Fields have no hover token, and control-hover is gone: every neutral surface that does not move takes neutral-hover.
import { SHARED_NAMED_COLORS, SHARED_THEME_COLORS, mixThemeColors, type AppThemeMode } from "@karatala/karatala-ts/app-theme";
import { ownThemeSources } from "./theme-sources";
import "./token-set.css";

export const tokenThemes = ["light", "dark", "original", "shravanam", "komandir"] as const;
export type TokenTheme = typeof tokenThemes[number];
export type ThemeTokenColors = Record<string, string>;

export const tokenGroups: { title: string; tokens: { name: string; note: string }[] }[] = [
  { title: "Surfaces", tokens: [{ name: "background", note: "Window background" }, { name: "surface", note: "Side panels, cards and list rows" }, { name: "popup", note: "Popups and menus" }, { name: "field", note: "Text, number and select fields, slider track" }] },
  { title: "Text and lines", tokens: [{ name: "text", note: "Normal text, also in fields and popups" }, { name: "muted", note: "Secondary text and inactive icons" }, { name: "edge", note: "Focus line and the edge under a raised button" }, { name: "focus", note: "Focus mark and accent text without a fill" }] },
  { title: "Neutral fill", tokens: [{ name: "neutral", note: "Buttons, inactive segments, tools, time badges" }, { name: "on-neutral", note: "Text and icons on the neutral fill" }, { name: "neutral-hover", note: "Neutral surface on hover, when the control does not move" }, { name: "neutral-pressed", note: "Neutral surface while pressed" }] },
  { title: "Accent fill", tokens: [{ name: "accent", note: "Primary button, selected segment, checked mark" }, { name: "on-accent", note: "Text and icons on the accent fill" }, { name: "accent-hover", note: "Accent surface on hover, when the control does not move" }, { name: "accent-pressed", note: "Accent surface while pressed" }] },
  { title: "Danger fill", tokens: [{ name: "danger", note: "Delete button, close cross, errors" }, { name: "on-danger", note: "Text and icons on the danger fill" }] },
  { title: "Other", tokens: [{ name: "disabled", note: "Disabled button fill" }, { name: "on-disabled", note: "Text on the disabled fill" }, { name: "selection", note: "Selected table or list row" }, { name: "on-selection", note: "Text on the selected row" }, { name: "success", note: "Success message" }, { name: "warning", note: "Warning message" }, { name: "info", note: "Information message" }] },
  { title: "Named colors", tokens: Object.keys(SHARED_NAMED_COLORS.dark).map(name => ({ name, note: name === "yellow" ? "Named color, also the favorite star" : "Named color for things that are colored by kind" })) },
];

/** Values that differ from the common formula. They keep the reviewed look of the own themes. */
const themeDifferences: Partial<Record<TokenTheme, ThemeTokenColors>> = {
  original: { popup: "#292b33", muted: mixThemeColors("#20222a", "#d8dbe3", 75), focus: mixThemeColors("#4e7aff", "#d8dbe3", 28), disabled: "#26272b", "on-disabled": "#45474f" },
  shravanam: { surface: "#242321", muted: "#aaa69d", focus: "#c4abe8", disabled: "#121212", "on-disabled": "#686868" },
  komandir: { neutral: "#3d3d3d", muted: "#aaaaaa" },
};

/** All tokens of a theme. Hover, pressed, focus and selection follow their base color until they have their own edit. */
export function themeTokens(theme: TokenTheme, edits: ThemeTokenColors = {}): ThemeTokenColors {
  const mode: AppThemeMode = theme === "light" ? "light" : "dark";
  const colors = theme === "light" || theme === "dark" ? SHARED_THEME_COLORS[theme] : ownThemeSources[theme];
  const base: ThemeTokenColors = {
    background: colors.background, surface: colors.panels, popup: colors.popup, field: colors.field, text: colors.text, neutral: colors.button, "on-neutral": colors.buttonText, accent: colors.accent, "on-accent": colors.buttonText,
    danger: colors.danger, "on-danger": colors.buttonText, disabled: colors.disabled, "on-disabled": colors.disabledText, success: "#3fb46b", warning: "#e8a33d", info: "#3d8bff", ...SHARED_NAMED_COLORS[mode], ...themeDifferences[theme], ...edits,
  };
  return {
    muted: mixThemeColors(base.background!, base.text!, 65), edge: mixThemeColors(base.background!, base.text!, 35), focus: base.accent!,
    "neutral-hover": mixThemeColors(base.neutral!, base["on-neutral"]!, 12), "neutral-pressed": mixThemeColors(base.neutral!, "#000000", 20),
    "accent-hover": mixThemeColors(base.accent!, "#ffffff", 16), "accent-pressed": mixThemeColors(base.accent!, "#000000", 16),
    selection: base.accent!, "on-selection": base["on-accent"]!, ...base,
  };
}

/** The old names that the controls still read, each with the one token that replaces it. The list goes away when the controls read the new names. */
const replacedNames: Record<string, string[]> = {
  background: ["--ui-surface", "--theme-background", "--theme-workbench-background"],
  surface: ["--ui-shell-surface", "--ui-subtle-surface", "--ui-segment-group-surface", "--theme-panels"],
  popup: ["--ui-menu-surface", "--theme-workbench-surface"],
  field: ["--karatala-color-popup-field", "--ui-field-surface", "--theme-workbench-input"],
  text: ["--karatala-color-field-text", "--karatala-color-popup-text", "--ui-text", "--ui-text-bright", "--ui-control-text", "--ui-menu-text", "--ui-notice-text", "--ui-error-text", "--theme-text", "--theme-workbench-foreground"],
  muted: ["--ui-text-muted", "--theme-workbench-muted"],
  focus: ["--ui-accent"],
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

const tokenNames = new Set(tokenGroups.flatMap(group => group.tokens.map(token => token.name)));
/** Sets the tokens on the root of a column. The first call also points the old names at them. */
export function applyTokenSet(root: HTMLElement, tokens: Record<string, unknown>) {
  for (const [name, color] of Object.entries(tokens)) if (tokenNames.has(name) && typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) root.style.setProperty(`--karatala-color-${name}`, color);
  if (root.hasAttribute("data-token-set")) return;
  root.setAttribute("data-token-set", "");
  for (const [name, oldNames] of Object.entries(replacedNames)) for (const oldName of oldNames) root.style.setProperty(oldName, `var(--karatala-color-${name})`);
}
