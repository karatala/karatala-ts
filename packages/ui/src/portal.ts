const portalOwners = new WeakMap<HTMLElement, HTMLElement | null>();

export function portal(node: HTMLElement, target: string): { destroy(): void } {
  portalOwners.set(node, node.parentElement);
  // The nearest target also works in a detached window, which has its own document.
  const anchor = node.parentElement;
  const popup = anchor?.closest<HTMLElement>("[data-ui-popup]");
  if (popup?.id) node.dataset.uiPopupOwner = popup.id;
  (anchor?.closest(target) ?? node.ownerDocument.querySelector(target) ?? node.ownerDocument.body).appendChild(node);
  return { destroy: () => { portalOwners.delete(node); node.remove(); } };
}

// Follows two kinds of portal links: this package's Portal (owner kept in a map) and the Rachana portal, which marks a popup with data-ui-popup-owner="<id of the popup that opened it>".
export function popupContains(root: HTMLElement | null, target: Node): boolean {
  if (!root) return false;
  if (root.contains(target)) return true;
  let current = target instanceof Element ? target : target.parentElement;
  while (current) {
    const host = current.closest<HTMLElement>("[data-ui-portal], [data-ui-popup-owner]");
    const owner = !host ? null : portalOwners.get(host) ?? (host.dataset.uiPopupOwner ? host.ownerDocument.getElementById(host.dataset.uiPopupOwner) : null);
    if (!owner) return false;
    if (root.contains(owner)) return true;
    current = owner;
  }
  return false;
}
