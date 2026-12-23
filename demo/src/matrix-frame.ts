import { setThemeTokens } from "@karatala/karatala-ts/app-theme";
import "@karatala/ui-theme/tokens.css";
// One theme column of /theme-matrix. The parent page sends the shared control states and the common row heights; the column reports its own natural row heights.
export type MatrixState = { disabled: boolean; readonly: boolean; invalid: boolean; on: boolean; empty: boolean; hover: boolean; pressed: boolean; focus: boolean };
export const defaultMatrixState: MatrixState = { disabled: false, readonly: false, invalid: false, on: true, empty: false, hover: false, pressed: false, focus: false };
/** The state buttons of /theme-matrix and /theme-tokens. */
export const matrixToggles: { key: keyof MatrixState; label: string }[] = [{ key: "disabled", label: "Disabled" }, { key: "hover", label: "Hover" }, { key: "pressed", label: "Pressed" }, { key: "focus", label: "Focus" }, { key: "on", label: "Checked / selected" }, { key: "readonly", label: "Read only" }, { key: "invalid", label: "Invalid / conflict" }, { key: "empty", label: "Empty fields" }];

const forcedStates = [{ pattern: /:hover(?![\w-])/g, name: "hover" }, { pattern: /:active(?![\w-])/g, name: "pressed" }, { pattern: /:focus-visible(?![\w-])/g, name: "focus" }, { pattern: /:focus(?![\w-])/g, name: "focus" }];
/** A script cannot turn on :hover, :active or :focus. Each such selector also gets an attribute of any parent as a second condition with the same weight, so the real rules of the controls show the state: on the root for the state bar, on a StateSamples group for one sample. */
function addForcedStates(rules: CSSRuleList) {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule && !/data-demo-/.test(rule.selectorText)) {
      let selector = rule.selectorText;
      for (const { pattern, name } of forcedStates) selector = selector.replace(pattern, match => `:is(${match}, :where([data-demo-${name}] *))`);
      if (selector !== rule.selectorText) rule.selectorText = selector;
    }
    if ("cssRules" in rule) addForcedStates(rule.cssRules as CSSRuleList);
  }
}
export const matrixRows = [
  { id: "buttons", label: "Buttons" }, { id: "checks", label: "Check button, switch" }, { id: "select", label: "Select" }, { id: "text", label: "Text field" }, { id: "textarea", label: "Multiline field" },
  { id: "number", label: "Number" }, { id: "slider", label: "Slider" }, { id: "segments", label: "Segments" }, { id: "values", label: "Value and menu buttons" }, { id: "color", label: "Color" },
  { id: "keys", label: "Keys" }, { id: "hotkeys", label: "Hotkey editor" }, { id: "loading", label: "Loading" }, { id: "info", label: "Messages and marks" }, { id: "popup", label: "Popup surface" }, { id: "specific", label: "Own controls" },
] as const;

export function matrixFrame(node: HTMLElement, onState: (state: MatrixState) => void) {
  const view = node.ownerDocument.defaultView!;
  const rows = () => [...node.querySelectorAll<HTMLElement>("[data-row]")];
  const root = node.ownerDocument.documentElement;
  /** Shows hover, pressed and focus on every control of the column. A pressed control is also under the pointer. */
  function forceStates(state: MatrixState) {
    const hover = state.hover || state.pressed;
    for (const sheet of node.ownerDocument.styleSheets) addForcedStates(sheet.cssRules);
    root.toggleAttribute("data-demo-hover", hover);
    root.toggleAttribute("data-demo-pressed", state.pressed);
    root.toggleAttribute("data-demo-focus", state.focus);
    if (hover) root.setAttribute("data-ui-hover", "true");
  }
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
    if (event.data.type === "karatala-matrix-state") { const state = { ...defaultMatrixState, ...event.data.state }; onState(state); forceStates(state); schedule(); }
    // /theme-tokens: the column takes the shared token set.
    if (event.data.type === "karatala-theme-tokens" && event.data.tokens && typeof event.data.tokens === "object") { setThemeTokens(root, event.data.tokens); schedule(); }
    if (event.data.type === "karatala-matrix-heights") { for (const row of rows()) { const height = event.data.heights?.[row.dataset.row!]; row.style.minHeight = typeof height === "number" ? `${height}px` : ""; } schedule(); }
  }
  view.addEventListener("message", receive);
  const observer = new ResizeObserver(schedule);
  observer.observe(node);
  forceStates(defaultMatrixState);
  view.parent.postMessage({ type: "karatala-matrix-ready", palette: root.dataset.demoPalette }, view.location.origin);
  schedule();
  return { destroy() { observer.disconnect(); view.cancelAnimationFrame(frame); view.removeEventListener("message", receive); } };
}
