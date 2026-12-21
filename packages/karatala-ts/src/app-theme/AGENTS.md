# Application theme

## Purpose

- Own the theme choice that all applications share: Auto, the application's own theme, the shared Dark theme and the shared Light theme (user decision 2026-12-21).

## Ownership

- `index.ts` has the choice type, the shared dark and light source colors, Auto resolution, labels, CSS variable names and the system light/dark watcher. Applications own their own theme colors, persistence, the settings control and the mapping of the source colors to their tokens.

## Local Contracts

- The shared colors match ui-theme presets.json "komandir/dark" and "komandir/light". When one changes, change the other.
- Auto gives Light when the system is light, otherwise the own theme.
- Applications map --app-theme-* to their own tokens. Never map them to --karatala-color-* roles directly: the ui-theme adapters derive those roles from the application tokens.
- No DOM access on import. The module does not store anything.

## Verification

- `bun test tests/app-theme` from packages/karatala-ts.

## Child DOX Index

- No child scopes.
