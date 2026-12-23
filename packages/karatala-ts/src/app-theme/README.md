# Application theme

```ts
import "@karatala/ui-theme/tokens.css";
import { applyThemePalette, resolveAppTheme, systemThemeLight } from "@karatala/karatala-ts/app-theme";

// Auto: "light" when the system is light, otherwise the theme of this application.
applyThemePalette(document.documentElement, resolveAppTheme("system", systemThemeLight(window), "shravanam"));
```

Styles read the colors as `var(--karatala-color-<token>)`. `theme-colors.json` has the token names and the colors of every theme.

Every application shows all five themes (KoMandir, Rachana, Shravanam, Dark and Light). Rachana, Shravanam and Haribol also have Auto. License: [LICENSE](../../LICENSE).
