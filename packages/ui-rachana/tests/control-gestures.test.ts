import { afterAll, expect, test } from "bun:test";
import { plugin } from "bun";
import { compile } from "svelte/compiler";
import { precisionHoldDelay } from "../src/position-precision";
import { installGestureTestDom } from "./gesture-test-dom";

const { window, captures, restore } = installGestureTestDom();
plugin({ name: "shared-control-gestures", setup(build) {
  build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate: "client" }).js.code, loader: "js" }));
} });
const { mount, unmount, flushSync, tick } = await import("svelte");
const Fixture = (await import("./control-gesture-fixture.svelte")).default;
afterAll(async () => {
  plugin.clearAll(); await restore();
});

function fixture(props: Partial<Parameters<typeof Fixture>[1]> = {}) {
  const events: unknown[][] = [], root = window.document.createElement("div");
  window.document.body.append(root);
  const component = mount(Fixture, { target: root, props: { ...props, report: (phase: string, value?: number) => { events.push(value === undefined ? [phase] : [phase, value]); } } });
  flushSync();
  const control = root.querySelector<HTMLElement>("input, button, [role='slider']")!;
  if (props.precise) control.getBoundingClientRect = () => ({ left: 10, right: 210, top: 10, bottom: 34, width: 200, height: 24, x: 10, y: 10, toJSON: () => ({}) });
  function pointer(type: string, clientX = 0, clientY = 0, pointerType = "mouse") { control.dispatchEvent(new window.PointerEvent(type, { pointerId: 1, pointerType, button: 0, clientX, clientY, bubbles: true, cancelable: true })); flushSync(); }
  function input(value: number) { const field = control as HTMLInputElement; field.value = String(value); field.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync(); }
  function key(value: string) { control.dispatchEvent(new window.KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true })); flushSync(); }
  async function close() { await unmount(component); root.remove(); }
  return { events, root, control, component, pointer, input, key, close };
}

test("repeating a menu trigger closes on click while another trigger opens its own actions", async () => {
  const state = fixture({ kind: "menu" });
  try {
    const [first, second] = state.root.querySelectorAll<HTMLSpanElement>("button span");
    const menu = () => window.document.querySelector('[role="menu"]');
    function press(target: HTMLElement) { target.dispatchEvent(new window.PointerEvent("pointerdown", { pointerId: 1, pointerType: "touch", button: 0, bubbles: true })); flushSync(); }
    function click(target: HTMLElement) { target.dispatchEvent(new window.MouseEvent("click", { detail: 1, bubbles: true })); flushSync(); }
    press(first); click(first);
    expect(menu()?.textContent?.trim()).toBe("First");
    press(first);
    expect(menu()).not.toBeNull();
    click(first);
    expect(menu()).toBeNull();
    expect(state.events).toEqual([["opened"]]);
    press(first); click(first);
    press(second); click(second);
    expect(menu()?.textContent?.trim()).toBe("Second");
    press(state.root);
    // An outside press closes the menu in a microtask, after other listeners can cancel it.
    await Promise.resolve(); flushSync();
    expect(menu() === null).toBe(true);
  } finally { await state.close(); }
});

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
    expect([...window.document.querySelectorAll(".ruler-value")].map(output => output.textContent)).toEqual(["51.5", "51.5"]);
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

for (const pointerType of ["mouse", "touch"]) {
  test(`${pointerType} coarse movement can settle into a fine hold at its latest position`, async () => {
    const state = fixture({ precise: true, initial: 20, maximum: 100 });
    try {
      state.pointer("pointerdown", 110, 10, pointerType); state.pointer("pointermove", 130, 10, pointerType);
      expect(state.events).toEqual([["start", 20], ["change", 60]]);
      await Bun.sleep(precisionHoldDelay + 15); flushSync();
      expect(window.document.querySelector(".precision-scale")?.textContent).toBe("45.075.0");
      state.pointer("pointermove", 140, 10, pointerType); state.pointer("pointerup", 140, 10, pointerType);
      expect(state.events.slice(-2)).toEqual([["change", 61.5], ["commit", 61.5]]);
      state.input(90); state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
      expect(state.events.filter(event => event[0] === "commit")).toHaveLength(1);
    } finally { await state.close(); }
  });
}

function cancelBounds() {
  const region = window.document.querySelector<HTMLElement>(".precision-cancel")!;
  region.getBoundingClientRect = () => ({ left: 20, right: 180, top: 100, bottom: 130, width: 160, height: 30, x: 20, y: 100, toJSON: () => ({}) });
  return region;
}

