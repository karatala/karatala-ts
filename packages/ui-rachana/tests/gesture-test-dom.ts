import { Window } from "happy-dom";

// Svelte caches its window on first DOM initialization. Keep one window across
// these mounted gesture suites while each fixture owns and unmounts its root.
const window = new Window();
const names = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "HTMLMediaElement", "Element", "Node", "Text", "Comment", "Event", "MouseEvent", "PointerEvent", "KeyboardEvent", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "innerWidth", "innerHeight", "getComputedStyle"];
const captures = new WeakMap<HTMLElement, number>();
window.HTMLElement.prototype.setPointerCapture = function(pointerId: number) { captures.set(this, pointerId); };
window.HTMLElement.prototype.hasPointerCapture = function(pointerId: number) { return captures.get(this) === pointerId; };
window.HTMLElement.prototype.releasePointerCapture = function(pointerId: number) { if (captures.get(this) === pointerId) captures.delete(this); };

export function installGestureTestDom() {
  const previous = new Map(names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const name of names) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value: Reflect.get(window, name) });
  async function restore() {
    await window.happyDOM.abort();
    for (const [name, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
  }
  return { window, captures, restore };
}
