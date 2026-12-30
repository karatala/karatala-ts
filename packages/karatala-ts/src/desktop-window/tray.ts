/** `enabled: false` shows the item gray. */
export type TrayMenuItem = { id: string; label: string; enabled?: boolean; run: () => void } | "separator";

interface NativeMenu { items: { id?: string; label?: string; role?: string; enabled?: boolean }[] }
/** The part of TrayIcon from @webviewjs/webview that this file uses. */
interface NativeTray {
  on(event: "click", listener: (event: { button?: string; buttonState?: string }) => void): unknown;
  setMenu(menu: NativeMenu): void;
  setTooltip(tooltip: string): void;
  isDisposed(): boolean;
  dispose(): void;
}
/** The part of Application from @webviewjs/webview that this file uses. */
export interface TrayApplication {
  createTrayIcon(options: { icon: { data: Buffer }; tooltip: string; menu: NativeMenu; menuOnLeftClick: boolean }): NativeTray;
  on(event: "custom-menu-click", listener: (event: { customMenuEvent?: { id: string } }) => void): unknown;
  off(event: "custom-menu-click", listener: (event: { customMenuEvent?: { id: string } }) => void): unknown;
}

export interface TrayOptions {
  application: TrayApplication;
  /** PNG bytes. */
  icon: Uint8Array;
  tooltip: string;
  /** The IDs must be unique in the application, because all its menus send the same event. */
  items: TrayMenuItem[];
  /** A completed left click. A right click shows the menu. Without this action a left click also shows the menu. */
  onClick?(): void;
  onError(error: unknown): void;
}

export interface Tray {
  /** Replaces the menu, for example in another language. */
  setItems(items: TrayMenuItem[]): void;
  setTooltip(tooltip: string): void;
  /** False after `close` and when the system removed the icon. */
  available(): boolean;
  /** Removes the icon. An action that waits does not run. */
  close(): void;
}

const nativeMenu = (items: TrayMenuItem[]): NativeMenu => ({ items: items.map(item => item === "separator" ? { role: "separator" } : { id: item.id, label: item.label, ...(item.enabled === undefined ? {} : { enabled: item.enabled }) }) });

/** Shows an icon with a menu in the notification area. */
export function createTray({ application, icon, tooltip, items, onClick, onError }: TrayOptions): Tray {
  const tray = application.createTrayIcon({ icon: { data: Buffer.from(icon) }, tooltip, menu: nativeMenu(items), menuOnLeftClick: !onClick });
  let current = items;
  let closed = false;
  function run(action: () => void): void {
    // The native event pump holds Application until this callback returns.
    setImmediate(() => {
      if (closed) return;
      try { action(); } catch (error) { onError(error); }
    });
  }
  if (onClick) tray.on("click", ({ button, buttonState }) => { if (button === "left" && buttonState === "up") run(onClick); });
  function menuClicked({ customMenuEvent }: { customMenuEvent?: { id: string } }): void {
    for (const item of current) if (item !== "separator" && item.enabled !== false && item.id === customMenuEvent?.id) run(item.run);
  }
  application.on("custom-menu-click", menuClicked);
  return {
    setItems(next) {
      if (closed) return;
      current = next;
      tray.setMenu(nativeMenu(next));
    },
    setTooltip(next) { if (!closed) tray.setTooltip(next); },
    available: () => !closed && !tray.isDisposed(),
    close() {
      if (closed) return;
      closed = true;
      application.off("custom-menu-click", menuClicked);
      if (!tray.isDisposed()) tray.dispose();
    },
  };
}
