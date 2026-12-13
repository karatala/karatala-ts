type Swatch = { value: string; copy(value: string): void };
const swatches = new WeakMap<HTMLElement, Swatch>();

export function swatchDrag(node: HTMLElement, settings: Swatch) {
  const button = node.querySelector("button")!;
  const originalDraggable = button.draggable;
  button.draggable = false;
  node.dataset.themeColorSwatch = "";
  swatches.set(node, settings);
  let gesture: { pointerId: number; clientX: number; clientY: number; color: string; moved: boolean } | undefined;
  let target: HTMLElement | null = null;
  let suppressClick = false;
  // While a color is dragged, the cursor shows copy over another swatch and no-drop elsewhere.
  function showCursor(cursor: string) { button.style.cursor = cursor; node.ownerDocument.documentElement.style.cursor = cursor; }
  function highlight(next: HTMLElement | null) { target?.classList.remove("is-drop-target"); target = next && next !== node && swatches.has(next) ? next : null; target?.classList.add("is-drop-target"); }
  function hit(event: PointerEvent) { return node.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-theme-color-swatch]") ?? null; }
  function down(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    gesture = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, color: settings.value, moved: false };
    button.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (!gesture.moved && Math.hypot(event.clientX - gesture.clientX, event.clientY - gesture.clientY) < 6) return;
    gesture.moved = true;
    suppressClick = true;
    event.preventDefault();
    node.classList.add("is-color-dragging");
    highlight(hit(event));
    showCursor(target ? "copy" : "no-drop");
  }
  function finish(event?: PointerEvent) {
    const current = gesture;
    if (!current || event && current.pointerId !== event.pointerId) return;
    gesture = undefined;
    const destination = event?.type === "pointerup" && current.moved ? hit(event) : null;
    if (destination && destination !== node) swatches.get(destination)?.copy(current.color);
    highlight(null);
    showCursor("");
    node.classList.remove("is-color-dragging");
    if (button.hasPointerCapture(current.pointerId)) button.releasePointerCapture(current.pointerId);
  }
  function click(event: MouseEvent) { if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); suppressClick = false; } }
  function key(event: KeyboardEvent) { if (gesture && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); finish(); } }
  node.addEventListener("pointerdown", down);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", finish);
  node.addEventListener("pointercancel", finish);
  node.addEventListener("lostpointercapture", finish);
  node.addEventListener("click", click, true);
  node.addEventListener("keydown", key);
  return { update(next: Swatch) { settings = next; swatches.set(node, next); }, destroy() { finish(); swatches.delete(node); button.draggable = originalDraggable; node.removeAttribute("data-theme-color-swatch"); node.removeEventListener("pointerdown", down); node.removeEventListener("pointermove", move); node.removeEventListener("pointerup", finish); node.removeEventListener("pointercancel", finish); node.removeEventListener("lostpointercapture", finish); node.removeEventListener("click", click, true); node.removeEventListener("keydown", key); } };
}
