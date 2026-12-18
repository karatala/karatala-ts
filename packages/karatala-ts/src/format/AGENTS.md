# Format

## Purpose

- Own the common size and duration text for KoMandir, Rachana and Shravanam.

## Ownership

- `index.ts` has `formatBytes` (1024-based units B, KB, MB, GB, TB) and `formatDuration` (M:SS, MM:SS, H:MM:SS, optional tenths). It replaces local copies in KoMandir tables, Rachana `SoundfontFolderSettings.svelte` and `InstrumentBrowser.svelte`, and Shravanam `playback.ts`.
- `releaseAssetName` puts a release tag into a file name pattern with only safe characters. It came from the shelved web-updater core (2026-12-18); the Rachana release workflow uses it for the names of all release files.
- Applications own the translated unit captions and the locale.

## Local Contracts

- No dependencies and nothing happens on import. Invalid or negative input formats as zero.
- Bytes never have fraction digits. Larger units use `maximumFractionDigits` (default 2), which can be a function of the scaled value.

## Verification

- `bun test tests/format` from packages/karatala-ts.

## Child DOX Index

- No child scopes.