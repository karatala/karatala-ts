// Token colors that the user set for the shared Dark and Light themes on the demo page /theme-tokens.
// The page writes this file; appThemeRoles puts these values over the derived roles, so every application uses them.
// Keys are CSS custom properties (shared roles such as --karatala-color-control, or application tokens such as --ui-segment-surface); values are #rrggbb.
export const SHARED_THEME_TOKENS: Readonly<Record<"dark" | "light", Readonly<Record<string, string>>>> = {
  "dark": {},
  "light": {
    "--karatala-color-segment-rest": "#acaba1"
  }
};
