/** True for text fields where the system edit menu (cut, copy, paste) is useful. */
export function isEditableTextTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLTextAreaElement && !target.readOnly || target instanceof HTMLInputElement && !target.readOnly && ["text", "search", "url", "email", "tel", "password", "number", ""].includes(target.type));
}

/** Stops the browser or WebView page menu (Back, Reload, Inspect) outside editable text. Application menus still receive the event. Returns a disposer. */
export function suppressNativeContextMenu(ownerDocument: Document): () => void {
  const listener = (event: MouseEvent) => { if (!isEditableTextTarget(event.target)) event.preventDefault(); };
  ownerDocument.addEventListener("contextmenu", listener);
  return () => ownerDocument.removeEventListener("contextmenu", listener);
}
