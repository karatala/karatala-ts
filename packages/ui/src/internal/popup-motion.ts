/**
 * The short appear and hide motion of popups, menus and select lists. Opacity only, so placement code that measures the popup gets its real size and place.
 * Hiding fades an inert copy: the real popup leaves at once, so overlay order, Escape, focus return and tests see no closing popup.
 * Reduced motion, or a page without matchMedia or element animations (a test DOM without layout), gets no motion.
 */
export const popupMotionMs = 200;
const reducedMotion = () => typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches;

export function popupMotion(node: HTMLElement) {
  if (!reducedMotion() && typeof node.animate === "function") node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: popupMotionMs, easing: "ease-out" });
  // Svelte can detach the node and its portal wrapper before destroy, and a portal moves it after mount: remember its ancestors on the next frame.
  let places: ParentNode[] = [];
  const remember = () => { places = []; for (let parent = node.parentNode; parent; parent = parent.parentNode) places.push(parent); };
  remember();
  const frame = typeof requestAnimationFrame === "function" ? requestAnimationFrame(remember) : 0;
  return {
    destroy() {
      if (frame) cancelAnimationFrame(frame);
      const parent = node.parentNode?.isConnected ? node.parentNode : places.find(place => place.isConnected && place.nodeType === 1);
      if (!parent || reducedMotion() || typeof node.animate !== "function") return;
      const copy = node.cloneNode(true) as HTMLElement;
      copy.inert = true;
      copy.setAttribute("aria-hidden", "true");
      copy.style.pointerEvents = "none";
      for (const element of [copy, ...copy.querySelectorAll<HTMLElement>("[id]")]) element.removeAttribute("id");
      parent.insertBefore(copy, node.parentNode === parent ? node.nextSibling : null);
      const fade = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: popupMotionMs, easing: "ease-in", fill: "forwards" });
      fade.onfinish = fade.oncancel = () => copy.remove();
    },
  };
}
