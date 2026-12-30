# DOM input

## Purpose

- Own the unchanged M01 helpers extracted from Rachana and Shravanam.

## Ownership

- `src/pointer-focus.ts` releases pointer focus on the target window's next frame.
- `src/hover-input.ts` owns document hover listeners and returns their disposer.
- `src/pointer-drag.ts` follows one pressed pointer for toolbar editing: the movement threshold, Escape and other cancels, and the click after a drag. The application finds the drop target and draws the dragged copy.
- `src/context-menu.ts` stops the browser or WebView page menu outside editable text and returns its disposer. Applications show their own menus from their own contextmenu handlers.
- `src/text-edit.ts` owns the TextEditMenu logic: `textEditTarget` keeps the field and its selection when the menu opens, `textEditActions` tells which of Cut, Copy, Paste and Select all are available (never Cut or Copy in password fields, no change in read-only fields), `runTextEdit` runs one action through the asynchronous clipboard and inserts text with `insertText` so the field keeps its undo history. `@karatala/ui/UiTextEditMenu.svelte` shows these actions. Tests: `../../tests/dom-input/text-edit.test.ts`.
- A number field has no readable selection, so Copy takes its whole value and Cut is not available. An answer of the clipboard that comes after the focus moved to another field is not inserted.
- `../../tests/dom-input/hover-input.test.ts` preserves the existing Rachana DOM checks. `README.md` records provenance and limitations.

## Local Contracts

- Preserve event timing, the ambient HTMLElement check and the previous hover attribute on disposal.
- Use one hover owner per document. The caller installs and disposes it; importing the package does nothing.
- Do not add app shortcut rules, UI styles or unconditional KoMandir focus release.
- Runtime code has no dependencies. Bun and happy-dom are test tools only.

## Verification

- When authorized, run `bun test tests/dom-input` from packages/karatala-ts after its test dependencies are available. The lockfile retains the source consumer's exact dependency resolutions.
- Package tests do not prove native touch/pen, WebView, iframe focus or consumer integration.

## Child DOX Index

- No child scopes.
