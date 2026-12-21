import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "KeyboardEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
// happy-dom has no layout, so every connected element counts as visible.
window.HTMLElement.prototype.getClientRects = function() { return (this.isConnected ? [this.getBoundingClientRect()] : []) as never; };
plugin({ name: "window-stack", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./window-stack-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

// Popups attach after a tick and move the focus in an animation frame.
async function settle() { flushSync(); await Bun.sleep(40); flushSync(); }
async function fixture(props: { names?: string[]; nonModal?: boolean; closeDisabled?: boolean; autoHeight?: boolean } = {}) {
  const root = window.document.createElement("div"), closed: string[] = [];
  window.document.body.append(root);
  const component = mount(Fixture, { target: root as never, props: { ...props, report: (name: string) => { closed.push(name); } } });
  await settle();
  const find = (id: string) => window.document.getElementById(id)!;
  function key(value: string, target = find("page"), shiftKey = false) {
    const event = new window.KeyboardEvent("keydown", { key: value, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event); flushSync();
    return event;
  }
  return { closed, component, find, key, close: async () => { await unmount(component); await settle(); root.remove(); } };
}

test("Escape closes only the window that has the key target", async () => {
  const state = await fixture();
  try {
    expect(state.key("Escape", state.find("Second-field")).defaultPrevented).toBe(true);
    expect(state.closed).toEqual(["Second"]);
    expect(state.key("Escape", state.find("page")).defaultPrevented).toBe(false);
    expect(state.closed).toEqual(["Second"]);
    state.key("Escape", state.find("First-field"));
    expect(state.closed).toEqual(["Second", "First"]);
  } finally { await state.close(); }
});

test("Escape in a lower window without a modal layer closes that window", async () => {
  const state = await fixture({ nonModal: true });
  try {
    state.key("Escape", state.find("First-field"));
    expect(state.closed).toEqual(["First"]);
    for (const value of ["a", "Enter", "Tab"]) expect(state.key(value, state.find("Second-field")).defaultPrevented).toBe(false);
    expect(state.closed).toEqual(["First"]);
  } finally { await state.close(); }
});

test("after a click releases button focus, the window keeps the key target and Escape closes it", async () => {
  const state = await fixture({ names: ["First"] });
  try {
    const button = state.find("First-button") as unknown as HTMLElement;
    button.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true }));
    button.focus();
    button.blur();
    await settle();
    const active = window.document.activeElement!;
    expect(active.classList.contains("window-content")).toBe(true);
    state.key("Escape", active as never);
    expect(state.closed).toEqual(["First"]);
  } finally { await state.close(); }
  const outside = await fixture({ names: ["First"] });
  try {
    const page = outside.find("page") as unknown as HTMLElement;
    const button = outside.find("First-button") as unknown as HTMLElement;
    button.focus();
    page.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true }));
    button.blur();
    await settle();
    expect(window.document.activeElement).toBe(window.document.body);
  } finally { await outside.close(); }
});

test("a popup opened from a window takes Escape before the window", async () => {
  const state = await fixture({ names: ["First"] });
  try {
    state.component.openPopup(); await settle();
    const field = state.find("popup-field");
    expect(state.key("Escape", field).defaultPrevented).toBe(true);
    expect(state.closed).toEqual(["popup escape"]);
    await settle();
    state.key("Escape", state.find("First-field"));
    expect(state.closed).toEqual(["popup escape", "First"]);
  } finally { await state.close(); }
});

test("a pinned tooltip takes Escape before a popup", async () => {
  const state = await fixture({ names: ["First"] });
  const tooltip = window.document.createElement("div");
  tooltip.setAttribute("data-ui-tooltip-pinned", "");
  try {
    state.component.openPopup(); await settle();
    window.document.body.append(tooltip);
    expect(state.key("Escape", state.find("popup-field")).defaultPrevented).toBe(false);
    expect(state.closed).toEqual([]);
    tooltip.remove();
    state.key("Escape", state.find("popup-field"));
    expect(state.closed).toEqual(["popup escape"]);
  } finally { tooltip.remove(); await state.close(); }
});

test("a blocked window ignores Escape and a window with a disabled close button stays open", async () => {
  const state = await fixture({ names: ["First"] });
  try {
    state.component.setBlocked(true); flushSync();
    expect(state.key("Escape", state.find("First-field")).defaultPrevented).toBe(false);
    state.component.setBlocked(false); flushSync();
    state.key("Escape", state.find("First-field"));
    expect(state.closed).toEqual(["First"]);
  } finally { await state.close(); }
  const locked = await fixture({ names: ["First"], closeDisabled: true });
  try {
    locked.key("Escape", locked.find("First-field"));
    expect(locked.closed).toEqual([]);
  } finally { await locked.close(); }
});

test("Tab stays in the top modal window in both directions", async () => {
  const state = await fixture();
  try {
    const dialog = state.find("Second-field").closest(".window-dialog")!;
    const controls = [...dialog.querySelectorAll<HTMLElement>("button:not(:disabled), input")] as unknown as { focus(): void }[];
    const first = controls[0]!, last = controls.at(-1)!;
    const isActive = (element: unknown) => window.document.activeElement === element;
    last.focus();
    expect(state.key("Tab", last as never).defaultPrevented).toBe(true);
    expect(isActive(first)).toBe(true);
    expect(state.key("Tab", first as never, true).defaultPrevented).toBe(true);
    expect(isActive(last)).toBe(true);
    state.find("Second-field").focus();
    expect(state.key("Tab", state.find("Second-field")).defaultPrevented).toBe(false);
    state.find("First-field").focus();
    state.key("Tab", state.find("First-field"));
    expect(isActive(first)).toBe(true);
  } finally { await state.close(); }
});

test("autoHeight follows the content until the user changes the height", async () => {
  const state = await fixture({ names: ["First"], autoHeight: true });
  try {
    const dialog = window.document.querySelector(".window-dialog")!;
    const handle = window.document.querySelector(".window-resize")! as never;
    expect(dialog.getAttribute("style")).toContain("; height: auto");
    state.key("ArrowRight", handle);
    expect(dialog.getAttribute("style")).toContain("; height: auto");
    state.key("ArrowDown", handle);
    expect(dialog.getAttribute("style")).not.toContain("; height: auto");
  } finally { await state.close(); }
});

test("popup header actions come before the close cross", async () => {
  const state = await fixture({ names: ["First"] });
  try {
    state.component.openPopup(); await settle();
    const buttons = [...state.find("popup-help").parentElement!.querySelectorAll("button")];
    expect(buttons.length).toBe(2);
    expect(buttons[0]!.id).toBe("popup-help");
  } finally { await state.close(); }
});
