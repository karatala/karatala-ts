import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "preset-picker", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./preset-picker-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

async function settle() { flushSync(); await Bun.sleep(30); flushSync(); }
const buttons = () => [...window.document.querySelectorAll("button")];
const press = async (caption: string) => { buttons().find(button => [button.textContent?.trim(), button.getAttribute("aria-label")].includes(caption))!.click(); await settle(); };
const inputs = () => [...window.document.querySelectorAll("input")] as unknown as HTMLInputElement[];
const type = async (input: HTMLInputElement, text: string) => { input.value = text; input.dispatchEvent(new window.Event("input", { bubbles: true }) as never); await settle(); };
const saveButton = () => buttons().find(button => ["Save preset", "Update preset"].includes(button.textContent!.trim()))!;

test("a layout is saved, updated and removed by name; built-in names and a full list are refused", async () => {
  const box = { layout: { items: ["copy", "move"] }, presets: [] as { name: string; layout: { items: string[] } }[], changes: [] as unknown[] };
  const component = mount(Fixture, { target: window.document.body as never, props: { state: box } }) as unknown as { setItems(items: string[]): void };
  await settle();
  const [name] = inputs();
  expect(window.document.querySelector(".ui-dropdown")!.textContent).toContain("Custom layout");
  await type(name!, "Standard");
  expect(saveButton().disabled).toBe(true);
  await type(name!, " Work ");
  await press("Save preset");
  expect(box.presets).toEqual([{ name: "Work", layout: { items: ["copy", "move"] } }]);
  expect(window.document.querySelector(".ui-dropdown")!.textContent).toContain("Work");
  component.setItems(["trash"]); await settle();
  await press("Update preset");
  expect(box.presets).toEqual([{ name: "Work", layout: { items: ["trash"] } }]);
  component.setItems(["back"]); await type(name!, "Second"); await press("Save preset");
  await type(name!, "Third");
  expect(saveButton().disabled).toBe(true);
  await press("Remove preset");
  expect(box.presets.map(preset => preset.name)).toEqual(["Work"]);
  expect(box.layout).toEqual({ items: ["back"] });
  await unmount(component as never);
});

test("a preset with the same layout as another one can be removed", async () => {
  const box = { layout: { items: ["copy"] }, presets: [] as { name: string; layout: { items: string[] } }[], changes: [] as unknown[] };
  const component = mount(Fixture, { target: window.document.body as never, props: { state: box } });
  await settle();
  await type(inputs()[0]!, "Same"); await press("Save preset");
  expect(box.presets.map(preset => preset.name)).toEqual(["Same"]);
  await press("Remove preset");
  expect(box.presets).toEqual([]);
  await unmount(component);
});

test("the button form sends only the changed field, and an empty text returns the standard value", async () => {
  const box = { layout: { items: ["copy"] }, presets: [], changes: [] as unknown[] };
  const component = mount(Fixture, { target: window.document.body as never, props: { state: box } });
  await settle();
  const [, label, tooltip] = inputs();
  expect([label!.value, label!.placeholder, tooltip!.placeholder]).toEqual(["Mine", "Copy", "Mine"]);
  await type(label!, ""); await type(tooltip!, "Copy files"); await press("Icons and text");
  expect(box.changes).toEqual([{ label: undefined }, { tooltip: "Copy files" }, { display: "both" }]);
  await unmount(component);
});