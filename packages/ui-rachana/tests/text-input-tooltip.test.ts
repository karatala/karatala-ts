import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile, compileModule } from "svelte/compiler";
import { Window } from "happy-dom";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "SVGElement", "Element", "Node", "Text", "Comment", "Event", "MouseEvent", "PointerEvent", "FocusEvent", "KeyboardEvent", "ResizeObserver", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
plugin({ name: "text-input-tooltip", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
  // The shared tooltip shows save errors through UiNotification, whose stack is a .svelte.ts rune module.
  build.onLoad({ filter: /\.svelte\.ts$/ }, async ({ path }) => ({ contents: compileModule(new Bun.Transpiler({ loader: "ts" }).transformSync(await Bun.file(path).text()), { filename: path, generate: "client" }).js.code, loader: "js" }));
  build.onLoad({ filter: /\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const InputFixture = (await import("./text-input-fixture.svelte")).default;
const Tooltip = (await import("../src/UiTooltip.svelte")).default;

afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

test("leading icons preserve two-way value and element bindings, native events and accessible naming", async () => {
  const root = window.document.createElement("div"), events: string[] = []; window.document.body.append(root);
  const component = mount(InputFixture, { target: root, props: { report: type => events.push(type) } }); flushSync();
  try {
    for (const path of [undefined, "M2 2L22 22", undefined]) {
      component.setIcon(path); flushSync();
      const input = root.querySelector<HTMLInputElement>("input")!;
      expect(component.snapshot().input).toBe(input);
      expect(input.labels?.[0]?.textContent).toBe("Recording search");
      expect(input.type).toBe("search"); expect(input.name).toBe("recording");
      expect(input.placeholder).toBe("Search"); expect(input.required).toBe(true); expect(input.maxLength).toBe(50);
      expect(input.getAttribute("aria-describedby")).toBe("sample-hint"); expect(input.hasAttribute("path")).toBe(false);
      const icon = root.querySelector("svg");
      expect(!!icon).toBe(!!path);
      if (icon) { expect(icon.getAttribute("aria-hidden")).toBe("true"); expect(icon.getAttribute("focusable")).toBe("false"); }
      component.setValue("Parent value"); flushSync(); expect(input.value).toBe("Parent value");
      input.value = "Typed value"; input.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync();
      expect(component.snapshot().value).toBe("Typed value");
      input.dispatchEvent(new window.Event("change", { bubbles: true }));
      input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    expect(events).toEqual(["input", "change", "Enter", "input", "change", "Enter", "input", "change", "Enter"]);
    component.disable(); flushSync(); expect(root.querySelector<HTMLInputElement>("input")!.disabled).toBe(true);
  } finally { await unmount(component); root.remove(); }
});

test("tooltips stay within a zoomed viewport at both edges and retain accessible descriptions", async () => {
  const root = window.document.createElement("div"), target = window.document.createElement("button");
  root.append(target); window.document.body.append(root);
  target.textContent = "?"; target.setAttribute("aria-label", "A long tooltip that must fit the viewport"); target.setAttribute("aria-describedby", "existing-description");
  let viewport = { width: 375, height: 667, offsetLeft: 0, offsetTop: 0 }, scale = 1.5, origin = { left: -12, top: 4 };
  let anchor = { left: 350, right: 374, top: 620, bottom: 648, width: 24, height: 28, x: 350, y: 620, toJSON: () => ({}) };
  const originalBounds = window.HTMLElement.prototype.getBoundingClientRect;
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => viewport });
  window.document.documentElement.style.zoom = String(scale);
  target.getBoundingClientRect = () => anchor;
  window.HTMLElement.prototype.getBoundingClientRect = function() {
    if (!this.classList.contains("ui-tooltip")) return originalBounds.call(this);
    const width = Math.min(280, Number.parseFloat(this.style.maxWidth) || 280) * scale, height = 72 * scale;
    const left = origin.left + Number.parseFloat(this.style.left || "0") * scale, top = origin.top + Number.parseFloat(this.style.top || "0") * scale;
    return { left, right: left + width, top, bottom: top + height, width, height, x: left, y: top, toJSON: () => ({}) };
  };
  const component = mount(Tooltip, { target: root, props: { delayMs: 0 } }); flushSync();
  try {
    target.dispatchEvent(new window.Event("ui-help-request", { bubbles: true })); flushSync();
    let tooltip = window.document.querySelector<HTMLElement>("[role=tooltip]")!;
    let bounds = tooltip.getBoundingClientRect();
    expect(tooltip.style.width).toBe("max-content");
    expect(bounds.left).toBeCloseTo(8); expect(bounds.right).toBeCloseTo(367);
    expect(bounds.bottom).toBeLessThan(anchor.top);
    expect(target.getAttribute("aria-describedby")!.split(" ")).toEqual(["existing-description", tooltip.id]);
    viewport = { width: 320, height: 420, offsetLeft: 20, offsetTop: 30 }; scale = 2; origin = { left: 11, top: -19 };
    window.document.documentElement.style.zoom = String(scale);
    anchor = { left: 0, right: 24, top: 30, bottom: 58, width: 24, height: 28, x: 0, y: 30, toJSON: () => ({}) };
    window.dispatchEvent(new window.Event("resize")); flushSync();
    tooltip = window.document.querySelector<HTMLElement>("[role=tooltip]")!; bounds = tooltip.getBoundingClientRect();
    expect(bounds.left).toBeCloseTo(28); expect(bounds.right).toBeCloseTo(332);
    expect(bounds.top).toBeCloseTo(64); expect(bounds.bottom).toBeLessThanOrEqual(442);
    window.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); flushSync();
    expect(window.document.querySelector("[role=tooltip]")).toBeNull();
    expect(target.getAttribute("aria-describedby")).toBe("existing-description");
  } finally {
    await unmount(component); root.remove();
    window.HTMLElement.prototype.getBoundingClientRect = originalBounds;
    window.document.documentElement.style.removeProperty("zoom"); Reflect.deleteProperty(window, "visualViewport");
  }
});

test("clicking the same help trigger again closes its pinned help", async () => {
  const root = window.document.createElement("div"), trigger = window.document.createElement("button");
  trigger.setAttribute("aria-label", "Source help");
  trigger.setAttribute("data-ui-help", JSON.stringify([{ title: "Import", text: "Choose a playlist." }]));
  root.append(trigger);
  window.document.body.append(root);
  const component = mount(Tooltip, { target: root }); flushSync();
  function click(target: HTMLElement) {
    target.dispatchEvent(new window.PointerEvent("pointerdown", { pointerType: "mouse", button: 0, bubbles: true }));
    target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, detail: 1 }));
    flushSync();
  }
  try {
    click(trigger);
    expect(window.document.querySelector("[role=tooltip]")?.textContent).toContain("Choose a playlist.");
    click(trigger);
    expect(window.document.querySelector("[role=tooltip]")).toBeNull();
    click(trigger);
    click(root);
    expect(window.document.querySelector("[role=tooltip]")).toBeNull();
  } finally { await unmount(component); root.remove(); }
});

