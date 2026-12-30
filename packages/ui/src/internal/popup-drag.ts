import "./popup-drag.css";
import { keepInside, pageZoom, visibleEdges } from "../popup-position.ts";

export function dragPopup(handle: HTMLElement, enabled: boolean) {
  const panel = handle.closest<HTMLElement>(".ui-mini-popup")!;
  const document = handle.ownerDocument;
  const window = document.defaultView!;
  const originalTranslate = panel.style.translate;
  let offsetLeft = 0;
  let offsetTop = 0;
  let gesture: { pointerId: number; clientX: number; clientY: number } | undefined;
  let frame = 0;
  const scale = () => pageZoom(document);
  function constrain() {
    panel.style.translate = `${offsetLeft}px ${offsetTop}px`;
    const bounds = panel.getBoundingClientRect();
    const position = keepInside(bounds, bounds, visibleEdges(12, window));
    offsetLeft += (position.left - bounds.left) / scale();
    offsetTop += (position.top - bounds.top) / scale();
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
