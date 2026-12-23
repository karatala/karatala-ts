/** True when a running trackPointerDrag, a visible shortcut recorder or a pinned tooltip owns Escape, so another control must not use it. */
export function hasEscapePriorityOwner(ownerDocument: Document) {
  return ownerDocument.documentElement.hasAttribute("data-pointer-drag") || [...ownerDocument.querySelectorAll<HTMLElement>("[data-shortcut-recording], [data-ui-tooltip-pinned]")].some(owner => !owner.closest("[inert]") && owner.getClientRects().length > 0);
}
