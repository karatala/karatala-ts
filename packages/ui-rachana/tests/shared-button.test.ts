import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { installGestureTestDom } from "./gesture-test-dom";

const { window, restore } = installGestureTestDom();
plugin({ name: "shared-button", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Button = (await import("@karatala/ui/UiButton.svelte")).default;

afterAll(async () => { plugin.clearAll(); await restore(); });

test("shared buttons retain native attributes, typed actions and keyboard focus", async () => {
  const root = window.document.createElement("div"); window.document.body.append(root);
  const actions: string[] = [];
  const component = mount(Button, { target: root, props: { label: "Save", text: "Save", name: "action", value: "save", "aria-pressed": "mixed", onclick: event => actions.push(`${event.currentTarget.tagName}:${event.currentTarget.name}`) } }); flushSync();
  try {
    const button = root.querySelector<HTMLButtonElement>("button")!;
    expect(button.type).toBe("button");
    expect(button.name).toBe("action");
    expect(button.value).toBe("save");
    expect(button.getAttribute("aria-pressed")).toBe("mixed");
    button.focus(); button.click(); flushSync();
    expect(actions).toEqual(["BUTTON:action"]);
    expect(window.document.activeElement === button).toBe(true);
  } finally { await unmount(component); root.remove(); }
});

test("disabled buttons cannot activate and retain the submit type", async () => {
  const root = window.document.createElement("form"); window.document.body.append(root);
  let actions = 0;
  const component = mount(Button, { target: root, props: { label: "Apply", type: "submit", disabled: true, onclick: () => actions++ } }); flushSync();
  try {
    const button = root.querySelector<HTMLButtonElement>("button")!; button.click(); flushSync();
    expect(button.type).toBe("submit");
    expect(actions).toBe(0);
  } finally { await unmount(component); root.remove(); }
});

test("icon buttons retain explicit sizes and keep their width at least their height", async () => {
  const root = window.document.createElement("div"); window.document.body.append(root);
  const component = mount(Button, { target: root, props: { label: "Play", variant: "icon", filled: false, size: 36, width: 20, iconSize: 24, path: "M4 4L20 12L4 20Z" } }); flushSync();
  try {
    const button = root.querySelector<HTMLButtonElement>("button")!;
    expect(button.style.width).toBe("36px");
    expect(button.style.height).toBe("36px");
    expect(button.classList.contains("ui-button-ghost")).toBe(true);
    expect(button.querySelector("svg")?.style.getPropertyValue("--app-icon-size")).toBe("24px");
  } finally { await unmount(component); root.remove(); }
});

test("circular buttons retain the consumer CSS dimensions when size is omitted", async () => {
  const root = window.document.createElement("div"); window.document.body.append(root);
  const style = window.document.createElement("style");
  style.textContent = ".transport-bar .play-button { width: 50px; min-width: 50px; height: 50px; }";
  root.append(style); root.className = "transport-bar";
  const component = mount(Button, { target: root, props: { label: "Play", variant: "icon", shape: "circle", class: "play-button" } }); flushSync();
  try {
    const button = root.querySelector<HTMLButtonElement>("button")!;
    expect(window.getComputedStyle(button).width).toBe("50px");
    expect(window.getComputedStyle(button).height).toBe("50px");
  } finally { await unmount(component); root.remove(); }
});