test("dragging into the visible cancel region discards the fine gesture and late native events", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10, "touch"); await Bun.sleep(precisionHoldDelay + 15); flushSync();
    cancelBounds(); state.pointer("pointermove", 120, 10, "touch");
    state.pointer("pointermove", 100, 110, "touch");
    expect(window.document.querySelector(".position-preview")?.classList.contains("cancel-armed")).toBe(true);
    expect(window.document.querySelector<HTMLButtonElement>(".precision-cancel button")?.classList.contains("is-danger")).toBe(true);
    state.pointer("pointerup", 100, 110, "touch"); state.input(90); state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
    expect(state.events).toEqual([["start", 20], ["change", 51.5], ["cancel"]]);
    expect((state.control as HTMLInputElement).value).toBe("20");
    expect(window.document.querySelector(".position-preview")).toBeNull();
    expect(captures.has(state.control)).toBe(false);
  } finally { await state.close(); }
});

test("leaving the cancel region resumes the same fine gesture", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10); await Bun.sleep(precisionHoldDelay + 15); flushSync();
    cancelBounds(); state.pointer("pointermove", 100, 110); state.pointer("pointermove", 130, 10); state.pointer("pointerup", 130, 10);
    expect(state.events).toEqual([["start", 20], ["change", 53], ["commit", 53]]);
  } finally { await state.close(); }
});

for (const pointerType of ["touch", "mouse"]) {
  test(`${pointerType} press opens both rulers immediately and tap release leaves the choice ready to apply`, async () => {
    const state = fixture({ precise: true, openOnPress: true, initial: 20, maximum: 100 });
    try {
      state.pointer("pointerdown", 110, 10, pointerType);
      const panel = window.document.querySelector<HTMLElement>(".precision-panel")!;
      expect(panel.querySelectorAll("input[type=range]")).toHaveLength(2);
      state.pointer("pointermove", 112, 11, pointerType);
      state.pointer("pointerup", 112, 11, pointerType);
      expect(state.events).toEqual([]);
      expect(captures.has(state.control)).toBe(false);
      expect(window.document.querySelector(".precision-panel")).toBe(panel);
      panel.querySelector<HTMLButtonElement>(".precision-apply button")!.click(); flushSync();
      expect(state.events).toEqual([["start", 20], ["change", 50], ["commit", 50]]);
      expect(window.document.querySelector(".precision-panel")).toBeNull();
    } finally { await state.close(); }
  });
}

