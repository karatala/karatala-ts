/** The part of Application from @webviewjs/webview that this file uses. */
export interface IconApplication { setDockIcon(icon: Buffer): void; }
/** The part of BrowserWindow from @webviewjs/webview that this file uses. */
export interface IconWindow { setWindowIcon(icon: Uint8Array): void; setTaskbarIcon(icon: Uint8Array): void; }

export interface AppIconOptions {
  application: IconApplication;
  window: IconWindow;
  /** PNG bytes, for example 512 x 512 pixels. */
  icon: Uint8Array;
  platform?: string;
}

/** Shows the application icon: in the Dock on macOS, on the window on Linux, on the window and the taskbar on Windows. Call it for each new window, because a window on Linux has no icon without it. */
export function showAppIcon({ application, window, icon, platform = process.platform }: AppIconOptions): void {
  if (platform === "darwin") { application.setDockIcon(Buffer.from(icon)); return; }
  window.setWindowIcon(icon);
  if (platform === "win32") window.setTaskbarIcon(icon);
}
