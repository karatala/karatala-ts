import { afterAll, beforeEach, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";
import type { ProfileLocation, ProfileSide, ProfileStorageSettings } from "@karatala/karatala-ts/app-data-folder";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "PointerEvent", "KeyboardEvent", "FocusEvent", "ResizeObserver", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
window.HTMLElement.prototype.getClientRects = function() { return (this.isConnected ? [this.getBoundingClientRect()] : []) as never; };
plugin({ name: "data-folder", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Intro = (await import("../src/UiDataFolderIntro.svelte")).default;
const Settings = (await import("../src/UiDataFolderSettings.svelte")).default;
const translate = (text: string, values?: Record<string, string>) => text.replace(/\{([^}]+)\}/g, (match, key: string) => values?.[key] ?? match);
beforeEach(() => { window.document.body.innerHTML = ""; });
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

const settle = async () => { await Bun.sleep(5); flushSync(); };
async function press(label: string) {
  const button = [...window.document.querySelectorAll("button")].find(entry => entry.getAttribute("aria-label") === label || entry.textContent?.trim() === label);
  if (!button) throw new Error(`No button ${label}: ${window.document.body.textContent}`);
  button.click(); await settle();
}

test("first start offers a folder, internal storage and found data", async () => {
  const chosen: ProfileLocation[] = [];
  const target = window.document.body as never;
  const first = mount(Intro, { target, props: { reason: "Keeps data.", error: "Cannot open.", translate, onchoose: location => { chosen.push(location); } } }); flushSync();
  expect(window.document.querySelector('[role="alert"]')?.textContent).toBe("Cannot open.");
  await press("Choose an external folder");
  await press("Use internal storage");
  await unmount(first); window.document.body.innerHTML = "";
  const second = mount(Intro, { target, props: { reason: "Keeps data.", translate, formatTime: () => "today", profiles: [{ folder: "doc:1", name: "App-Pixel", modified: 5 }], onchoose: location => { chosen.push(location); } } }); flushSync();
  await press("App-Pixel - today");
  await press("Start with new data");
  await unmount(second);
  expect(chosen).toEqual(["external", "internal", { folder: "doc:1" }, { folder: "" }]);
});

test("Merge needs a choice for each conflict, and a failure stays on screen", async () => {
  const completed: ReadonlyMap<string, ProfileSide>[] = [];
  const storage: ProfileStorageSettings = { internal: false, name: "Books", prepare: async mode => ({ name: "Documents", conflicts: mode === "merge" ? [{ id: "one", name: "Song" }] : [], cancel: async () => {}, complete: async choices => { completed.push(choices); if (mode === "merge") throw new Error("No space."); return "App-backup"; } }) };
  const component = mount(Settings, { target: window.document.body as never, props: { storage, translate } }); flushSync();
  expect(window.document.body.textContent).toContain("App data folder: Books");
  await press("Manage data folder"); await press("Merge folders"); await press("Continue");
  const apply = () => [...window.document.querySelectorAll("button")].find(entry => entry.getAttribute("aria-label") === "Merge folders")!;
  expect(apply().hasAttribute("disabled")).toBe(true);
  await press("Selected folder");
  expect(apply().hasAttribute("disabled")).toBe(false);
  await press("Merge folders");
  expect([...completed[0]!]).toEqual([["one", "selected"]]);
  expect(window.document.querySelector('[role="alert"]')?.textContent).toBe("No space.");
  await press("Cancel"); await press("Manage data folder"); await press("Back up data"); await press("Continue"); await press("Back up data");
  expect(window.document.querySelector('[role="status"]')?.textContent).toBe("Backup saved in App-backup.");
  await unmount(component);
});
