# File dialog

## Purpose

- Own the system chooser for folders and files without PowerShell.

## Ownership

- `index.ts` (portable): request validation, the helper process protocol (`chooseWithHelper`, `readFileDialogJson`) and macOS/Linux choosers through osascript, zenity or kdialog (`chooseWithSystemTool`).
- `windows.ts` (Bun on Windows only, import path `file-dialog/windows`): the Explorer chooser (IFileOpenDialog) through bun:ffi, with file type filters and several files. `runFileDialogHelper` is the helper process entry. Source: KoMandir `src/windows/file-dialog.ts`, extended with filters and multiple selection.
- Applications own the helper command (for example `[process.execPath, "--file-dialog-helper"]`), the helper argument in their entry point, titles and filters.

## Local Contracts

- The Windows chooser runs in a helper process because the modal dialog blocks its thread. The helper console is hidden. At most two choosers are open.
- The result is always a list of absolute paths. Cancel gives an empty list. An `AbortSignal` closes the chooser, for example when the application ends; the call then fails.
- Filter extensions have no dot or wildcard, for example `sf2`. "All files" is added after the filters.

## Verification

- `bun test tests/file-dialog` from packages/karatala-ts. On Windows it prepares real COM choosers without showing them and checks options, filters, results and release of interfaces with a mocked bun:ffi.

## Child DOX Index

- No child scopes.