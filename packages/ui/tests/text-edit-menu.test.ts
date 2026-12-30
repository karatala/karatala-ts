import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "InputEvent", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "text-edit-menu", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./text-edit-menu-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

async function settle() { flushSync(); await Bun.sleep(60); flushSync(); }
async function openMenu() {
  const root = window.document.createElement("div");
  window.document.body.append(root);
  const component = mount(Fixture, { target: root as never, props: {} });
  await settle();
  const field = root.querySelector("input")!;
  field.focus();
  field.setSelectionRange(0, 3);
  field.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  await settle();
  const choose = async (caption: string) => { [...window.document.querySelectorAll<HTMLElement>("[role=menuitem]")].find(item => item.textContent?.trim() === caption)!.click(); await settle(); };
  return { field, choose, close: async () => { await unmount(component); await settle(); root.remove(); } };
}

test("the actions work when the application clears its menu state on close", async () => {
  let clipboard = "";
  Object.defineProperty(window.navigator, "clipboard", { configurable: true, value: { readText: async () => clipboard, writeText: async (text: string) => { clipboard = text; } } });
  const { field, choose, close } = await openMenu();
  await choose("Cut");
  expect(field.value).toBe(" two");
  expect(clipboard).toBe("one");
  expect(window.document.querySelector("[role=menu]")).toBeNull();
  field.setSelectionRange(4, 4);
  field.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  await settle();
  await choose("Paste");
  expect(field.value).toBe(" twoone");
  await close();
});

test("Escape closes the menu and returns the focus to the field", async () => {
  const { field, close } = await openMenu();
  window.document.activeElement!.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
  await settle();
  expect(window.document.querySelector("[role=menu]")).toBeNull();
  expect(window.document.activeElement).toBe(field);
  await close();
});
