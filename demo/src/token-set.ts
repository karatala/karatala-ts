// Theme names of the demo pages. The colors, their groups and notes are in @karatala/karatala-ts/app-theme.
import type { AppThemePalette } from "@karatala/karatala-ts/app-theme";

export const tokenThemes = ["light", "dark", "original", "shravanam", "komandir"] as const;
/** The demo calls the own Rachana theme "original", as in the other theme pages. */
export type TokenTheme = typeof tokenThemes[number];
export function appPalette(theme: TokenTheme): AppThemePalette { return theme === "original" ? "rachana" : theme; }