test("the immediate popup preserves coarse dragging on the playback slider and re-centers the fine ruler", async () => {
  const state = fixture({ precise: true, openOnPress: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10, "touch");
    state.pointer("pointermove", 150, 10, "touch");
    expect(window.document.querySelector(".precision-scale")?.textContent).toBe("55.085.0");
    expect(state.events).toEqual([["start", 20], ["change", 70]]);
    state.pointer("pointerup", 150, 10, "touch");
    expect(state.events.at(-1)).toEqual(["commit", 70]);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("the overlay starts with Cancel above the fine and full rulers, and fine release seeks once", async () => {
  const state = fixture({ precise: true, overlay: true, openOnPress: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 22, "touch");
    state.pointer("pointerup", 110, 22, "touch");
    expect(state.events).toEqual([]);
    const panel = window.document.querySelector<HTMLElement>(".overlay-panel")!;
    expect([...panel.querySelectorAll("button, input")].map(control => control.getAttribute("aria-label"))).toEqual(["Cancel seek", "Fine position", "Full range"]);
    const fine = panel.querySelector<HTMLInputElement>('input[aria-label="Fine position"]')!;
    const rect = state.control.getBoundingClientRect();
    fine.getBoundingClientRect = () => rect;
    for (const [type, clientX] of [["pointerdown", 130], ["pointermove", 150], ["pointerup", 160]] as const) {
      fine.dispatchEvent(new window.PointerEvent(type, { pointerType: "touch", pointerId: 2, button: 0, clientX, clientY: 22, bubbles: true, cancelable: true })); flushSync();
    }
    expect(state.events).toEqual([["start", 20], ["change", 53], ["change", 56], ["change", 57.5], ["commit", 57.5]]);
    expect(captures.has(fine)).toBe(false);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("the coarse ruler can cover the primary timeline without consuming its first drag movement", async () => {
  const state = fixture({ precise: true, overlay: true, openOnPress: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 22, "touch");
    const coarse = window.document.querySelector<HTMLInputElement>(".overlay-panel .coarse-ruler input")!;
    coarse.getBoundingClientRect = () => state.control.getBoundingClientRect();
    state.pointer("pointermove", 112, 22, "touch");
    expect(state.events).toEqual([]);
    state.pointer("pointermove", 150, 22, "touch");
    state.pointer("pointerup", 150, 22, "touch");
    expect(state.events).toEqual([["start", 20], ["change", 70], ["commit", 70]]);
  } finally { await state.close(); }
});

test("the overlay renders colored marks for both windows and describes the closest fine mark", async () => {
  const state = fixture({ precise: true, overlay: true, openOnPress: true, initial: 51, maximum: 180, markers: [
    { id: "opening", time: 52, label: "Opening", color: "red", icon: "M5 5h14v14H5z" },
    { id: "verse", time: 70, end: 100, label: "Verse", color: "gold" },
  ] });
  try {
    state.key("Enter"); await tick();
    const panel = window.document.querySelector(".overlay-panel")!;
    const fine = panel.querySelector(".position-ruler:not(.coarse-ruler)")!;
    const full = panel.querySelector(".coarse-ruler")!;
    expect(fine.querySelectorAll(".ruler-mark")).toHaveLength(1);
    expect(full.querySelectorAll(".ruler-mark")).toHaveLength(2);
    expect(full.querySelector(".range-mark")?.getAttribute("style")).toContain("gold");
    expect(fine.querySelector(".ruler-marker-label")?.textContent).toContain("Opening");
    expect(fine.querySelector(".ruler-marker-label svg")).not.toBeNull();
    expect(full.querySelectorAll(".ruler-ticks > span")).toHaveLength(4);
    expect(fine.querySelectorAll(".ruler-ticks > span")).toHaveLength(31);
    state.key("Escape");
    expect(state.events).toEqual([]);
  } finally { await state.close(); }
});

test("Cancel discards overlay previews and Enter on a ruler commits the keyboard draft", async () => {
  const state = fixture({ precise: true, overlay: true, openOnPress: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 22);
    state.pointer("pointerup", 110, 22);
    window.document.querySelector<HTMLButtonElement>(".overlay-panel button")!.click(); flushSync();
    expect(state.events).toEqual([]);
    expect((state.control as HTMLInputElement).value).toBe("20");
    state.control.focus(); state.key("Enter"); await tick();
    const fine = window.document.querySelector<HTMLInputElement>('.overlay-panel input[aria-label="Fine position"]')!;
    fine.value = "21";
    fine.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync();
    expect(state.events).toEqual([["start", 20], ["change", 21]]);
    fine.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); flushSync();
    expect(state.events.at(-1)).toEqual(["commit", 21]);
    expect(window.document.activeElement).toBe(state.control);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("one touch popup exposes both ticked rulers after release and applies the selected fine value once", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10, "touch");
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    state.pointer("pointerup", 110, 10, "touch");
    expect(state.events).toEqual([]);
    expect(captures.has(state.control)).toBe(false);
    const panel = window.document.querySelector<HTMLElement>(".precision-panel")!;
    const [full, fine] = panel.querySelectorAll<HTMLInputElement>("input[type=range]");
    expect(panel.querySelectorAll(".ruler-ticks > span")).toHaveLength(42);
    expect([full.min, full.max, fine.min, fine.max]).toEqual(["0", "100", "35", "65"]);
    full.value = "83"; full.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync();
    expect([fine.min, fine.max]).toEqual(["68", "98"]);
    fine.value = "83.7"; fine.dispatchEvent(new window.Event("input", { bubbles: true })); flushSync();
    expect([...panel.querySelectorAll(".ruler-value")].map(output => output.textContent)).toEqual(["83.7", "83.7"]);
    expect(state.events).toEqual([["start", 20], ["change", 83], ["change", 83.7]]);
    panel.querySelector<HTMLButtonElement>(".precision-apply button")!.click(); flushSync();
    expect(state.events.at(-1)).toEqual(["commit", 83.7]);
    expect(state.events.filter(event => event[0] === "commit")).toHaveLength(1);
    expect(window.document.querySelector(".precision-panel")).toBeNull();
  } finally { await state.close(); }
});

test("releasing a coarse drag after it settles into a hold leaves both rulers open", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10, "touch");
    state.pointer("pointermove", 130, 10, "touch");
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    state.pointer("pointerup", 130, 10, "touch");
    expect(state.events).toEqual([["start", 20], ["change", 60]]);
    expect(window.document.querySelector(".precision-scale")?.textContent).toBe("45.075.0");
    window.document.querySelector<HTMLButtonElement>(".precision-apply button")!.click(); flushSync();
    expect(state.events.at(-1)).toEqual(["commit", 60]);
  } finally { await state.close(); }
});

test("a held pointer can cross both popup scales without jumping when it changes rows", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.pointer("pointerdown", 110, 10, "touch");
    await Bun.sleep(precisionHoldDelay + 15); flushSync();
    const [full, fine] = window.document.querySelectorAll<HTMLInputElement>(".precision-panel input[type=range]");
    function bounds(top: number) { return () => ({ left: 10, right: 210, top, bottom: top + 32, width: 200, height: 32, x: 10, y: top, toJSON: () => ({}) }); }
    full.getBoundingClientRect = bounds(100);
    fine.getBoundingClientRect = bounds(160);
    state.pointer("pointermove", 115, 115, "touch");
    expect(state.events).toEqual([]);
    state.pointer("pointermove", 135, 115, "touch");
    expect(state.events.at(-1)).toEqual(["change", 60]);
    state.pointer("pointermove", 130, 170, "touch");
    expect(state.events.at(-1)).toEqual(["change", 60]);
    state.pointer("pointermove", 120, 170, "touch");
    state.pointer("pointerup", 120, 170, "touch");
    expect(state.events).toEqual([["start", 20], ["change", 60], ["change", 58.5], ["commit", 58.5]]);
  } finally { await state.close(); }
});

