# Application theme

## Purpose

- Own the theme choice that all applications share: Auto and the five themes komandir, rachana, shravanam, dark and light. Every application offers all five (user request 2026-12-23).

## Ownership

- `index.ts` has the choice type, Auto resolution, labels and the system light/dark watcher, and exports the theme functions and colors of `theme-tokens.ts`. Applications own persistence, the settings control and the colors that only they have (table, tab, editor, notation).

## Local Contracts

- Auto gives Light when the system is light, otherwise the theme that belongs to the application (ownPalette of resolveAppTheme).
- theme-colors.json holds the colors of the five themes (light, dark, rachana, shravanam, komandir) with the same token names: 26 tokens and 12 named colors. The user edits it on the demo page /theme-tokens; do not change a color without a user request. theme-tokens.ts owns the set: completeThemeTokens adds hover, pressed, focus, selection, muted, danger-text and edge where a theme does not set them, setThemeTokens puts the tokens on a root, and applyThemePalette shows a whole theme (tokens, mode, data-ui-theme, data-karatala-buttons). An application calls only applyThemePalette and imports @karatala/ui-theme/tokens.css. KoMandir, Rachana, Shravanam, Haribol and the demo all use it (2026-12-23). The old color names were removed on 2026-12-23: controls and applications read only --karatala-color-<token>. Do not add an alias for a token.
- The named colors are red, orange, yellow, green, mint, teal, cyan, blue, indigo, purple, pink and brown (macOS 15 system colors). Use them for fills that are colored by kind, such as the selected timeline filter buttons, with white text and icons on them (user request 2026-12-21).
- setThemeTokens puts changed colors over a theme, for example the custom colors of the user in KoMandir and Rachana. data-karatala-roles marks the shared Dark and Light themes; Rachana styles use it to leave out the look that belongs to its own theme.
- own-themes.ts owns the themes of the user (2026-12-23). The active theme is one AppThemeSelection value (mode, changed colors, name of the last own theme) that the application keeps in its own settings, so the page starts without a flash. A saved theme is a copy of these colors in one ini file: the file name is the theme name, [Theme] has Base and [Colors] has token=#rrggbb. A color name with a dot (list.background) belongs to one application. The other applications keep such a color in the file and do not use it.
- ThemeFolder is the port for these files: createThemeFolder of node.ts (export ./app-theme/node) for Bun and Node hosts, and createStoredThemeFolder for storage entries where the page cannot write files (web and Android). Haribol writes the files from AHK.
- token-groups.ts has the groups and notes of the shared tokens in English and Russian.
- No DOM access on import. Only node.ts uses the file system.

## Verification

- `bun test tests/app-theme` from packages/karatala-ts.

## Child DOX Index

- No child scopes.
