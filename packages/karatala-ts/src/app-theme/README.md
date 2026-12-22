# Application theme

```ts
import { APP_THEME_ROLES_ATTRIBUTE, SHARED_THEME_COLORS, appThemeRoles, appThemeVariables, resolveAppTheme, systemThemeLight } from "@karatala/karatala-ts/app-theme";

const name = resolveAppTheme("system", systemThemeLight(window)); // "light" or "own"
if (name !== "own") for (const [key, color] of Object.entries(appThemeVariables(SHARED_THEME_COLORS[name]))) document.documentElement.style.setProperty(key, color);
// The shared roles make hover, edge, muted text and segments the same in all applications.
if (name !== "own") for (const [key, color] of Object.entries(appThemeRoles(SHARED_THEME_COLORS[name], name))) document.documentElement.style.setProperty(key, color);
document.documentElement.toggleAttribute(APP_THEME_ROLES_ATTRIBUTE, name !== "own");
```

Every application shows the same four choices: Auto, its own theme, Dark and Light. License: [LICENSE](../../LICENSE).