test("opening precision from the keyboard focuses the fine ruler and Escape restores the original slider", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    state.control.focus();
    state.key("Enter");
    await tick();
    const fine = window.document.querySelector<HTMLInputElement>('.precision-panel input[aria-label="Fine position"]')!;
    expect(window.document.activeElement).toBe(fine);
    fine.value = "21";
    fine.dispatchEvent(new window.Event("input", { bubbles: true }));
    fine.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); flushSync();
    expect(window.document.activeElement).toBe(state.control);
    expect(state.events).toEqual([["start", 20], ["change", 21], ["cancel"]]);
    expect((state.control as HTMLInputElement).value).toBe("20");
  } finally { await state.close(); }
});

test("the prepared cancel button and Escape both reject the remaining pointer sequence", async () => {
  for (const cancellation of ["button", "escape"]) {
    const state = fixture({ precise: true, initial: 20, maximum: 100 });
    try {
      state.pointer("pointerdown", 110, 10); await Bun.sleep(precisionHoldDelay + 15); flushSync(); state.pointer("pointermove", 120, 10);
      if (cancellation === "button") window.document.querySelector<HTMLButtonElement>('.precision-cancel button[aria-label="Cancel seek"]')!.click(); else state.key("Escape");
      flushSync(); state.pointer("pointerup", 120, 10); state.input(90); state.control.dispatchEvent(new window.Event("change", { bubbles: true }));
      expect(state.events).toEqual([["start", 20], ["change", 51.5], ["cancel"]]);
    } finally { await state.close(); }
  }
});

test("native context menus cannot interrupt an owned precision hold", async () => {
  const state = fixture({ precise: true, initial: 20, maximum: 100 });
  try {
    const idle = new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }); state.control.dispatchEvent(idle); expect(idle.defaultPrevented).toBe(false);
    state.pointer("pointerdown", 110, 10);
    const held = new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true }); state.control.dispatchEvent(held); expect(held.defaultPrevented).toBe(true);
    await Bun.sleep(precisionHoldDelay + 15); flushSync(); expect(window.document.querySelector(".precision-panel")).not.toBeNull();
    state.pointer("pointerup", 110, 10); expect(state.events).toEqual([]);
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

test("a dial follows only its own axis, horizontal by default", async () => {
  for (const [orientation, along, across] of [[undefined, [34.8, 0], [0, -34.8]], ["horizontal", [34.8, 0], [0, -34.8]], ["vertical", [0, -34.8], [34.8, 0]]] as const) {
    const state = fixture({ kind: "dial", orientation });
    try {
      state.pointer("pointerdown"); state.pointer("pointermove", across[0], across[1]); state.pointer("pointerup", across[0], across[1]);
      expect(state.events).toEqual([]);
      state.pointer("pointerdown"); state.pointer("pointermove", along[0], along[1]); state.pointer("pointerup", along[0], along[1]);
      expect(state.events).toEqual([["start", 0.5], ["change", 0.8], ["commit", 0.8]]);
    } finally { await state.close(); }
  }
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
