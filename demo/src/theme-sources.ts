// Source colors of the own themes (Rachana, Shravanam, KoMandir) in the app-theme form, so /theme-tokens can show every theme in every column.
// A column without a native palette for a theme takes the shared roles made from these colors (appThemeRoles), the same way as the shared Dark and Light themes.
// Values come from theme-preview.ts rachanaPalettes and palettes.json "komandir"; mixed colors are rounded to #rrggbb.
import { mixThemeColors, type AppThemeColors } from "@karatala/karatala-ts/app-theme";

const rachanaButton = mixThemeColors("#20222a", "#d8dbe3", 20);
const shravanamButton = mixThemeColors("#2b2926", "#e6e1d8", 10);

export const ownThemeSources: Readonly<Record<"original" | "shravanam" | "komandir", AppThemeColors>> = {
  original: { accent: "#4e7aff", onAccent: "#ffffff", background: "#20222a", panels: "#171920", text: "#d8dbe3", field: mixThemeColors("#171920", "#000000", 20), fieldText: "#d8dbe3", popup: mixThemeColors("#20222a", "#d8dbe3", 7), popupText: "#d8dbe3", button: rachanaButton, buttonText: "#d8dbe3", disabled: rachanaButton, disabledText: mixThemeColors("#20222a", "#d8dbe3", 50), danger: "#ff453a" },
  shravanam: { accent: "#8461af", onAccent: "#160f20", background: "#000000", panels: "#000000", text: "#e6e1d8", field: "#2b2926", fieldText: "#e6e1d8", popup: "#242321", popupText: "#e6e1d8", button: shravanamButton, buttonText: "#e6e1d8", disabled: shravanamButton, disabledText: "#aaa69d", danger: "#ff453a" },
  komandir: { accent: "#f74a2b", onAccent: "#ffffff", background: "#181818", panels: "#222222", text: "#ffffff", field: "#080808", fieldText: "#ffffff", popup: "#222222", popupText: "#ffffff", button: "#303030", buttonText: "#ffffff", disabled: "#303030", disabledText: "#aaaaaa", danger: "#ef7272" },
};

/** The source colors for a column that has no native palette for this theme, or undefined. */
export function crossThemeSource(palette: string): AppThemeColors | undefined {
  return palette in ownThemeSources ? ownThemeSources[palette as keyof typeof ownThemeSources] : undefined;
}
