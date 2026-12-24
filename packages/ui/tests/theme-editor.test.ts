import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "MouseEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "theme-editor", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./theme-editor-fixture.svelte")).default;
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

const { createThemeList } = await import("../src/theme-list.ts");
const { createStoredThemeFolder } = await import("@karatala/karatala-ts/app-theme");
async function settle() { flushSync(); await Bun.sleep(30); flushSync(); }
const buttons = () => [...window.document.querySelectorAll("button")];
const button = (caption: string) => buttons().find(candidate => [candidate.textContent?.trim(), candidate.getAttribute("aria-label")].includes(caption))!;
const press = async (caption: string) => { button(caption).click(); await settle(); };
const themeName = () => window.document.querySelector(".ui-dropdown")!.textContent!;
function memoryFolder() {
  const values = new Map<string, string>();
  return { values, folder: createStoredThemeFolder({ keys: () => values.keys(), getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } }, "") };
}

test("changed colors are saved as a theme file, restored and deleted", async () => {
  const { values, folder } = memoryFolder();
  const box = { selection: { mode: "system", colors: { accent: "#112233" } } as { mode: string; colors: Record<string, string>; name?: string }, list: createThemeList(folder), previews: [] as unknown[] };
  const component = mount(Fixture, { target: window.document.body as never, props: { state: box } });
  await settle();
  expect(themeName()).toContain("Own colors, not saved");
  const input = window.document.querySelector('input[aria-label="Theme name"]') as unknown as HTMLInputElement;
  const type = async (text: string) => { input.value = text; input.dispatchEvent(new window.Event("input", { bubbles: true }) as never); await settle(); };
  await type("a/b");
  await press("Save theme");
  expect(window.document.querySelector(".ui-theme-editor-status")!.textContent).toContain('Cannot use the theme name "a/b"');
  expect(values.size).toBe(0);
  await type("Night");
  await press("Save theme");
  expect(values.get("Night")).toContain("Base=dark\n\n[Colors]\naccent=#112233");
  expect(box.selection).toEqual({ mode: "dark", colors: { accent: "#112233" }, name: "Night" });
  expect(themeName()).toContain("Night");
  await press("Reset color: accent");
  expect(box.selection.colors).toEqual({});
  expect(themeName()).toContain("Night (changed)");
  await press("Undo changes");
  expect(box.selection.colors).toEqual({ accent: "#112233" });
  await press("Delete theme");
  expect(values.has("Night")).toBe(true);
  await press("Delete");
  expect(values.size).toBe(0);
  expect(box.selection).toEqual({ mode: "dark", colors: { accent: "#112233" } });
  await unmount(component);
  expect(box.previews.at(-1)).toBeNull();
});

test("a copy is saved through the application, and Cancel or a failure is not reported as saved", async () => {
  const exported: string[] = [], results: (() => string | null)[] = [() => "Night copy.ini", () => null, () => { throw new Error("The folder is read-only."); }];
  const box = { selection: { mode: "dark", colors: { accent: "#112233" } } as { mode: string; colors: Record<string, string>; name?: string }, list: createThemeList(memoryFolder().folder), previews: [] as unknown[], onExport: async (fileName: string, text: string) => { exported.push(fileName, text); return results.shift()!(); } };
  const component = mount(Fixture, { target: window.document.body as never, props: { state: box } });
  await settle();
  const status = () => window.document.querySelector(".ui-theme-editor-status")!.textContent!.trim();
  await press("Save a copy…");
  expect(exported[0]).toBe("My theme.ini"); expect(exported[1]).toContain("accent=#112233");
  expect(status()).toContain("The copy is saved: Night copy.ini");
  await press("Save a copy…");
  expect(status()).not.toContain("The copy is saved");
  await press("Save a copy…");
  expect(status()).toContain("The folder is read-only.");
  await unmount(component);
});

test("a file with a used name is added under a new name, and another letter case replaces the file", async () => {
  const { values, folder } = memoryFolder();
  const list = createThemeList(folder);
  await list.save({ name: "Night", base: "dark", colors: {} });
  expect((await list.add("night", "[Theme]\nBase=light")).name).toBe("night 2");
  await list.save({ name: "NIGHT", base: "light", colors: {} });
  expect([...values.keys()].sort()).toEqual(["NIGHT", "night 2"]);
});
