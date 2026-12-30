import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile, compileModule } from "svelte/compiler";
import { Window } from "happy-dom";
import type { KeyboardShortcut } from "../src/shortcut-codec.ts";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "shared-controls", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => ({ contents: compileModule(new Bun.Transpiler({ loader: "ts" }).transformSync(await Bun.file(path).text()), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./shared-controls-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

// Popups attach after a tick and move the focus in animation frames.
async function settle() { flushSync(); await Bun.sleep(60); flushSync(); }
const find = (selector: string) => window.document.querySelector(selector) as unknown as HTMLElement | null;
async function run(props: { kind: "color" | "column" | "dropdown" | "hotkey" | "tooltip"; conflict?: boolean; bindings?: KeyboardShortcut[] }, check: (events: [string, unknown?][]) => Promise<void>) {
  const events: [string, unknown?][] = [];
  const component = mount(Fixture, { target: window.document.body as never, props: { ...props, report: (name: string, value?: unknown) => { events.push(value === undefined ? [name] : [name, value]); } } });
  await settle();
  try { await check(events); } finally { await unmount(component); await settle(); }
}
async function press(caption: string) {
  const button = [...window.document.querySelectorAll("button")].find(item => [item.textContent?.trim(), item.getAttribute("aria-label")].includes(caption));
  if (!button) throw new Error(`No button "${caption}"`);
  button.click(); await settle();
}
async function key(type: "keydown" | "keyup", value: string, options: { code?: string; ctrlKey?: boolean } = {}) {
  window.document.activeElement!.dispatchEvent(new window.KeyboardEvent(type, { key: value, bubbles: true, cancelable: true, ...options }));
  await settle();
}
async function typeColor(value: string) {
  const field = find(".color-picker-hex") as HTMLInputElement;
  field.value = value; field.dispatchEvent(new window.Event("input", { bubbles: true }) as never);
  await settle();
}

test("color picker: Cancel returns the opening color to the preview and saves nothing", () => run({ kind: "color" }, async events => {
  await press("Accent: #112233");
  await typeColor("#e08040");
  expect(events).toEqual([["preview", "#e08040"]]);
  await press("Cancel");
  expect(events).toEqual([["preview", "#e08040"], ["preview", "#112233"]]);
  expect(find(".color-picker-hex")).toBeNull();
}));

test("color picker: Apply saves the color one time and does not restore the old one", () => run({ kind: "color" }, async events => {
  await press("Accent: #112233");
  await typeColor("#e08040");
  // A browser rounds a range value to its step. happy-dom does not, and then the form is not valid.
  find("input[type=range]")!.setAttribute("step", "any");
  await press("Apply");
  expect(events).toEqual([["preview", "#e08040"], ["change", "#e08040"]]);
  expect(find(".ui-color-picker")!.getAttribute("aria-label")).toBe("Accent: #e08040");
}));

test("color picker: Escape keeps a changed color open, and an invalid color cannot be applied", () => run({ kind: "color" }, async events => {
  await press("Accent: #112233");
  await typeColor("#e08040");
  find(".color-picker-hex")!.focus();
  await key("keydown", "Escape");
  expect(find(".color-picker-hex")).not.toBeNull();
  await typeColor("red");
  const apply = [...window.document.querySelectorAll("button")].find(item => item.textContent?.trim() === "Apply")!;
  expect(apply.disabled).toBe(true);
  expect(events).toEqual([["preview", "#e08040"]]);
}));

test("hotkey editor: the shortcut is assigned when its key is released, not when it is pressed", () => run({ kind: "hotkey" }, async events => {
  await press("Add shortcut");
  await key("keydown", "Control", { code: "ControlLeft", ctrlKey: true });
  await key("keydown", "j", { code: "KeyJ", ctrlKey: true });
  expect(events).toEqual([]);
  await key("keyup", "j", { code: "KeyJ", ctrlKey: true });
  expect(events).toEqual([["change", [{ ctrl: true, code: "KeyJ", key: "j" }]]]);
  expect(find(".shortcut-recording")).toBeNull();
}));

test("hotkey editor: Escape cancels the recording, and a shortcut that is already in the list is not added again", () => run({ kind: "hotkey", bindings: [{ code: "KeyJ", key: "j", ctrl: true }] }, async events => {
  await press("Edit shortcuts");
  await press("Add shortcut");
  await key("keydown", "Escape", { code: "Escape" });
  expect(find(".shortcut-recording")).toBeNull();
  await press("Add shortcut");
  await key("keydown", "j", { code: "KeyJ", ctrlKey: true });
  await key("keyup", "j", { code: "KeyJ", ctrlKey: true });
  expect(events).toEqual([]);
}));

test("hotkey editor marks a conflict that the application found", async () => {
  const bindings = [{ code: "KeyJ", key: "j" }];
  await run({ kind: "hotkey", bindings, conflict: true }, async () => { expect(find(".ui-shortcut-editor")!.classList.contains("is-conflict")).toBe(true); });
  await run({ kind: "hotkey", bindings }, async () => { expect(find(".ui-shortcut-editor")!.classList.contains("is-conflict")).toBe(false); });
});

test("tooltip: a shortcut of another command is refused with a message, and a free one is saved", () => run({ kind: "tooltip" }, async events => {
  find("#command")!.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }) as never);
  await settle();
  await press("Add shortcut");
  await key("keydown", "k", { code: "KeyK", ctrlKey: true });
  await key("keyup", "k", { code: "KeyK", ctrlKey: true });
  expect(events).toEqual([]);
  expect(window.document.body.textContent).toContain("Already used");
  await press("Add shortcut");
  await key("keydown", "j", { code: "KeyJ", ctrlKey: true });
  await key("keyup", "j", { code: "KeyJ", ctrlKey: true });
  expect(events).toEqual([["open", [{ ctrl: true, code: "KeyJ", key: "j" }]]]);
}));

