# Desktop window

## Purpose

- Own the common parts of a desktop window host on `@webviewjs/webview`: window bounds, the application icon, the tray icon and file drags from other programs.

## Ownership

- `bounds.ts`: restores saved bounds inside an available monitor, and saves the bounds after a move or resize.
- `app-icon.ts`: the application icon in the macOS Dock or on a Linux or Windows window.
- `tray.ts`: icon, click and menu in the notification area.
- `file-drag.ts`: file drags from other programs to one window: order of events, path check, position and keys.
- Applications own the windows and their lifetime, the storage of bounds, the icon image, menu texts and translations, the decision to hide in the tray, the path rules, the events to the page and the diagnostic log.

## Local Contracts

- The module does not import `@webviewjs/webview`. Each file declares the small part of the native interface that it uses, so an application can use its own version.
- Native callbacks run while the native event pump holds Application. Call application code that can use a window or WebView only after `setImmediate`. `onReceived` is the only exception and is for the log.
- Bounds are physical pixels. A minimized or maximized window keeps its last normal bounds. Read the window state after the pause, not in the move event: the event can come before the window reports that it is maximized.
- A new drag, a leave or a drop cancels the result of an older path check.
- Do not add application modes, commands or flags for one application here.

## Verification

- `bun test tests/desktop-window` from packages/karatala-ts. It uses model windows. Check real drags and the tray icon in the application.

## Child DOX Index

- No child scopes.
