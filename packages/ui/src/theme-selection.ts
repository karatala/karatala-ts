import type { AppThemePalette, AppThemeSelection, OwnTheme } from "@karatala/karatala-ts/app-theme";

/** True when the active colors differ from the saved own theme, or are not saved at all. */
export function themeChanged<Mode extends string>(selection: AppThemeSelection<Mode>, own: OwnTheme | undefined, modeFor: (palette: AppThemePalette) => Mode): boolean {
  const names = Object.keys(selection.colors);
  if (!own) return names.length > 0;
  return modeFor(own.base) !== selection.mode || names.length !== Object.keys(own.colors).length || names.some(name => selection.colors[name]?.toLowerCase() !== own.colors[name]);
}
