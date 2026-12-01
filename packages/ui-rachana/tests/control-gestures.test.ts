import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { Window } from "happy-dom";
import { precisionHoldDelay } from "../src/position-precision";

const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "MouseEvent", "PointerEvent", "KeyboardEvent", "ResizeObserver", "getComputedStyle"];
const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
const captures = new WeakMap<HTMLElement, number>();
window.HTMLElement.prototype.setPointerCapture = function(pointerId: number) { captures.set(this, pointerId); };
window.HTMLElement.prototype.hasPointerCapture = function(pointerId: number) { return captures.get(this) === pointerId; };
window.HTMLElement.prototype.releasePointerCapture = function(pointerId: number) { if (captures.get(this) === pointerId) captures.delete(this); };
plugin({ name: "shared-control-gestures", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./control-gesture-fixture.svelte")).default;
afterAll(async () => {
  plugin.clearAll(); await window.happyDOM.abort();
  for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
});

function fixture(props: Partial<Parameters<typeof Fixture>[1]> = {}) {
  const events: unknown[][] = [], root = window.document.createElement("div");
  window.document.body.append(root);
  const component = mount(Fixture, { target: root, props: { ...props, report: (phase: string, value?: number) => { events.push(value === undefined ? [phase] : [phase, value]); } } });
  flushSync();
  const control = root.querySelector<HTMLElement>("input, button, [role='slider']")!;
  if (props.precise) control.getBoundingClientRect = () => ({ left: 10, right: 210, top: 10, bottom: 34, width: 200, height: 24, x: 10, y: 10, toJSON: () => ({}) });
  function pointer(type: string, clientX = 0, clientY = 0) { control.dispatchEvent(new window.PointerEvent(type, { pointerId: 1, button: 0, clientX, clientY, bubbles: true, cancelable: true })); flushSync(); }
  function input(value: number) { const field = control as HTMLInputElement; field.value = String(value); field.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync(); }
  function key(value: string) { control.dispatchEvent(new window.KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true })); flushSync(); }
  async function close() { await unmount(component); root.remove(); }
  return { events, root, control, component, pointer, input, key, close };
}

test("slider movement back to the start still ends once, including live parent updates", async () => {
  const state = fixture({ follow: true });
  try {
    state.pointer("pointerdown"); state.input(0.8); state.input(0.5); state.pointer("pointerup");
    state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(state.events).toEqual([["start", 0.5], ["change", 0.8], ["change", 0.5], ["commit", 0.5]]);
    expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});

test("legacy slider commit omits unchanged values and reset keeps the existing callback", async () => {
  const state = fixture({ lifecycle: false });
  try {
    state.pointer("pointerdown"); state.input(0.8); state.input(0.5); state.pointer("pointerup");
    state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(state.events).toEqual([["change", 0.8], ["change", 0.5]]);
    state.control.dispatchEvent(new window.MouseEvent("dblclick", { bubbles: true }));
    expect(state.events.at(-1)).toEqual(["commit", 0.25]);
  } finally { await state.close(); }
});

test("precise slider tap and coarse drag publish only deliberate gestures and commit once", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110);
    expect(state.events).toEqual([]);
    expect(window.document.querySelector(".preview-value")?.textContent).toBe("50.0");
    expect(state.root.querySelector(".position-preview")).toBeNull();
    state.pointer("pointerup", 110);
    state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(state.events).toEqual([["start", 20], ["change", 50], ["commit", 50]]);
    state.pointer("pointerdown", 50); state.pointer("pointermove", 90); state.pointer("pointerup", 90);
    expect(state.events.slice(-3)).toEqual([["start", 20], ["change", 40], ["commit", 40]]);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("precision hold previews a narrow range without seeking and release commits one fine change", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110);
    state.input(80); state.control.dispatchEvent(new window.Event("change", { bubbles: true })); flushSync();
    expect(state.events).toEqual([]);
    expect((state.control as HTMLInputElement).value).toBe("50");
    expect(captures.has(state.control)).toBe(true);
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    expect(state.events).toEqual([]);
    expect(window.document.querySelector(".precision-panel")?.getAttribute("aria-label")).toBe("Fine position");
    expect(window.document.querySelector(".precision-panel")?.parentElement).toBe(window.document.body);
    expect(window.document.querySelector(".precision-scale")?.textContent).toBe("35.065.0");
    state.pointer("pointermove", 120);
    expect(state.events).toEqual([["start", 20], ["change", 51.5]]);
    expect(window.document.querySelector(".preview-value")?.textContent).toBe("51.5");
    state.pointer("pointerup", 120);
    expect(state.events.at(-1)).toEqual(["commit", 51.5]);
    expect(state.events.filter(event => event[0] === "commit")).toHaveLength(1);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
    expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});

test("an unmoved hold and a vertical scroll never seek", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110);
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    state.pointer("pointerup", 110);
    expect(state.events).toEqual([]);
    state.pointer("pointerdown", 110); state.pointer("pointermove", 112, 20); state.pointer("pointerup", 112, 20);
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    expect(state.events).toEqual([]);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("precision cancellation keeps the original value and rejects stale native input", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110);
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    state.pointer("pointermove", 120); state.key("Escape"); state.input(70); state.pointer("pointerup", 120);
    expect(state.events).toEqual([["start", 20], ["change", 51.5], ["cancel"]]);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
    expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});