test("dropdown: arrows skip a disabled option and Enter chooses, with the focus on the field", () => run({ kind: "dropdown" }, async events => {
  const field = find(".ui-dropdown")!;
  const active = () => window.document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent?.trim();
  field.focus();
  await key("keydown", "ArrowDown");
  expect(active()).toBe("Alpha");
  await key("keydown", "ArrowDown");
  expect(active()).toBe("Gamma");
  await key("keydown", "End");
  expect(active()).toBe("Garden");
  await key("keydown", "ArrowDown");
  expect(active()).toBe("Alpha");
  await key("keydown", "ArrowUp");
  await key("keydown", "Enter");
  expect(events).toEqual([["change", "garden"]]);
  expect(field.getAttribute("aria-expanded")).toBe("false");
  expect(window.document.activeElement).toBe(field as never);
}));

test("dropdown: the first letters find an option, and Escape closes the list without a change", () => run({ kind: "dropdown" }, async events => {
  const field = find(".ui-dropdown")!;
  const active = () => window.document.getElementById(field.getAttribute("aria-activedescendant") ?? "")?.textContent?.trim();
  field.focus();
  for (const letter of "gar") await key("keydown", letter);
  expect(active()).toBe("Garden");
  await key("keydown", "Escape");
  expect(field.getAttribute("aria-expanded")).toBe("false");
  expect(events).toEqual([]);
  expect(window.document.activeElement).toBe(field as never);
}));

test("dropdown: a choice with the mouse returns the focus to the control that had it before", () => run({ kind: "dropdown" }, async events => {
  const page = find("#page")!, field = find(".ui-dropdown")!;
  page.focus();
  field.dispatchEvent(new window.PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", button: 0 }) as never);
  field.focus();
  field.dispatchEvent(new window.PointerEvent("pointerup", { bubbles: true, pointerType: "mouse", button: 0 }) as never);
  field.dispatchEvent(new window.MouseEvent("click", { bubbles: true, detail: 1 }) as never);
  await settle();
  find('[data-value="gamma"]')!.dispatchEvent(new window.MouseEvent("click", { bubbles: true, detail: 1 }) as never);
  await settle();
  expect(events).toEqual([["change", "gamma"]]);
  expect(window.document.activeElement).toBe(page as never);
}));

test("column header: arrows change the width inside its limits, and Home resets it", () => run({ kind: "column" }, async events => {
  let width = 100;
  Object.defineProperty(find(".column-header")!, "offsetWidth", { configurable: true, get: () => width });
  find(".column-resizer")!.focus();
  await key("keydown", "ArrowRight");
  width = 65;
  await key("keydown", "ArrowLeft");
  width = 1995;
  await key("keydown", "ArrowRight");
  await key("keydown", "Home");
  expect(events).toEqual([["resize", 110], ["resize", 60], ["resize", 2000], ["reset"]]);
}));
