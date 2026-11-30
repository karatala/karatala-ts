import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "HTMLElement", "HTMLButtonElement", "Element", "Node", "Text", "Comment", "Event", "MouseEvent", "PointerEvent"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "table-checkbox", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Checkbox = (await import("../src/UiCheckboxButton.svelte")).default;
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

test("table marks expose unchecked, checked and mixed states without a permanent check", async () => {
  for (const [checked, mixed, expected] of [[false, false, "false"], [true, false, "true"], [false, true, "mixed"]] as const) {
    const root = window.document.createElement("div"), changes: boolean[] = []; window.document.body.append(root);
    const component = mount(Checkbox, { target: root, props: { label: "Select row", text: "", appearance: "table", checked, mixed, onchange: value => changes.push(value) } }); flushSync();
    try {
      const button = root.querySelector<HTMLButtonElement>("button")!;
      expect(button.getAttribute("role")).toBe("checkbox");
      expect(button.getAttribute("aria-checked")).toBe(expected);
      expect(button.hasAttribute("aria-pressed")).toBe(false);
      expect(button.querySelectorAll("svg")).toHaveLength(checked || mixed ? 1 : 0);
      button.focus(); button.click(); flushSync();
      expect(changes).toEqual([!checked]); expect(window.document.activeElement).toBe(button);
    } finally { await unmount(component); root.remove(); }
  }
});

test("disabled table marks do not change and existing button appearance retains its contract", async () => {
  for (const appearance of ["table", "button"] as const) {
    const root = window.document.createElement("div"), changes: boolean[] = []; window.document.body.append(root);
    const component = mount(Checkbox, { target: root, props: { label: "Saved choice", checked: false, disabled: true, appearance, onchange: value => changes.push(value) } }); flushSync();
    try {
      const button = root.querySelector<HTMLButtonElement>("button")!; button.click(); flushSync();
      expect(changes).toEqual([]);
      expect(button.getAttribute(appearance === "table" ? "aria-checked" : "aria-pressed")).toBe("false");
      expect(button.querySelectorAll("svg")).toHaveLength(appearance === "table" ? 0 : 1);
    } finally { await unmount(component); root.remove(); }
  }
});
