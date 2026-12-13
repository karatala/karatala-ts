/** True when a visible shortcut recorder or pinned tooltip owns Escape, so another control must not use it. */
export function hasEscapePriorityOwner(ownerDocument: Document) {
  return [...ownerDocument.querySelectorAll<HTMLElement>("[data-shortcut-recording], [data-ui-tooltip-pinned]")].some(owner => !owner.closest("[inert]") && owner.getClientRects().length > 0);
}
