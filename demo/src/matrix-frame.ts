// One theme column of /theme-matrix. The parent page sends the shared control states and the common row heights; the column reports its own natural row heights.
export type MatrixState = { disabled: boolean; readonly: boolean; invalid: boolean; on: boolean; empty: boolean };
export const defaultMatrixState: MatrixState = { disabled: false, readonly: false, invalid: false, on: true, empty: false };
export const matrixRows = [
  { id: "buttons", label: "Buttons" }, { id: "checks", label: "Check button, switch" }, { id: "select", label: "Select" }, { id: "text", label: "Text field" }, { id: "textarea", label: "Multiline field" },
  { id: "number", label: "Number" }, { id: "slider", label: "Slider" }, { id: "segments", label: "Segments" }, { id: "values", label: "Value and menu buttons" }, { id: "color", label: "Color" },
  { id: "keys", label: "Keys" }, { id: "hotkeys", label: "Hotkey editor" }, { id: "loading", label: "Loading" }, { id: "info", label: "Messages and marks" }, { id: "popup", label: "Popup surface" }, { id: "specific", label: "Own controls" },
] as const;

export function matrixFrame(node: HTMLElement, onState: (state: MatrixState) => void) {
  const view = node.ownerDocument.defaultView!;
  const rows = () => [...node.querySelectorAll<HTMLElement>("[data-row]")];
  let last = "";
  let frame = 0;
  function report() {
    // Measure without the common heights, so a column reports only what it needs.
    const saved = rows().map(row => [row, row.style.minHeight] as const);
    for (const [row] of saved) row.style.minHeight = "";
    const heights = Object.fromEntries(saved.map(([row]) => [row.dataset.row!, Math.ceil(row.getBoundingClientRect().height)]));
    for (const [row, height] of saved) row.style.minHeight = height;
    const text = JSON.stringify(heights);
    if (text !== last) { last = text; view.parent.postMessage({ type: "karatala-matrix-rows", heights }, view.location.origin); }
    view.parent.postMessage({ type: "karatala-matrix-height", height: Math.ceil(node.getBoundingClientRect().height) }, view.location.origin);
  }
  function schedule() { view.cancelAnimationFrame(frame); frame = view.requestAnimationFrame(report); }
  function receive(event: MessageEvent) {
    if (event.source !== view.parent || event.origin !== view.location.origin || !event.data || typeof event.data !== "object") return;
    if (event.data.type === "karatala-matrix-state") { onState({ ...defaultMatrixState, ...event.data.state }); schedule(); }
    if (event.data.type === "karatala-matrix-heights") { for (const row of rows()) { const height = event.data.heights?.[row.dataset.row!]; row.style.minHeight = typeof height === "number" ? `${height}px` : ""; } schedule(); }
  }
  view.addEventListener("message", receive);
  const observer = new ResizeObserver(schedule);
  observer.observe(node);
  view.parent.postMessage({ type: "karatala-matrix-ready" }, view.location.origin);
  schedule();
  return { destroy() { observer.disconnect(); view.cancelAnimationFrame(frame); view.removeEventListener("message", receive); } };
}
