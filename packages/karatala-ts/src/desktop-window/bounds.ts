/** Position and size of the normal window in physical pixels. A maximized window keeps the bounds that it returns to. */
export interface WindowBounds { left: number; top: number; width: number; height: number; maximized: boolean }

interface Point { x: number; y: number }
interface Size { width: number; height: number }
export interface WindowMonitor { scaleFactor: number; position: Point; size: Size }

/** The part of BrowserWindow from @webviewjs/webview that this file uses. */
export interface BoundsWindow {
  isDisposed(): boolean;
  isMinimized(): boolean;
  isMaximized(): boolean;
  getPosition(logical?: boolean): Point;
  getInnerSize(logical?: boolean): Size;
  setPosition(left: number, top: number, logical?: boolean): void;
  setSize(width: number, height: number, logical?: boolean): unknown;
  getMonitorFromPoint(left: number, top: number): WindowMonitor | null;
  getPrimaryMonitor(): WindowMonitor | null;
}

/** Makes the bounds fit in the monitor. The margin is in logical pixels. */
export function fitWindowBounds(bounds: WindowBounds, monitor: WindowMonitor, margin = 8): WindowBounds {
  const inset = Math.round(margin * monitor.scaleFactor);
  const width = Math.min(bounds.width, monitor.size.width - inset * 2);
  const height = Math.min(bounds.height, monitor.size.height - inset * 2);
  const left = Math.max(monitor.position.x + inset, Math.min(bounds.left, monitor.position.x + monitor.size.width - width - inset));
  const top = Math.max(monitor.position.y + inset, Math.min(bounds.top, monitor.position.y + monitor.size.height - height - inset));
  return { left, top, width, height, maximized: bounds.maximized };
}

/** Puts the window on the monitor with the center of the saved bounds, or on the primary monitor. The caller maximizes the window itself. */
export function restoreWindowBounds(window: BoundsWindow, saved: WindowBounds): void {
  const monitor = window.getMonitorFromPoint(saved.left + saved.width / 2, saved.top + saved.height / 2) ?? window.getPrimaryMonitor();
  if (!monitor) return;
  const { left, top, width, height } = fitWindowBounds(saved, monitor);
  window.setSize(width, height, false);
  window.setPosition(left, top, false);
}

export interface WindowBoundsTracker {
  /** Call it after each move and resize. Set `immediate` before the window closes or hides. */
  remember(immediate?: boolean): void;
}

/** Reads the bounds of one window and saves them after a short pause. Create it after the bounds are restored and before the window is maximized. A failed save runs again after the next change. */
export function trackWindowBounds(window: BoundsWindow, save: (bounds: WindowBounds) => void | Promise<unknown>, onError: (error: unknown) => void, delay = 180): WindowBoundsTracker {
  const read = (): WindowBounds => {
    const position = window.getPosition(false);
    const size = window.getInnerSize(false);
    return { left: position.x, top: position.y, width: size.width, height: size.height, maximized: false };
  };
  let normal = read();
  let savedKey = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const store = async (): Promise<void> => {
    if (window.isDisposed()) return;
    const minimized = window.isMinimized();
    const maximized = minimized ? normal.maximized : window.isMaximized();
    normal = minimized || maximized ? { ...normal, maximized } : read();
    const bounds = normal;
    const key = JSON.stringify(bounds);
    if (key === savedKey) return;
    savedKey = key;
    try { await save(bounds); } catch (error) { if (savedKey === key) savedKey = ""; onError(error); }
  };
  return {
    remember(immediate = false) {
      clearTimeout(timer);
      // Windows moves a window to its maximized place before isMaximized() is true, so the state is read only after the pause.
      if (immediate) void store();
      else timer = setTimeout(() => void store(), delay);
    },
  };
}
