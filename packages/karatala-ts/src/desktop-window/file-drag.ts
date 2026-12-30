interface Point { x: number; y: number }
export interface DragModifiers { ctrlKey: boolean; shiftKey: boolean; altKey: boolean }

/** `devicePixels` is true when the position is in device pixels and not in CSS pixels. The position is null when the system does not give it. */
export interface FileDragPoint extends DragModifiers { position: Point | null; devicePixels: boolean }
export type FileDragHover<Entry> = FileDragPoint & ({ phase: "enter"; entries: Entry[]; platform: string } | { phase: "over" } | { phase: "leave" });
export type FileDragDrop<Entry> = FileDragPoint & { entries: Entry[]; platform: string; error?: string };

/** The part of Webview from @webviewjs/webview that this file uses. Create the WebView with `nativeFileDrop: true`. */
export interface FileDragWebview {
  on(event: "drag-enter" | "drag-drop", listener: (event: { paths: string[]; position: Point }) => void): unknown;
  on(event: "drag-over", listener: (event: { position: Point }) => void): unknown;
  on(event: "drag-leave", listener: () => void): unknown;
}
/** The part of BrowserWindow from @webviewjs/webview that this file uses. */
export interface FileDragWindow { on(event: "file-drop", listener: (event: { files?: string[] }) => void): unknown }

export interface FileDragOptions<Entry> {
  webview: FileDragWebview;
  window: FileDragWindow;
  /** Checks the paths from another program. It throws when the application cannot use them. */
  inspect(paths: string[] | undefined): Promise<Entry[]>;
  /** The keys that the user holds now. WebView drag events do not have them. */
  modifiers(): DragModifiers;
  onHover(detail: FileDragHover<Entry>): void;
  /** Runs also after a failed check. Then `entries` is empty and `error` has the text for the user. */
  onDrop(detail: FileDragDrop<Entry>): void;
  /** Runs inside the native callback, before the check. Do not use the window or the WebView here. */
  onReceived?(count: number, position: Point | null): void;
  /** "rejected": the check of dropped paths failed. "failed": the application could not take the event. */
  onError(stage: "rejected" | "failed", error: unknown): void;
}

/** Receives files that the user drags from other programs to the window. The WebView reports drops on the page; the window reports drops outside the WebView, such as on its frame. */
export function receiveFileDrags<Entry>({ webview, window, inspect, modifiers, onHover, onDrop, onReceived, onError }: FileDragOptions<Entry>): void {
  const platform = process.platform;
  let generation = 0;
  let lastPoint = "";
  // The native event pump holds Application until its callback returns.
  const afterCallback = () => new Promise<void>(resolveCallback => setImmediate(resolveCallback));
  // WebView2 reports device pixels. GTK and AppKit report logical points, which equal CSS pixels.
  const readPoint = (position: Point | null): FileDragPoint => ({ position: position ? { x: position.x, y: position.y } : null, devicePixels: platform === "win32", ...modifiers() });
  const failed = (error: unknown) => onError("failed", error);

  function enter(paths: string[], position: Point): void {
    const point = readPoint(position);
    const current = ++generation;
    lastPoint = "";
    // The paths are checked once. A failed check gives no entries, and the page then waits for the drop.
    void afterCallback().then(() => inspect(paths)).catch((): Entry[] => []).then(entries => { if (current === generation) onHover({ phase: "enter", entries, platform, ...point }); }).catch(failed);
  }
  function over(position: Point): void {
    const point = readPoint(position);
    const key = JSON.stringify(point);
    if (key === lastPoint) return;
    lastPoint = key;
    void afterCallback().then(() => onHover({ phase: "over", ...point })).catch(failed);
  }
  function leave(): void {
    const point = readPoint(null);
    generation += 1;
    lastPoint = "";
    void afterCallback().then(() => onHover({ phase: "leave", ...point })).catch(failed);
  }
  function drop(paths: string[] | undefined, position: Point | null): void {
    onReceived?.(paths?.length ?? 0, position);
    generation += 1;
    lastPoint = "";
    const point = readPoint(position);
    void afterCallback().then(() => inspect(paths)).then((entries): FileDragDrop<Entry> => ({ entries, platform, ...point })).catch((reason): FileDragDrop<Entry> => {
      onError("rejected", reason);
      return { entries: [], platform, ...point, error: reason instanceof Error ? reason.message : "Could not read the dropped files. Drop regular files or folders again." };
    }).then(onDrop).catch(failed);
  }

  webview.on("drag-enter", ({ paths, position }) => enter(paths, position));
  webview.on("drag-over", ({ position }) => over(position));
  webview.on("drag-leave", leave);
  // A page drag without files, such as selected text, also ends here. It is not a failed file drop.
  webview.on("drag-drop", ({ paths, position }) => paths?.length ? drop(paths, position) : leave());
  window.on("file-drop", ({ files }) => drop(files, null));
}
