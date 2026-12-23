export type PointerDragHandlers = {
  /** Pixels that the pointer moves before the press becomes a drag. */
  threshold?: number;
  /** true also stops the click of a press that did not move, for a button that must not run while it is edited. */
  blockClick?: boolean;
  /** The press became a drag. The first move call follows with the same event. */
  start?(event: PointerEvent): void;
  move(event: PointerEvent): void;
  /** The end of the press. event is null when the drag was cancelled: Escape, a lost pointer, a window that lost focus or the returned function. moved tells a drag from a click. */
  end(event: PointerEvent | null, moved: boolean): void;
};

/** Follows one pressed pointer from its pointerdown event. Escape cancels a drag; data-pointer-drag on the root element tells an open window that this Escape is not for it. The click that follows a drag does not reach the page. Returns the function that cancels it. */
export function trackPointerDrag(event: PointerEvent, { threshold = 5, blockClick = false, start, move, end }: PointerDragHandlers) {
  const owner = event.view ?? window;
  const root = owner.document.documentElement;
  let moved = false, active = true;
  function follow(next: PointerEvent) {
    if (next.pointerId !== event.pointerId) return;
    if (!moved) {
      if (Math.hypot(next.clientX - event.clientX, next.clientY - event.clientY) < threshold) return;
      moved = true;
      root.toggleAttribute("data-pointer-drag", true);
      start?.(next);
    }
    if (active) move(next);
  }
  function stop(last: PointerEvent | null) {
    if (!active) return;
    active = false;
    if (moved) root.removeAttribute("data-pointer-drag");
    owner.removeEventListener("pointermove", follow, true);
    owner.removeEventListener("pointerup", release, true);
    owner.removeEventListener("pointercancel", lose, true);
    owner.removeEventListener("keydown", escape, true);
    owner.removeEventListener("blur", cancel);
    if (moved || blockClick) stopNextClick(owner);
    end(last, moved);
  }
  const cancel = () => stop(null);
  const release = (next: PointerEvent) => { if (next.pointerId === event.pointerId) stop(next); };
  const lose = (next: PointerEvent) => { if (next.pointerId === event.pointerId) stop(null); };
  function escape(next: KeyboardEvent) {
    if (next.key !== "Escape" || !moved) return;
    next.preventDefault();
    next.stopImmediatePropagation();
    cancel();
  }
  owner.addEventListener("pointermove", follow, true);
  owner.addEventListener("pointerup", release, true);
  owner.addEventListener("pointercancel", lose, true);
  owner.addEventListener("keydown", escape, true);
  owner.addEventListener("blur", cancel);
  return cancel;
}

/** A touch click can come some time after pointerup. The next press always works. */
function stopNextClick(owner: Window) {
  const block = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); clear(); };
  const timer = setTimeout(clear, 400);
  function clear() {
    clearTimeout(timer);
    owner.removeEventListener("click", block, true);
    owner.removeEventListener("pointerdown", clear, true);
  }
  owner.addEventListener("click", block, true);
  owner.addEventListener("pointerdown", clear, true);
}
