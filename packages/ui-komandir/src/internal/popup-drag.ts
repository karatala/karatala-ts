import "./popup-drag.css";

export function dragPopup(handle: HTMLElement, enabled: boolean) {
  const panel = handle.closest<HTMLElement>(".ui-mini-popup")!;
  const document = handle.ownerDocument;
  const window = document.defaultView!;
  const originalTranslate = panel.style.translate;
  let offsetLeft = 0;
  let offsetTop = 0;
  let gesture: { pointerId: number; clientX: number; clientY: number } | undefined;
  let frame = 0;
  const scale = () => Number.parseFloat(window.getComputedStyle(document.documentElement).zoom) || 1;
  function constrain() {
    panel.style.translate = `${offsetLeft}px ${offsetTop}px`;
    const viewport = window.visualViewport;
    const bounds = panel.getBoundingClientRect();
    const left = (viewport?.offsetLeft ?? 0) + 12;
    const top = (viewport?.offsetTop ?? 0) + 12;
    const right = left + (viewport?.width ?? window.innerWidth) - 24;
    const bottom = top + (viewport?.height ?? window.innerHeight) - 24;
    offsetLeft += (Math.max(left, Math.min(bounds.left, right - bounds.width)) - bounds.left) / scale();
    offsetTop += (Math.max(top, Math.min(bounds.top, bottom - bounds.height)) - bounds.top) / scale();
    panel.style.translate = `${offsetLeft}px ${offsetTop}px`;
  }
  function move(horizontal: number, vertical: number) {
    offsetLeft += horizontal / scale();
    offsetTop += vertical / scale();
    panel.style.translate = `${offsetLeft}px ${offsetTop}px`;
    constrain();
  }
  function pointerDown(event: PointerEvent) {
    if (!enabled || gesture || !event.isPrimary || event.button !== 0 || (event.target as Element).closest("button, input, select, textarea, a")) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    gesture = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY };
    handle.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    move(event.clientX - gesture.clientX, event.clientY - gesture.clientY);
    gesture.clientX = event.clientX;
    gesture.clientY = event.clientY;
  }
  function release() {
    if (gesture && handle.hasPointerCapture(gesture.pointerId)) handle.releasePointerCapture(gesture.pointerId);
    gesture = undefined;
  }
  function keyDown(event: KeyboardEvent) {
    if (!enabled || event.target !== handle || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    const step = event.shiftKey ? 1 : 10;
    move(event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0, event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0);
  }
  function resize() { window.cancelAnimationFrame(frame); frame = window.requestAnimationFrame(() => { if (enabled && (offsetLeft || offsetTop)) constrain(); }); }
  function update(next: boolean) { enabled = next; handle.classList.toggle("ui-popup-drag-handle", next); handle.tabIndex = next ? 0 : -1; if (!next) { release(); offsetLeft = 0; offsetTop = 0; panel.style.translate = originalTranslate; } }
  update(enabled);
  handle.addEventListener("pointerdown", pointerDown);
  handle.addEventListener("pointermove", pointerMove);
  handle.addEventListener("pointerup", release);
  handle.addEventListener("pointercancel", release);
  handle.addEventListener("lostpointercapture", release);
  handle.addEventListener("keydown", keyDown);
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  const observer = new ResizeObserver(resize);
  observer.observe(panel);
  return { update, destroy() { release(); observer.disconnect(); window.cancelAnimationFrame(frame); window.removeEventListener("resize", resize); window.visualViewport?.removeEventListener("resize", resize); handle.removeEventListener("pointerdown", pointerDown); handle.removeEventListener("pointermove", pointerMove); handle.removeEventListener("pointerup", release); handle.removeEventListener("pointercancel", release); handle.removeEventListener("lostpointercapture", release); handle.removeEventListener("keydown", keyDown); panel.style.translate = originalTranslate; } };
}
