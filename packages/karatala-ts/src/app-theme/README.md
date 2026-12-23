# Application theme

```ts
import "@karatala/ui-theme/tokens.css";
import { applyThemePalette, resolveAppTheme, systemThemeLight } from "@karatala/karatala-ts/app-theme";

const name = resolveAppTheme("system", systemThemeLight(window)); // "light" or "own"
applyThemePalette(document.documentElement, name === "own" ? "shravanam" : name);
```

Styles read the colors as `var(--karatala-color-<token>)`. `theme-colors.json` has the token names and the colors of every theme.

Every application shows the same four choices: Auto, its own theme, Dark and Light. License: [LICENSE](../../LICENSE).