test("touch button hints leave a finger gap, consume only the held action, and preserve native text selection", async () => {
  const root = window.document.createElement("div");
  const swipe = window.document.createElement("div");
  swipe.className = "swipe-action";
  const target = window.document.createElement("button"), input = window.document.createElement("textarea");
  target.setAttribute("aria-label", "Find comments"); target.textContent = "Find comments";
  input.setAttribute("aria-label", "Description");
  swipe.append(target); root.append(swipe, input); window.document.body.append(root);
  let actions = 0;
  target.addEventListener("click", () => actions++);
  const viewport = { width: 375, height: 667, offsetLeft: 0, offsetTop: 0 };
  const rect = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON: () => ({}) });
  let anchor = rect(310, 180, 32, 30);
  const originalBounds = window.HTMLElement.prototype.getBoundingClientRect;
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => viewport });
  target.getBoundingClientRect = () => anchor;
  window.HTMLElement.prototype.getBoundingClientRect = function() {
    if (!this.classList.contains("ui-tooltip")) return originalBounds.call(this);
    return rect(Number.parseFloat(this.style.left || "0"), Number.parseFloat(this.style.top || "0"), 135, 32);
  };
  let hintActive = false;
  const component = mount(Tooltip, { target: root, props: { delayMs: 0, touchButtonHints: true, onTouchHintChange: active => { hintActive = active; } } }); flushSync();
  function pointer(element: HTMLElement, type: string, offset = 0) {
    element.dispatchEvent(new window.PointerEvent(type, { pointerType: "touch", pointerId: 7, button: 0, clientX: anchor.left + 5 + offset, clientY: anchor.top + 10, height: 20, bubbles: true, cancelable: true })); flushSync();
  }
  function click(detail = 1) { target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, detail })); flushSync(); }
  function tooltip() { return window.document.querySelector<HTMLElement>("[role=tooltip]"); }
  try {
    pointer(target, "pointerdown");
    const heldContext = new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    target.dispatchEvent(heldContext);
    expect(heldContext.defaultPrevented).toBe(true);
    await Bun.sleep(580); flushSync();
    expect(tooltip()?.textContent?.trim()).toBe("Find comments");
    const bounds = tooltip()!.getBoundingClientRect();
    expect(bounds.bottom).toBeLessThanOrEqual(anchor.top - 24);
    expect(bounds.right).toBeLessThanOrEqual(viewport.width - 8);
    pointer(target, "pointerup"); click();
    expect(actions).toBe(0);
    expect(tooltip()?.textContent?.trim()).toBe("Find comments");
    click(0);
    expect(actions).toBe(1);
    pointer(target, "pointerdown"); pointer(target, "pointerup"); click();
    expect(actions).toBe(2); expect(tooltip()).toBeNull();

    anchor = rect(310, 8, 32, 30);
    viewport.height = 48;
    pointer(target, "pointerdown"); await Bun.sleep(580); flushSync();
    expect(hintActive).toBe(true);
    expect(tooltip()!.style.visibility).toBe("hidden");
    viewport.height = 667;
    window.dispatchEvent(new window.Event("resize")); flushSync();
    expect(tooltip()!.style.visibility).not.toBe("hidden");
    expect(tooltip()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(anchor.bottom + 24);
    pointer(target, "pointerup"); click();
    expect(actions).toBe(2);

    pointer(input, "pointerdown");
    const context = new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    input.dispatchEvent(context);
    await Bun.sleep(580); flushSync();
    expect(context.defaultPrevented).toBe(false); expect(tooltip()).toBeNull();
    expect(hintActive).toBe(false);
    pointer(input, "pointerup");

    pointer(target, "pointerdown"); pointer(target, "pointermove", -30);
    await Bun.sleep(580); flushSync();
    expect(tooltip()).toBeNull();
    pointer(target, "pointercancel");
  } finally {
    await unmount(component); root.remove();
    window.HTMLElement.prototype.getBoundingClientRect = originalBounds; Reflect.deleteProperty(window, "visualViewport");
  }
});
