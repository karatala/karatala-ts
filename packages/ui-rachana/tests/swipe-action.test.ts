import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { swipeActionDirection, swipeActionProgress, swipeActionThreshold } from "../src/swipe-action";
import { installGestureTestDom } from "./gesture-test-dom";

const { window, captures, restore } = installGestureTestDom();
plugin({ name: "shared-swipe-action", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
} });
const { mount, unmount, flushSync } = await import("svelte");
const Fixture = (await import("./swipe-action-fixture.svelte")).default;
afterAll(async () => {
  plugin.clearAll(); await restore();
});

function fixture(width = 300) {
  const events: string[] = [], root = window.document.createElement("div");
  window.document.body.append(root);
  const component = mount(Fixture, { target: root, props: { report: action => events.push(action) } }); flushSync();
  const host = root.querySelector<HTMLElement>('[role="group"]')!, title = root.querySelector<HTMLElement>(".card-title")!, button = root.querySelector<HTMLButtonElement>('[aria-label="Remove recording"]')!;
  host.getBoundingClientRect = () => ({ left: 0, right: width, top: 0, bottom: 80, width, height: 80, x: 0, y: 0, toJSON: () => ({}) });
  function pointer(type: string, clientX = width, clientY = 20, target: HTMLElement = title) { const event = new window.PointerEvent(type, { pointerId: 1, pointerType: "touch", button: 0, clientX, clientY, bubbles: true, cancelable: true }); target.dispatchEvent(event); flushSync(); return event; }
  async function close() { await unmount(component); root.remove(); }
  return { events, root, component, host, title, button, pointer, close };
}

test("swipe policy requires left horizontal intent and a proportional completion threshold", () => {
  expect(swipeActionThreshold).toBe(0.75);
  expect(swipeActionDirection(-5, 0)).toBe("pending");
  expect(swipeActionDirection(-20, 6)).toBe("left");
  expect(swipeActionDirection(-20, 20)).toBe("vertical");
  expect(swipeActionDirection(20, 1)).toBe("right");
  expect(swipeActionProgress(300, 75, 300)).toBe(0.75);
  expect(swipeActionProgress(450, 112.5, 450)).toBe(0.75);
  expect(swipeActionProgress(300, 400, 300)).toBe(0);
  expect(swipeActionProgress(300, -20, 300)).toBe(1);
  expect(swipeActionProgress(0, 0, 0)).toBe(0);
});

test("a completed left swipe invokes removal once on release and suppresses its follow-up click", async () => {
  const state = fixture();
  try {
    let clicks = 0; state.host.addEventListener("click", () => clicks++);
    state.pointer("pointerdown"); const move = state.pointer("pointermove", 50);
    expect(move.defaultPrevented).toBe(true); expect(captures.has(state.host)).toBe(true); expect(state.events).toEqual([]);
    state.pointer("pointerup", 50); state.pointer("pointerup", 50);
    state.title.dispatchEvent(new window.MouseEvent("click", { detail: 1, bubbles: true, cancelable: true }));
    expect(state.events).toEqual(["remove"]); expect(clicks).toBe(0); expect(captures.has(state.host)).toBe(false);
  } finally { await state.close(); }
});

test("partial, right and vertical gestures leave the card intact and preserve vertical panning", async () => {
  const state = fixture();
  try {
    state.pointer("pointerdown"); state.pointer("pointermove", 100); state.pointer("pointerup", 100); expect(state.events).toEqual([]);
    state.pointer("pointerdown", 100); state.pointer("pointermove", 200); state.pointer("pointerup", 200); expect(state.events).toEqual([]);
    state.pointer("pointerdown"); const vertical = state.pointer("pointermove", 280, 100); state.pointer("pointerup", 0, 100);
    expect(vertical.defaultPrevented).toBe(false); expect(captures.has(state.host)).toBe(false); expect(state.events).toEqual([]);
  } finally { await state.close(); }
});

for (const cancellation of ["pointercancel", "lostpointercapture", "blur", "disable", "destroy"]) {
  test(`${cancellation} cancels an armed swipe without removal`, async () => {
    const state = fixture(); let closed = false;
    try {
      state.pointer("pointerdown"); state.pointer("pointermove", 20);
      if (cancellation === "blur") window.dispatchEvent(new window.Event("blur"));
      else if (cancellation === "disable") { state.component.disable(); flushSync(); }
      else if (cancellation === "destroy") { await state.close(); closed = true; }
      else state.pointer(cancellation, 20);
      state.pointer("pointerup", 20);
      expect(state.events).toEqual([]); expect(captures.has(state.host)).toBe(false);
    } finally { if (!closed) await state.close(); }
  });
}

test("child action buttons keep their own pointer and click behavior", async () => {
  const state = fixture();
  try {
    const open = state.root.querySelector<HTMLButtonElement>('[aria-label="Open recording"]')!;
    state.pointer("pointerdown", 300, 20, open); state.pointer("pointermove", 0, 20, open); state.pointer("pointerup", 0, 20, open); open.click();
    expect(state.events).toEqual(["open"]); expect(captures.has(state.host)).toBe(false);
  } finally { await state.close(); }
});

test("the prepared removal button reveals on keyboard focus, supports Delete and Escape", async () => {
  const state = fixture();
  try {
    state.button.focus(); flushSync();
    expect(state.root.querySelector<HTMLElement>(".swipe-content")!.style.transform).toBe("translateX(-48px)");
    state.button.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); flushSync();
    expect(state.events).toEqual([]); expect(state.root.querySelector<HTMLElement>(".swipe-content")!.style.transform).toBe("translateX(0)");
    state.button.focus(); state.button.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
    state.button.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Delete", repeat: true, bubbles: true, cancelable: true })); flushSync();
    expect(state.events).toEqual(["remove"]);
    state.component.disable(); flushSync(); expect(state.button.disabled).toBe(true); state.button.click(); expect(state.events).toEqual(["remove"]);
  } finally { await state.close(); }
});
