import { expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import { createTray, fitWindowBounds, receiveFileDrags, restoreWindowBounds, trackWindowBounds, type BoundsWindow, type TrayMenuItem, type WindowBounds } from "../../src/desktop-window/index.ts";

const nextTurn = () => new Promise<void>(resolveTurn => setImmediate(resolveTurn));
const monitor = { scaleFactor: 1.5, position: { x: 1920, y: 0 }, size: { width: 1920, height: 1080 } };
const bounds = (left: number, top: number, width: number, height: number, maximized = false): WindowBounds => ({ left, top, width, height, maximized });

class FakeWindow implements BoundsWindow {
  public place = bounds(100, 50, 900, 700);
  public disposed = false;
  public minimized = false;
  public maximized = false;
  public pointMonitor: typeof monitor | null = null;
  public primaryMonitor: typeof monitor | null = monitor;
  public isDisposed() { return this.disposed; }
  public isMinimized() { return this.minimized; }
  public isMaximized() { return this.maximized; }
  public getPosition() { return { x: this.place.left, y: this.place.top }; }
  public getInnerSize() { return { width: this.place.width, height: this.place.height }; }
  public setPosition(left: number, top: number) { this.place = { ...this.place, left, top }; }
  public setSize(width: number, height: number) { this.place = { ...this.place, width, height }; }
  public getMonitorFromPoint() { return this.pointMonitor; }
  public getPrimaryMonitor() { return this.primaryMonitor; }
}

test("saved bounds keep their place on a monitor or move inside it", () => {
  expect(fitWindowBounds(bounds(2000, 100, 800, 600), monitor)).toEqual(bounds(2000, 100, 800, 600));
  expect(fitWindowBounds(bounds(-500, 2000, 800, 600), monitor)).toEqual(bounds(1932, 468, 800, 600));
  expect(fitWindowBounds(bounds(0, 0, 5000, 5000, true), monitor)).toEqual(bounds(1932, 12, 1896, 1056, true));
});

test("a window from a removed monitor goes to the primary monitor", () => {
  const window = new FakeWindow();
  restoreWindowBounds(window, bounds(-3000, 100, 800, 600));
  expect(window.place).toEqual(bounds(1932, 100, 800, 600));
  window.primaryMonitor = null;
  restoreWindowBounds(window, bounds(0, 0, 10, 10));
  expect(window.place).toEqual(bounds(1932, 100, 800, 600));
});

test("maximized and minimized windows keep the normal bounds", () => {
  const window = new FakeWindow();
  const saved: WindowBounds[] = [];
  const tracker = trackWindowBounds(window, state => { saved.push(state); }, () => {});
  window.maximized = true;
  window.place = bounds(0, 0, 1920, 1080);
  tracker.remember(true);
  expect(saved).toEqual([bounds(100, 50, 900, 700, true)]);
  window.minimized = true;
  window.maximized = false;
  tracker.remember(true);
  expect(saved).toHaveLength(1);
  window.minimized = false;
  window.place = bounds(10, 20, 300, 200);
  tracker.remember(true);
  expect(saved.at(-1)).toEqual(bounds(10, 20, 300, 200));
  window.disposed = true;
  window.place = bounds(1, 1, 1, 1);
  tracker.remember(true);
  expect(saved).toHaveLength(2);
});

test("a window that becomes maximized does not lose its normal bounds", async () => {
  const window = new FakeWindow();
  const saved: WindowBounds[] = [];
  const tracker = trackWindowBounds(window, state => { saved.push(state); }, () => {}, 5);
  window.place = bounds(-8, -8, 3440, 1410);
  tracker.remember();
  window.maximized = true;
  tracker.remember();
  await Bun.sleep(30);
  expect(saved).toEqual([bounds(100, 50, 900, 700, true)]);
});

test("many moves give one save, and a failed save runs again", async () => {
  const window = new FakeWindow();
  const saved: WindowBounds[] = [];
  const errors: unknown[] = [];
  let failing = true;
  const tracker = trackWindowBounds(window, async state => { if (failing) throw new Error("disk full"); saved.push(state); }, error => errors.push(error), 5);
  for (const left of [1, 2, 3]) { window.setPosition(left, 0); tracker.remember(); }
  await Bun.sleep(30);
  expect(errors).toHaveLength(1);
  failing = false;
  tracker.remember();
  await Bun.sleep(30);
  expect(saved).toEqual([bounds(3, 0, 900, 700)]);
  tracker.remember(true);
  expect(saved).toHaveLength(1);
});

class FakeTray extends EventEmitter {
  public menu: unknown;
  public disposed = false;
  public tooltip = "";
  public setMenu(menu: unknown): void { this.menu = menu; }
  public setTooltip(tooltip: string): void { this.tooltip = tooltip; }
  public isDisposed(): boolean { return this.disposed; }
  public dispose(): void { this.disposed = true; }
}

function openTray() {
  const native = new FakeTray();
  const calls: string[] = [];
  const errors: unknown[] = [];
  const application = Object.assign(new EventEmitter(), { createTrayIcon(options: { menu: unknown }) { native.menu = options.menu; return native; } });
  const items: TrayMenuItem[] = [{ id: "open", label: "Open", run: () => calls.push("open") }, "separator", { id: "fail", label: "Fail", run: () => { throw new Error("failed"); } }];
  const tray = createTray({ application, icon: new Uint8Array([1]), tooltip: "Test", items, onClick: () => calls.push("click"), onError: error => errors.push(error) });
  return { application, native, calls, errors, tray };
}

test("tray actions run after the native callback returns", async () => {
  const { application, native, calls, errors } = openTray();
  expect(native.menu).toEqual({ items: [{ id: "open", label: "Open" }, { role: "separator" }, { id: "fail", label: "Fail" }] });
  native.emit("click", { button: "left", buttonState: "down" });
  native.emit("click", { button: "right", buttonState: "up" });
  native.emit("click", { button: "left", buttonState: "up" });
  for (const id of ["open", "other", "fail"]) application.emit("custom-menu-click", { customMenuEvent: { id } });
  expect(calls).toEqual([]);
  await nextTurn();
  expect(calls).toEqual(["click", "open"]);
  expect(errors).toHaveLength(1);
});

test("a new tray menu replaces the actions, and closing drops a waiting action", async () => {
  const { application, native, calls, tray } = openTray();
  tray.setItems([{ id: "next", label: "Next", run: () => calls.push("next") }]);
  for (const id of ["open", "next"]) application.emit("custom-menu-click", { customMenuEvent: { id } });
  await nextTurn();
  expect(calls).toEqual(["next"]);
  native.emit("click", { button: "left", buttonState: "up" });
  tray.close();
  await nextTurn();
  expect(calls).toEqual(["next"]);
  expect(native.disposed).toBe(true);
});

test("a tray item can be gray, the tooltip changes, and closing removes the menu listener", async () => {
  const { application, native, calls, tray } = openTray();
  tray.setItems([{ id: "next", label: "Next", enabled: false, run: () => calls.push("next") }]);
  tray.setTooltip("New");
  expect(native.menu).toEqual({ items: [{ id: "next", label: "Next", enabled: false }] });
  expect(native.tooltip).toBe("New");
  application.emit("custom-menu-click", { customMenuEvent: { id: "next" } });
  await nextTurn();
  expect(calls).toEqual([]);
  expect(tray.available()).toBe(true);
  tray.close();
  tray.close();
  expect(tray.available()).toBe(false);
  expect(application.listenerCount("custom-menu-click")).toBe(0);
});

function openDrag(inspect: (paths: string[] | undefined) => Promise<string[]>) {
  const webview = new EventEmitter();
  const window = new EventEmitter();
  const hovers: { phase: string; entries?: string[] }[] = [];
  const drops: { entries: string[]; error?: string; position: unknown; ctrlKey: boolean }[] = [];
  const errors: string[] = [];
  receiveFileDrags({ webview, window, inspect, modifiers: () => ({ ctrlKey: true, shiftKey: false, altKey: false }), onHover: detail => hovers.push(detail), onDrop: detail => drops.push(detail), onError: stage => errors.push(stage) });
  return { webview, window, hovers, drops, errors };
}
const position = { x: 5, y: 6 };

test("a file drag gives enter, changed positions and the drop", async () => {
  const { webview, hovers, drops } = openDrag(async paths => paths ?? []);
  webview.emit("drag-enter", { paths: ["one"], position });
  expect(hovers).toEqual([]);
  await nextTurn();
  webview.emit("drag-over", { position });
  webview.emit("drag-over", { position });
  await nextTurn();
  expect(hovers.map(({ phase, entries }) => ({ phase, entries }))).toEqual([{ phase: "enter", entries: ["one"] }, { phase: "over", entries: undefined }]);
  webview.emit("drag-drop", { paths: ["one"], position });
  await nextTurn();
  expect(drops).toMatchObject([{ entries: ["one"], position, ctrlKey: true }]);
});

test("a slow path check gives nothing after the drag left the window", async () => {
  let finish: (entries: string[]) => void = () => {};
  const { webview, hovers } = openDrag(() => new Promise(resolveCheck => { finish = resolveCheck; }));
  webview.emit("drag-enter", { paths: ["one"], position });
  await nextTurn();
  webview.emit("drag-leave", {});
  finish(["one"]);
  await nextTurn();
  expect(hovers.map(({ phase }) => phase)).toEqual(["leave"]);
});

test("a rejected drop gives its error, and a drag without files is not a drop", async () => {
  const { webview, window, hovers, drops, errors } = openDrag(async () => { throw new Error("Choose a file."); });
  window.emit("file-drop", { files: undefined });
  webview.emit("drag-drop", { paths: [], position });
  await nextTurn();
  expect(drops).toMatchObject([{ entries: [], error: "Choose a file.", position: null }]);
  expect(errors).toEqual(["rejected"]);
  expect(hovers.map(({ phase }) => phase)).toEqual(["leave"]);
});
