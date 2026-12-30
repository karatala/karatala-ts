# @karatala/karatala-ts

## Purpose

- Own the shared non-UI logic for KoMandir, Rachana, Shravanam and future consumers as one package with one import path per module.

## Ownership

- Each folder in `src/` is one module with its own AGENTS.md and README.md. Tests for a module are in `tests/<module>/`.
- `package.json` exports lists every public import path. Applications import only paths from that list, for example `@karatala/karatala-ts/date-format`.
- UI packages (`ui-komandir`, `ui-rachana`, `ui-bootstrap`, `ui-theme`) stay separate because they need Svelte, CSS or Monaco.

## Local Contracts

- `sideEffects` is false. Importing any path must not start services, request permissions, register listeners or perform I/O, so bundlers keep only the code that an application imports.
- Web updates are shelved. The `web-updater` module, its tests and the application files of Rachana and Shravanam are only on the branch `shelved/web-updates` (see `shelved/web-updates/README.md` there). Do not bring it back before an update has a signature made with a key that is kept outside GitHub. `releaseAssetName` moved to `format`.
- A module must not import Svelte, CSS or another module's internal files. Host-specific code (Bun, node:zlib, bun:ffi) has its own import path and is never reached from a portable path.
- Add a new module as a new `src/<module>/` folder with an exports entry, AGENTS.md, README.md and tests. Do not create a new package for non-UI logic.

## Verification

- `bun test ./tests` from this folder runs all module tests. `bun run check` type-checks all modules.

## Child DOX Index

- `src/date-format/AGENTS.md`: common date and time pattern variables and rendering.
- `src/format/AGENTS.md`: size and duration text.
- `src/atomic-write/AGENTS.md`: safe replacement of one file.
- `src/zip/AGENTS.md`: checked ZIP reader and writer with caller limits and path rule.
- `src/android-launch-screen/AGENTS.md`: empty black start screen for Capacitor Android (Node preparation only).
- `src/app-data-folder/AGENTS.md`: data folder chosen by the person: marker, verified writes, Move, Merge, Back up, settings.json and the Android and iOS source templates.
- `src/encryption/AGENTS.md`: password-based encryption of application data with Web Crypto only; key file, recovery key and data formats.
- `src/process/AGENTS.md`: helper programs with hidden console, limits and process tree stop.
- `src/system-open/AGENTS.md`: open files, folders and links with the system association; reveal in the file manager.
- `src/file-dialog/AGENTS.md`: system folder and file chooser without PowerShell; Windows part needs Bun.
- `src/desktop-window/AGENTS.md`: window bounds, tray icon and file drags from other programs on @webviewjs/webview.
- `src/localization/AGENTS.md`: English-text keys, placeholders, catalog loading and language choice.
- `src/preferences/AGENTS.md`: typed settings with check, default and subscription.
- `src/dom-input/AGENTS.md`: pointer focus, hover owner and native context menu suppression.
- `src/toolbar-cells/AGENTS.md`: placement of toolbar items in cells.
- `src/control-surface/AGENTS.md`: core for hardware control surfaces: format 2 Surface and Zone readers, host interface and runtime.
- `src/browser-files/AGENTS.md`: browser picker and drop capture.
- `src/offline-shell/AGENTS.md`: production and development shell worker generation.