test("disabling a pending precision hold clears the timer without opening or seeking", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110); state.component.disable(); flushSync();
    await Bun.sleep(precisionHoldDelay + 15); flushSync(); state.pointer("pointerup", 110);
    expect(state.events).toEqual([]);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
    expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});

test("cancelled slider input cannot restart the old pointer gesture", async () => {
  const state = fixture();
  try {
    state.pointer("pointerdown"); state.input(0.8); state.key("Escape"); state.input(0.9); state.pointer("pointerup");
    expect(state.events).toEqual([["start", 0.5], ["change", 0.8], ["cancel"]]);
    state.pointer("pointerdown"); state.input(0.6); state.pointer("pointerup");
    expect(state.events.slice(-3)).toEqual([["start", 0.5], ["change", 0.6], ["commit", 0.6]]);
  } finally { await state.close(); }
});

for (const kind of ["position", "dial", "tile"] as const) {
  test(`${kind} keyboard and reset are atomic gestures with exact fractional steps`, async () => {
    const state = fixture({ kind });
    try {
      state.key("ArrowRight");
      expect(state.events).toEqual([["start", 0.5], ["change", 0.6], ["commit", 0.6]]);
      state.control.dispatchEvent(new window.MouseEvent("dblclick", { bubbles: true })); flushSync();
      expect(state.events.slice(-3)).toEqual([["start", 0.5], ["change", kind === "position" ? 0.25 : 0.3], ["commit", kind === "position" ? 0.25 : 0.3]]);
    } finally { await state.close(); }
  });

  for (const cancellation of ["escape", "pointercancel", "lostpointercapture", "blur", "disable", "destroy"] as const) {
    test(`${kind} ${cancellation} cancels one active gesture without a commit`, async () => {
      const state = fixture({ kind });
      let closed = false;
      try {
        state.pointer("pointerdown");
        if (kind === "position") state.input(0.8); else state.pointer("pointermove", 34.8);
        if (cancellation === "escape") state.key("Escape");
        else if (cancellation === "pointercancel" || cancellation === "lostpointercapture") state.pointer(cancellation);
        else if (cancellation === "blur") window.dispatchEvent(new window.Event("blur"));
        else if (cancellation === "disable") { state.component.disable(); flushSync(); }
        else { await state.close(); closed = true; }
        state.pointer("pointerup");
        expect(state.events[0]).toEqual(["start", 0.5]);
        expect(state.events.filter(event => event[0] === "cancel")).toEqual([["cancel"]]);
        expect(state.events.some(event => event[0] === "commit")).toBe(false);
        expect(captures.has(state.control)).toBe(false);
      } finally { if (!closed) await state.close(); }
    });
  }
}

test("dial drag emits one final value and untouched clicks do not start a gesture", async () => {
  const state = fixture({ kind: "dial" });
  try {
    state.pointer("pointerdown"); state.pointer("pointerup"); expect(state.events).toEqual([]);
    state.pointer("pointerdown"); state.pointer("pointermove", 34.8); state.pointer("pointermove", 0); state.pointer("pointerup");
    expect(state.events).toEqual([["start", 0.5], ["change", 0.8], ["change", 0.5], ["commit", 0.5]]);
  } finally { await state.close(); }
});

test("dial fractional steps use the minimum as their origin", async () => {
  const state = fixture({ kind: "dial", minimum: 0.05, initial: 0.15, step: 0.1 });
  try { state.key("ArrowRight"); expect(state.events).toEqual([["start", 0.15], ["change", 0.25], ["commit", 0.25]]); }
  finally { await state.close(); }
});

test("parameter tile presents one slider and forwards exact fractional gestures", async () => {
  const state = fixture({ kind: "tile", minimum: 0.05, initial: 0.15, step: 0.1 });
  try {
    expect(state.root.querySelectorAll("[role='slider']")).toHaveLength(1); expect(state.root.querySelectorAll("button, input")).toHaveLength(0);
    expect(state.control.getAttribute("aria-label")).toBe("Value"); expect(state.control.getAttribute("aria-valuetext")).toBe("440 Hz");
    expect(state.control.textContent).toContain("Pitch"); expect(state.control.textContent).toContain("440 Hz");
    state.pointer("pointerdown"); state.pointer("pointerup"); expect(state.events).toEqual([]);
    state.key("ArrowRight"); expect(state.events).toEqual([["start", 0.15], ["change", 0.25], ["commit", 0.25]]);
    state.pointer("pointerdown"); state.pointer("pointermove", 34.8); state.pointer("pointerup");
    expect(state.events.slice(-3)).toEqual([["start", 0.15], ["change", 0.45], ["commit", 0.45]]);
  } finally { await state.close(); }
});

test("disabled parameter tile retains its display and rejects pointer and keyboard changes", async () => {
  const state = fixture({ kind: "tile" });
  try {
    state.component.disable(); flushSync();
    state.pointer("pointerdown"); state.pointer("pointermove", 34.8); state.pointer("pointerup"); state.key("ArrowRight");
    state.control.dispatchEvent(new window.MouseEvent("dblclick", { bubbles: true })); flushSync();
    expect(state.events).toEqual([]); expect(state.control.tabIndex).toBe(-1); expect(state.control.textContent).toContain("440 Hz"); expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});
