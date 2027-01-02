# Desktop window

Common parts of a desktop window on `@webviewjs/webview`. Use only the parts that the application needs.

Position and size:

```ts
import { restoreWindowBounds, trackWindowBounds } from "@karatala/karatala-ts/desktop-window";

if (saved) restoreWindowBounds(window, saved);
const bounds = trackWindowBounds(window, state => saveState(state), error => console.error(error));
window.on("move", () => bounds.remember());
window.on("resize", () => bounds.remember());
if (saved?.maximized) window.setMaximized(true);
// Before the window closes or hides:
bounds.remember(true);
```

Application icon, for each new window:

```ts
import { showAppIcon } from "@karatala/karatala-ts/desktop-window";

showAppIcon({ application, window, icon: png });
```

A program on Linux has no icon without this call. Also write a menu entry in the Linux build, see `docs/APP_ICONS.md` in the shared repository.

Tray icon:

```ts
import { createTray } from "@karatala/karatala-ts/desktop-window";

const tray = createTray({ application, icon: png, tooltip: "My program", items: [{ id: "tray-open", label: "Open", run: showWindow }, "separator", { id: "tray-exit", label: "Exit", run: exit }], onClick: showWindow, onError: error => console.error(error) });
```

Without `onClick` a left click also shows the menu. An item with `enabled: false` is gray. `tray.setItems` and `tray.setTooltip` change the icon later, and `tray.available()` tells if it is still there.

Files from other programs (create the WebView with `nativeFileDrop: true`):

```ts
import { receiveFileDrags } from "@karatala/karatala-ts/desktop-window";

receiveFileDrags({ webview, window, inspect: checkPaths, modifiers: readKeys, onHover: sendHover, onDrop: sendDrop, onError: (stage, error) => console.error(stage, error) });
```

Source: KoMandir `folder-sync/src/desktop-host.ts` and `folder-sync/src/desktop-tray.ts`. License: [LICENSE](../../LICENSE).
