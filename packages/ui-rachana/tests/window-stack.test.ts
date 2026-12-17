import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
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

async function fixture(props: { names?: string[]; modal?: boolean } = {}) {
  const root = window.document.createElement("div"), closed: string[] = [];
  window.document.body.append(root);
  const component = mount(Fixture, { target: root as never, props: { ...props, report: (name: string) => { closed.push(name); } } }); flushSync();
  // The first focus moves in an animation frame.
  await Bun.sleep(40); flushSync();
  const find = (id: string) => window.document.getElementById(id)!;
  function key(value: string, target: { dispatchEvent(event: never): unknown } = window.document.activeElement ?? window.document.body, shiftKey = false) {
    const event = new window.KeyboardEvent("keydown", { key: value, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event as never); flushSync();
    return event;
  }
  return { closed, find, key, close: async () => { await unmount(component); root.remove(); } };
}

test("Escape closes only the top window, one for each key press", async () => {
  const state = await fixture();
  try {
    expect(state.key("Escape").defaultPrevented).toBe(true);
    expect(state.closed).toEqual(["Second"]);
    state.key("Escape");
    expect(state.closed).toEqual(["Second", "First"]);
    expect(state.key("Escape").defaultPrevented).toBe(false);
    expect(state.closed).toHaveLength(2);
  } finally { await state.close(); }
});

test("only Escape and Tab search the document for other key owners", async () => {
  const state = await fixture();
  const search = window.document.querySelectorAll;
  let searches = 0;
  window.document.querySelectorAll = function(selector: string) { searches++; return search.call(this, selector); } as never;
  try {
    for (const value of ["a", "Enter", "ArrowDown", "Shift"]) state.key(value);
    expect(searches).toBe(0);
    state.key("Tab");
    expect(searches).toBeGreaterThan(0);
  } finally { Reflect.deleteProperty(window.document, "querySelectorAll"); await state.close(); }
});

test("Escape also closes a window without a modal layer, and other keys do not", async () => {
  const state = await fixture({ names: ["First"], modal: false });
  try {
    for (const value of ["a", "Enter", " ", "ArrowDown", "Tab"]) expect(state.key(value, state.find("page")).defaultPrevented).toBe(false);
    expect(state.closed).toEqual([]);
    state.key("Escape", state.find("page"));
    expect(state.closed).toEqual(["First"]);
  } finally { await state.close(); }
});

test.each([
  ["an open menu outside the window", '<div data-application-menu=""></div>'],
  ["a shortcut recorder", '<div data-shortcut-recording=""></div>'],
  ["a pinned tooltip", '<div data-ui-tooltip-pinned=""></div>'],
])("%s owns Escape before the window", async (_owner, html) => {
  const state = await fixture({ names: ["First"] });
  const owner = window.document.createElement("div");
  owner.innerHTML = html; window.document.body.append(owner);
  try {
    expect(state.key("Escape").defaultPrevented).toBe(false);
    expect(state.closed).toEqual([]);
    owner.inert = true;
    state.key("Escape");
    expect(state.closed).toEqual(["First"]);
  } finally { owner.remove(); await state.close(); }
});

test("a menu list inside the window is not an Escape owner until it shows a popup", async () => {
  const state = await fixture({ names: ["First"] });
  const menu = window.document.createElement("div");
  menu.setAttribute("data-application-menu", "");
  state.find("First-button").after(menu);
  try {
    menu.innerHTML = '<div role="listbox"></div>';
    state.key("Escape");
    expect(state.closed).toEqual([]);
    menu.innerHTML = "";
    state.key("Escape");
    expect(state.closed).toEqual(["First"]);
  } finally { await state.close(); }
});

test("a key that another control already used does not close the window", async () => {
  const state = await fixture({ names: ["First"] });
  const event = new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  event.preventDefault();
  try {
    window.document.body.dispatchEvent(event); flushSync();
    expect(state.closed).toEqual([]);
  } finally { await state.close(); }
});

test("Tab stays in the top modal window in both directions", async () => {
  const state = await fixture();
  try {
    expect(window.document.activeElement?.id).toBe("Second-field");
    const controls = () => [...window.document.querySelectorAll("[data-ui-window]")].at(-1)!.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]');
    const first = controls()[0]!, last = controls()[controls().length - 1]!;
    last.focus();
    expect(state.key("Tab").defaultPrevented).toBe(true);
    expect(window.document.activeElement === (first as never)).toBe(true);
    expect(state.key("Tab", undefined, true).defaultPrevented).toBe(true);
    expect(window.document.activeElement === (last as never)).toBe(true);
    state.find("Second-field").focus();
    expect(state.key("Tab").defaultPrevented).toBe(false);
    state.find("page").dispatchEvent(new window.FocusEvent("focusin", { bubbles: true })); flushSync();
    expect(window.document.activeElement === (first as never)).toBe(true);
  } finally { await state.close(); }
});

test("a modal window makes the page inert and restores it after it closes", async () => {
  const state = await fixture({ names: ["First"] });
  try {
    const page = state.find("page").parentElement!;
    expect(page.inert).toBe(true);
    state.key("Escape");
    expect(page.inert).toBe(false);
  } finally { await state.close(); }
});