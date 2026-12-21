# Application theme

```ts
import { SHARED_THEME_COLORS, appThemeVariables, resolveAppTheme, systemThemeLight } from "@karatala/karatala-ts/app-theme";

const name = resolveAppTheme("system", systemThemeLight(window)); // "light" or "own"
if (name !== "own") for (const [key, color] of Object.entries(appThemeVariables(SHARED_THEME_COLORS[name]))) document.documentElement.style.setProperty(key, color);
```

Every application shows the same four choices: Auto, its own theme, Dark and Light. License: [LICENSE](../../LICENSE).
