export type TrayMenuItem = { id: string; label: string; run: () => void } | "separator";

interface NativeMenu { items: { id?: string; label?: string; role?: string }[] }
/** The part of TrayIcon from @webviewjs/webview that this file uses. */
interface NativeTray {
  on(event: "click", listener: (event: { button?: string; buttonState?: string }) => void): unknown;
  setMenu(menu: NativeMenu): void;
  isDisposed(): boolean;
  dispose(): void;
}
/** The part of Application from @webviewjs/webview that this file uses. */
export interface TrayApplication {
  createTrayIcon(options: { icon: { data: Buffer }; tooltip: string; menu: NativeMenu; menuOnLeftClick: boolean }): NativeTray;
  on(event: "custom-menu-click", listener: (event: { customMenuEvent?: { id: string } }) => void): unknown;
}

export interface TrayOptions {
  application: TrayApplication;
  /** PNG bytes. */
  icon: Uint8Array;
  tooltip: string;
  /** The IDs must be unique in the application, because all its menus send the same event. */
  items: TrayMenuItem[];
  /** A completed left click. A right click shows the menu. */
  onClick(): void;
  onError(error: unknown): void;
}

export interface Tray {
  /** Replaces the menu, for example in another language. */
  setItems(items: TrayMenuItem[]): void;
  /** Removes the icon. An action that waits does not run. */
  close(): void;
}

const nativeMenu = (items: TrayMenuItem[]): NativeMenu => ({ items: items.map(item => item === "separator" ? { role: "separator" } : { id: item.id, label: item.label }) });

/** Shows an icon with a menu in the notification area. */
export function createTray({ application, icon, tooltip, items, onClick, onError }: TrayOptions): Tray {
  const tray = application.createTrayIcon({ icon: { data: Buffer.from(icon) }, tooltip, menu: nativeMenu(items), menuOnLeftClick: false });
  let current = items;
  let closed = false;
  function run(action: () => void): void {
    // The native event pump holds Application until this callback returns.
    setImmediate(() => {
      if (closed) return;
      try { action(); } catch (error) { onError(error); }
    });
  }
  tray.on("click", ({ button, buttonState }) => { if (button === "left" && buttonState === "up") run(onClick); });
  application.on("custom-menu-click", ({ customMenuEvent }) => {
    for (const item of current) if (item !== "separator" && item.id === customMenuEvent?.id) run(item.run);
  });
  return {
    setItems(next) {
      if (closed) return;
      current = next;
      tray.setMenu(nativeMenu(next));
    },
    close() {
      closed = true;
      if (!tray.isDisposed()) tray.dispose();
    },
  };
}
