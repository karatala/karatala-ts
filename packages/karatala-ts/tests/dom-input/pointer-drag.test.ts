import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { trackPointerDrag, type PointerDragHandlers } from "../../src/dom-input/pointer-drag";

function fixture(options: Partial<PointerDragHandlers> = {}) {
  const owner = new Window(), log: string[] = [];
  const button = owner.document.createElement("button");
  owner.document.body.append(button);
  button.addEventListener("click", () => log.push("click"));
  const pointer = (type: string, clientX = 0, pointerId = 1) => { const event = new owner.PointerEvent(type, { bubbles: true, clientX, pointerId }); button.dispatchEvent(event); return event; };
  const press = () => { const event = pointer("pointerdown"); Object.defineProperty(event, "view", { value: owner }); return trackPointerDrag(event as unknown as PointerEvent, { start: () => log.push("start"), move: next => log.push(`move ${next.clientX}`), end: (next, moved) => log.push(`${next ? "end" : "cancel"} ${moved}`), ...options }); };
  const key = (name: string) => button.dispatchEvent(new owner.KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: name }));
  return { owner, button, log, pointer, press, key };
}

test("a press becomes a drag after the threshold and its click is stopped once", () => {
  const { button, log, pointer, press } = fixture();
  press();
  pointer("pointermove", 3); pointer("pointermove", 9, 2); pointer("pointermove", 9); pointer("pointerup", 9);
  button.click(); button.click();
  expect(log).toEqual(["start", "move 9", "end true", "click"]);
});

test("a press without movement stays a click, unless clicks are blocked", () => {
  const free = fixture();
  free.press(); free.pointer("pointerup"); free.button.click();
  expect(free.log).toEqual(["end false", "click"]);
  const blocked = fixture({ blockClick: true });
  blocked.press(); blocked.pointer("pointerup"); blocked.button.click();
  expect(blocked.log).toEqual(["end false"]);
});

test("Escape cancels only a drag, and later events do nothing", () => {
  const { owner, log, pointer, press, key } = fixture();
  const marked = () => owner.document.documentElement.hasAttribute("data-pointer-drag");
  press();
  expect([key("Escape"), marked()]).toEqual([true, false]);
  pointer("pointermove", 9);
  expect(marked()).toBe(true);
  expect([key("Escape"), marked()]).toEqual([false, false]);
  pointer("pointermove", 20); pointer("pointerup", 20);
  expect(log).toEqual(["start", "move 9", "cancel true"]);
});

test("a lost pointer, a lost window and the returned function cancel; the next press works at once", () => {
  const { owner, button, log, pointer, press } = fixture();
  press(); pointer("pointermove", 9); pointer("pointercancel", 9);
  press(); pointer("pointermove", 9); owner.dispatchEvent(new owner.Event("blur"));
  const cancel = press(); cancel(); cancel();
  pointer("pointerdown"); button.click();
  expect(log).toEqual(["start", "move 9", "cancel true", "start", "move 9", "cancel true", "cancel false", "click"]);
});
