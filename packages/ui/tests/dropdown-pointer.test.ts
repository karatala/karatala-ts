import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "dropdown-pointer", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./dropdown-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

// Focus moves and UiButton releases its pointer focus in animation frames.
async function settle() { flushSync(); await Bun.sleep(60); flushSync(); }
async function fixture() {
  const root = window.document.createElement("div");
  window.document.body.append(root);
  const component = mount(Fixture, { target: root as never, props: {} });
  await settle();
  const trigger = window.document.querySelector<HTMLButtonElement>(".ui-dropdown")!;
  return { trigger, close: async () => { await unmount(component); await settle(); root.remove(); } };
}
// The order of a real mouse click: pointerdown, focus on mousedown, pointerup, click.
function mouseClick(target: HTMLElement) {
  target.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", button: 0 }) as never);
  target.focus();
  target.dispatchEvent(new window.PointerEvent("pointerup", { bubbles: true, pointerType: "mouse", button: 0 }) as never);
  target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, detail: 1, button: 0 }) as never);
  flushSync();
}

test("a mouse click opens the list, and it stays open after the button releases its pointer focus", async () => {
  const { trigger, close } = await fixture();
  mouseClick(trigger);
  await settle();
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(window.document.querySelector("[role=listbox]")).not.toBeNull();
  expect(window.document.activeElement).toBe(trigger as never);
  await close();
});

test("a second mouse click closes the list and leaves no pointer focus on the field", async () => {
  const { trigger, close } = await fixture();
  mouseClick(trigger);
  await settle();
  mouseClick(trigger);
  await settle();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(window.document.activeElement).not.toBe(trigger as never);
  await close();
});

test("focus that moves to another control closes the list", async () => {
  const { trigger, close } = await fixture();
  mouseClick(trigger);
  await settle();
  window.document.getElementById("page")!.focus();
  await settle();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await close();
});
