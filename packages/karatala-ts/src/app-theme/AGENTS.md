# Application theme

## Purpose

- Own the theme choice that all applications share: Auto, the application's own theme, the shared Dark theme and the shared Light theme (user decision 2026-12-21).

## Ownership

- `index.ts` has the choice type, the shared dark and light source colors, the shared roles made from them (appThemeRoles, mixThemeColors), Auto resolution, labels, CSS variable names and the system light/dark watcher. Applications own their own theme colors, persistence, the settings control and the mapping of the source colors to their tokens.

## Local Contracts

- The shared colors match ui-theme presets.json "komandir/dark" and "komandir/light". When one changes, change the other.
- Auto gives Light when the system is light, otherwise the own theme.
- appThemeRoles(colors, mode) makes the full set of shared roles (--karatala-color-* and --karatala-button-*) for Dark and Light from the source colors, with plain #rrggbb values (user decision 2026-12-21). Every application sets this set on its root element together with the data-karatala-roles attribute when Dark or Light is active, and removes both for its own theme. Then the derived colors (control, hover, edge, muted text, segments, button roles) are the same in all applications. ui-rachana legacy.css maps the Rachana --ui-* tokens to these roles under data-karatala-roles; KoMandir and Haribol take their workbench raised, hover and muted colors from them. Table, tab, editor and selection colors stay with each application.
- theme-colors.json holds the colors of the five themes (light, dark, rachana, shravanam, komandir) with the same token names: 25 tokens and 12 named colors. The user edits it on the demo page /theme-tokens; do not change a color without a user request. theme-tokens.ts owns the set: completeThemeTokens adds hover, pressed, focus, selection, muted and edge where a theme does not set them, setThemeTokens puts the tokens on a root and points the old names (--karatala-color-control, --ui-*, --theme-workbench-*) at them, and applyThemePalette shows a whole theme (tokens, mode, data-ui-theme, data-karatala-buttons). An application calls only applyThemePalette and imports @karatala/ui-theme/tokens.css. KoMandir, Rachana, Shravanam and Haribol all use applyThemePalette (2026-12-23); only the demo page /theme-matrix still uses appThemeRoles.
- shared-tokens.ts holds older token colors for appThemeRoles. Remove both when every application uses applyThemePalette. appThemeRoles = derivedThemeRoles plus these colors; keys may also be application tokens such as --ui-segment-surface, which applications set inline with the roles.
- SHARED_NAMED_COLORS gives the named colors red, orange, yellow, green, mint, teal, cyan, blue, indigo, purple, pink and brown (macOS 15 system colors) as --karatala-color-<name> roles for each mode. Use them for fills that are colored by kind, such as the selected timeline filter buttons, with white text and icons on them (user request 2026-12-21).
- Own themes keep their own tokens; the ui-theme adapters derive the roles from them.
- No DOM access on import. The module does not store anything.

## Verification

- `bun test tests/app-theme` from packages/karatala-ts.

## Child DOX Index

- No child scopes.
