// Names, groups and notes of the shared token set for /theme-tokens. The colors and the function that applies them are in @karatala/karatala-ts/app-theme (theme-tokens.ts, theme-colors.json).
import type { AppThemePalette } from "@karatala/karatala-ts/app-theme";

export const tokenThemes = ["light", "dark", "original", "shravanam", "komandir"] as const;
/** The demo calls the own Rachana theme "original", as in the other theme pages. */
export type TokenTheme = typeof tokenThemes[number];
export function appPalette(theme: TokenTheme): AppThemePalette { return theme === "original" ? "rachana" : theme; }

export const tokenGroups: { title: string; tokens: { name: string; note: string }[] }[] = [
  { title: "Surfaces", tokens: [{ name: "background", note: "Window background" }, { name: "surface", note: "Side panels, cards and list rows" }, { name: "popup", note: "Popups and menus" }, { name: "field", note: "Text, number and select fields, slider track" }] },
  { title: "Text and lines", tokens: [{ name: "text", note: "Normal text, also in fields and popups" }, { name: "muted", note: "Secondary text and inactive icons" }, { name: "edge", note: "Focus line and the edge under a raised button" }, { name: "focus", note: "Focus mark and accent text without a fill" }] },
  { title: "Neutral fill", tokens: [{ name: "neutral", note: "Buttons, inactive segments, tools, time badges" }, { name: "on-neutral", note: "Text and icons on the neutral fill" }, { name: "neutral-hover", note: "Neutral surface on hover, when the control does not move" }, { name: "neutral-pressed", note: "Neutral surface while pressed" }] },
  { title: "Accent fill", tokens: [{ name: "accent", note: "Primary button, selected segment, checked mark" }, { name: "on-accent", note: "Text and icons on the accent fill" }, { name: "accent-hover", note: "Accent surface on hover, when the control does not move" }, { name: "accent-pressed", note: "Accent surface while pressed" }] },
  { title: "Danger fill", tokens: [{ name: "danger", note: "Delete button, close cross, error icons" }, { name: "on-danger", note: "Text and icons on the danger fill" }, { name: "danger-text", note: "Error text on a window, panel or popup" }] },
  { title: "Other", tokens: [{ name: "disabled", note: "Disabled button fill" }, { name: "on-disabled", note: "Text on the disabled fill" }, { name: "selection", note: "Selected table or list row" }, { name: "on-selection", note: "Text on the selected row" }, { name: "success", note: "Success message" }, { name: "warning", note: "Warning message" }, { name: "info", note: "Information message" }] },
  { title: "Named colors", tokens: ["red", "orange", "yellow", "green", "mint", "teal", "cyan", "blue", "indigo", "purple", "pink", "brown"].map(name => ({ name, note: name === "yellow" ? "Named color, also the favorite star" : "Named color for things that are colored by kind" })) },
];
