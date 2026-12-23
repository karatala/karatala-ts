// The one color token set of all applications (user decision 2026-12-22): 26 tokens and 12 named colors with the same names in every theme; only the values differ.
// Fields have no hover token: they do not react to the pointer. Danger has no hover token: every danger button moves and keeps its fill.
import savedColors from "./theme-colors.json";
import { mixThemeColors } from "./mix-colors";

export type AppThemePalette = "light" | "dark" | "rachana" | "shravanam" | "komandir";
export type ThemeTokenColors = Record<string, string>;

/** The colors of every theme. The demo page /theme-tokens writes this file. */
export const THEME_COLORS: Readonly<Record<AppThemePalette, Readonly<ThemeTokenColors>>> = savedColors;

function luminance(color: string) { const [red, green, blue] = [1, 3, 5].map(offset => { const channel = parseInt(color.slice(offset, offset + 2), 16) / 255; return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4; }); return .2126 * red! + .7152 * green! + .0722 * blue!; }
function contrast(first: string, second: string) { const values = [luminance(first), luminance(second)]; return (Math.max(...values) + .05) / (Math.min(...values) + .05); }
/** The danger color for text. The danger fill is often too dark or too bright to read as text, so this one moves toward white on dark surfaces and toward black on light ones until the contrast is 4.5 on every surface. */
function dangerText(colors: Readonly<ThemeTokenColors>) {
  const surfaces = [colors.background!, colors.surface!, colors.popup!], target = luminance(colors.text!) > luminance(colors.popup!) ? "#ffffff" : "#000000";
  for (let percent = 0; percent < 100; percent += 4) { const color = mixThemeColors(colors.danger!, target, percent); if (surfaces.every(surface => contrast(color, surface) >= 4.5)) return color; }
  return target;
}

/** Adds the tokens that follow a base color (hover, pressed, focus, selection, muted text, danger text and edge) where the theme does not set them itself. */
export function completeThemeTokens(colors: Readonly<ThemeTokenColors>): ThemeTokenColors {
  return {
    muted: mixThemeColors(colors.background!, colors.text!, 65), edge: mixThemeColors(colors.background!, colors.text!, 35), focus: colors.accent!,
    "neutral-hover": mixThemeColors(colors.neutral!, colors["on-neutral"]!, 12), "neutral-pressed": mixThemeColors(colors.neutral!, "#000000", 20),
    "accent-hover": mixThemeColors(colors.accent!, "#ffffff", 16), "accent-pressed": mixThemeColors(colors.accent!, "#000000", 16),
    selection: colors.accent!, "on-selection": colors["on-accent"]!, "danger-text": dangerText(colors), ...colors,
  };
}

const tokenNames = new Set(Object.keys(completeThemeTokens(THEME_COLORS.dark)));
/** Sets the tokens on a root element. @karatala/ui-theme/tokens.css needs the data-karatala-tokens attribute. Unknown names and values that are not #rrggbb are ignored. */
export function setThemeTokens(root: HTMLElement, tokens: Readonly<Record<string, unknown>>) {
  for (const [name, color] of Object.entries(tokens)) if (tokenNames.has(name) && typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) root.style.setProperty(`--karatala-color-${name}`, color);
  root.setAttribute("data-karatala-tokens", "");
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
